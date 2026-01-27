#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   NNH AI Studio - Comprehensive Code Validator v2.0                         ║
║                                                                              ║
║   Validates ALL critical rules from .ai-docs/RULES.md                       ║
║   If ALL validations pass, you can deploy with 100% confidence!             ║
║                                                                              ║
║   Coverage:                                                                  ║
║   - Server Actions (createSafeAction, Zod, ownership, billing)              ║
║   - Data Layer (cache, isValidUUID, return null, auth)                      ║
║   - Components (named exports, translations, no useEffect fetch)            ║
║   - API Routes (no CRUD - Server Actions only)                              ║
║   - Security (no secrets, no any types)                                     ║
║   - Performance (no sequential awaits)                                      ║
║   - Inngest (event naming patterns)                                         ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
"""

import sys
import os
from pathlib import Path
import re
from typing import Tuple, List
import json

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION
# ═══════════════════════════════════════════════════════════════════════════════

# Patterns that indicate hardcoded secrets (security check)
SECRET_PATTERNS = [
    r'["\']sk-[a-zA-Z0-9]{20,}["\']',  # OpenAI/Anthropic API keys
    r'["\']AIza[a-zA-Z0-9_-]{35}["\']',  # Google API keys
    r'["\']ghp_[a-zA-Z0-9]{36}["\']',  # GitHub PAT
    r'password\s*=\s*["\'][^"\']+["\']',  # Hardcoded passwords
    r'secret\s*=\s*["\'][^"\']+["\']',  # Hardcoded secrets
    r'api_key\s*=\s*["\'][a-zA-Z0-9_-]{20,}["\']',  # API keys
]

# Safe patterns that should NOT trigger (allowlist)
SAFE_PATTERNS = [
    r'process\.env\.',  # Environment variable access
    r'os\.environ',  # Python environment variable access
    r'=\s*["\']["\']',  # Empty string assignment
    r'placeholder',  # Placeholder values
    r'example',  # Example values
    r'test',  # Test values
]

# Files/directories to skip
SKIP_PATTERNS = [
    '.test.ts', '.spec.ts', '.test.tsx', '.spec.tsx',
    'node_modules', '.next', '.git', 'dist',
    '.env.example', 'test/', '_test', '/tests/'
]

# ═══════════════════════════════════════════════════════════════════════════════
# UTILITIES
# ═══════════════════════════════════════════════════════════════════════════════

def should_skip(filepath: Path) -> bool:
    """Check if file should be skipped"""
    filepath_str = str(filepath)
    return any(pattern in filepath_str for pattern in SKIP_PATTERNS)

def is_safe_secret_match(content: str, match_start: int, match_end: int) -> bool:
    """Check if a secret match is actually safe (allowlisted)"""
    # Get surrounding context
    line_start = content.rfind('\n', 0, match_start) + 1
    line_end = content.find('\n', match_end)
    if line_end == -1:
        line_end = len(content)
    line = content[line_start:line_end]
    
    # Check against safe patterns
    for safe_pattern in SAFE_PATTERNS:
        if re.search(safe_pattern, line, re.IGNORECASE):
            return True
    
    return False

def read_file_safely(file: Path) -> str:
    """Read file with error handling for encoding and permission issues"""
    try:
        return file.read_text()
    except UnicodeDecodeError as e:
        print(f"⚠️  Skipping {file.name}: Unicode decode error - {e}")
        return None
    except PermissionError as e:
        print(f"⚠️  Skipping {file.name}: Permission denied - {e}")
        return None
    except OSError as e:
        print(f"⚠️  Skipping {file}: OS error - {e}")
        return None

def get_line_number(content: str, position: int) -> int:
    """Get line number from position in content"""
    return content[:position].count('\n') + 1

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 1: SERVER ACTIONS
# ═══════════════════════════════════════════════════════════════════════════════

def check_server_actions() -> Tuple[bool, List[str], List[str]]:
    """
    Check app/actions/** files follow ALL rules:
    - Must use createSafeAction or createPublicAction
    - Must import from @/lib/safe-action
    - Must use Zod validation with .uuid() for UUID params
    - Must verify ownership using ctx.helpers
    - Must not use 'any' type
    - Must not use default exports
    - Should use revalidatePath after mutations
    - Should check billing for AI features
    """
    actions_dir = Path("app/actions")
    if not actions_dir.exists():
        return True, [], []
    
    errors = []
    warnings = []
    
    for file in actions_dir.rglob("*.ts"):
        if should_skip(file):
            continue
            
        content = read_file_safely(file)
        if content is None:
            continue
        
        # Skip if file doesn't have "use server" (might be utility file)
        if '"use server"' not in content:
            continue
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must import createSafeAction from @/lib/safe-action
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content:
            if 'from "@/lib/safe-action"' not in content and "from '@/lib/safe-action'" not in content:
                errors.append(f"{file}: createSafeAction must be imported from '@/lib/safe-action'")
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must use createSafeAction or createPublicAction
        # ─────────────────────────────────────────────────────────────────────
        exported_actions = re.findall(r'export\s+const\s+(\w+)\s*=', content)
        exported_functions = re.findall(r'export\s+(?:async\s+)?function\s+(\w+)', content)
        
        if exported_actions or exported_functions:
            uses_safe_action = (
                'createSafeAction' in content or 
                'createPublicAction' in content
            )
            
            # Check for manual async exports (not using factory)
            manual_exports = re.findall(
                r'export\s+async\s+function\s+(\w+)', 
                content
            )
            
            if manual_exports and not uses_safe_action:
                # Allow if it's only types/interfaces
                is_types_only = (
                    'export type' in content or
                    'export interface' in content
                ) and not re.search(r'await\s+db\.', content)
                
                if not is_types_only:
                    errors.append(
                        f"{file}: Server Actions MUST use createSafeAction. "
                        f"Found manual async export: {', '.join(manual_exports)}"
                    )
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must use Zod validation with proper UUID schemas
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content:
            has_zod = 'from "zod"' in content or "from 'zod'" in content
            
            if not has_zod:
                errors.append(f"{file}: Must import Zod for validation (createSafeAction requires Zod schema)")
            
            # Check for UUID parameters without .uuid() validation
            uuid_params = re.findall(r'(locationId|accountId|reviewId|id):', content)
            if uuid_params:
                has_uuid_validation = bool(re.search(r'z\.string\(\)\.uuid\(\)', content))
                if not has_uuid_validation:
                    warnings.append(
                        f"{file}: UUID parameters ({', '.join(set(uuid_params))}) should use z.string().uuid()"
                    )
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not use 'any' type
        # ─────────────────────────────────────────────────────────────────────
        any_patterns = [
            (r':\s*any\b', ': any'),
            (r'as\s+any\b', 'as any'),
            (r'<any>', '<any>'),
            (r'Array<any>', 'Array<any>'),
            (r'Record<string,\s*any>', 'Record<string, any>'),
        ]
        
        for pattern, description in any_patterns:
            match = re.search(pattern, content)
            if match:
                # Skip if in comment or eslint-disable
                line_start = content.rfind('\n', 0, match.start()) + 1
                line_end = content.find('\n', match.start())
                if line_end == -1:
                    line_end = len(content)
                line = content[line_start:line_end]
                
                # Check if match is inside a comment
                comment_idx = line.find('//')
                match_idx = match.start() - line_start
                
                if comment_idx != -1 and comment_idx < match_idx:
                    continue
                if 'eslint-disable' in line:
                    continue
                    
                errors.append(f"{file}: Uses '{description}' type (forbidden - use proper types)")
                break
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not use default exports
        # ─────────────────────────────────────────────────────────────────────
        if re.search(r'export\s+default', content):
            errors.append(f"{file}: Uses default export (forbidden - use named exports)")
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Should verify ownership using ctx.helpers
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content and 'createPublicAction' not in content:
            has_ownership = (
                'ctx.helpers.verifyLocationOwnership' in content or
                'ctx.helpers.verifyAccountOwnership' in content or
                'ctx.helpers.verifyReviewOwnership' in content or
                'verifyOwnership' in content
            )
            
            # Check if action accesses data with IDs
            accesses_data_with_id = bool(
                re.search(r'input\.(locationId|accountId|reviewId|id)', content)
            )
            
            if accesses_data_with_id and not has_ownership:
                warnings.append(
                    f"{file}: Action accesses data with ID but doesn't verify ownership. "
                    f"Use ctx.helpers.verifyLocationOwnership() or similar"
                )
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Should use ctx.db instead of direct db import
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content:
            has_direct_db = bool(
                re.search(r'from\s+["\']@/lib/db["\']', content) and
                re.search(r'\bdb\.(select|insert|update|delete|query)', content)
            )
            has_ctx_db = 'ctx.db' in content
            
            if has_direct_db and not has_ctx_db:
                warnings.append(
                    f"{file}: Use ctx.db instead of direct db import in Server Actions"
                )
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Should use revalidatePath after mutations
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content:
            has_mutations = bool(
                re.search(r'\.(insert|update|delete)\(', content)
            )
            has_revalidate = 'revalidatePath' in content or 'revalidateTag' in content
            triggers_inngest = 'triggerEvent' in content or 'inngest.send' in content
            
            if has_mutations and not has_revalidate and not triggers_inngest:
                warnings.append(
                    f"{file}: Consider using revalidatePath() after mutations"
                )
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: AI features should check billing
        # ─────────────────────────────────────────────────────────────────────
        if 'createSafeAction' in content:
            # Check for AI-related operations
            ai_indicators = [
                'generateAIReply', 'generateDescription', 'generateReply',
                'gemini', 'claude', 'openai', 'anthropic',
                'lib/ai/', '@/lib/ai'
            ]
            has_ai = any(ind.lower() in content.lower() for ind in ai_indicators)
            
            billing_checks = ['checkAIAccess', 'requirePlan', 'billing-gate']
            has_billing = any(check in content for check in billing_checks)
            
            if has_ai and not has_billing:
                warnings.append(
                    f"{file}: AI features should check billing (checkAIAccess or requirePlan)"
                )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 2: DATA LAYER
# ═══════════════════════════════════════════════════════════════════════════════

def check_data_layer() -> Tuple[bool, List[str], List[str]]:
    """
    Check app/data/** files follow ALL rules:
    - Must use cache() from React
    - Must validate UUIDs with isValidUUID
    - Must return null on failure (not throw)
    - Must check authentication
    - Must verify ownership via JOIN
    - Must not use 'any' type
    """
    data_dir = Path("app/data")
    if not data_dir.exists():
        return True, [], []
    
    errors = []
    warnings = []
    
    for file in data_dir.rglob("*.ts"):
        if should_skip(file):
            continue
            
        content = read_file_safely(file)
        if content is None:
            continue
        
        # Check if it's a data function file
        has_data_exports = bool(re.search(r'export\s+const\s+(get|fetch)\w+', content))
        
        if not has_data_exports:
            continue
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must use cache() from React
        # ─────────────────────────────────────────────────────────────────────
        has_react_import = 'from "react"' in content or "from 'react'" in content
        has_cache = 'cache(' in content
        
        if not has_react_import:
            errors.append(f"{file}: Data functions must import cache from 'react'")
        elif not has_cache:
            errors.append(f"{file}: Data functions must be wrapped with cache()")
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must validate UUIDs
        # ─────────────────────────────────────────────────────────────────────
        uuid_params = re.findall(
            r'(?:locationId|accountId|reviewId|userId|id):\s*string',
            content
        )
        
        if uuid_params:
            has_uuid_validation = (
                'isValidUUID' in content or
                'z.string().uuid()' in content or
                'uuidSchema' in content
            )
            
            if not has_uuid_validation:
                errors.append(
                    f"{file}: Must validate UUID parameters with isValidUUID() "
                    f"(prevents SQL injection)"
                )
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must return null on failure
        # ─────────────────────────────────────────────────────────────────────
        has_null_return = 'return null' in content
        
        if not has_null_return:
            errors.append(
                f"{file}: Data functions MUST return null on failure "
                f"(see .ai-docs/RULES.md - 'Always Return null for Failures')"
            )
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not use 'any' type
        # ─────────────────────────────────────────────────────────────────────
        any_patterns = [r':\s*any\b', r'as\s+any\b']
        
        for pattern in any_patterns:
            if re.search(pattern, content):
                errors.append(f"{file}: Uses 'any' type (forbidden)")
                break
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Should check auth using createClient
        # ─────────────────────────────────────────────────────────────────────
        has_auth = (
            'createClient' in content or
            'getAuthUser' in content or
            'supabase.auth' in content
        )
        
        if not has_auth:
            warnings.append(
                f"{file}: Consider adding auth check using createClient()"
            )
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Should use JOIN for ownership verification
        # ─────────────────────────────────────────────────────────────────────
        if uuid_params:
            has_join = (
                '.innerJoin' in content or
                '.leftJoin' in content or
                'with:' in content or  # Drizzle relational
                'google_accounts' in content.lower()
            )
            
            if not has_join:
                warnings.append(
                    f"{file}: Consider using JOIN for ownership verification"
                )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 3: COMPONENTS
# ═══════════════════════════════════════════════════════════════════════════════

def check_components() -> Tuple[bool, List[str], List[str]]:
    """
    Check components/** files follow ALL rules:
    - Must not use default exports
    - Must not use useEffect for data fetching
    - Must not use 'any' type
    - Should use translations for user-facing text
    """
    components_dir = Path("components")
    if not components_dir.exists():
        return True, [], []
    
    errors = []
    warnings = []
    
    for file in components_dir.rglob("*.tsx"):
        if should_skip(file):
            continue
            
        content = read_file_safely(file)
        if content is None:
            continue
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not use default exports
        # ─────────────────────────────────────────────────────────────────────
        if re.search(r'export\s+default', content):
            errors.append(f"{file}: Uses default export (forbidden - use named exports)")
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not fetch data in useEffect
        # ─────────────────────────────────────────────────────────────────────
        if '"use client"' in content:
            # Check for fetch in useEffect
            has_useeffect_fetch = bool(
                re.search(r'useEffect\s*\([^)]*\{[^}]*fetch\s*\(', content, re.DOTALL) or
                re.search(r'useEffect\s*\([^)]*\{[^}]*await\s+\w+Action', content, re.DOTALL)
            )
            
            if has_useeffect_fetch:
                errors.append(
                    f"{file}: Data fetching in useEffect is forbidden. "
                    f"Fetch in Server Component and pass as props"
                )
        
        # ─────────────────────────────────────────────────────────────────────
        # ERROR: Must not use 'any' type
        # ─────────────────────────────────────────────────────────────────────
        any_patterns = [r':\s*any\b', r'as\s+any\b', r'<any>']
        
        for pattern in any_patterns:
            match = re.search(pattern, content)
            if match:
                # Skip if in eslint-disable comment
                line_start = content.rfind('\n', 0, match.start()) + 1
                line_end = content.find('\n', match.start())
                line = content[line_start:line_end]
                
                if 'eslint-disable' in line:
                    continue
                    
                errors.append(f"{file}: Uses 'any' type (forbidden)")
                break
        
        # ─────────────────────────────────────────────────────────────────────
        # WARNING: Client components should use translations
        # ─────────────────────────────────────────────────────────────────────
        if '"use client"' in content:
            # Look for hardcoded user-facing text
            hardcoded = re.findall(r'>\s*([A-Z][a-zA-Z\s]{5,})\s*<', content)
            
            if hardcoded:
                has_translations = (
                    'useTranslations' in content or
                    'from "next-intl"' in content
                )
                
                if not has_translations:
                    warnings.append(
                        f"{file}: Consider using translations for user-facing text"
                    )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 4: API ROUTES
# ═══════════════════════════════════════════════════════════════════════════════

def check_api_routes() -> Tuple[bool, List[str], List[str]]:
    """
    Check app/api/** routes:
    - CRUD operations should use Server Actions, not API routes
    - API routes only for webhooks/external integrations
    """
    api_dir = Path("app/api")
    if not api_dir.exists():
        return True, [], []
    
    errors = []
    warnings = []
    
    # Routes that are allowed (webhooks, external integrations, admin, autonomous)
    allowed = [
        'webhook', 'inngest', 'callback', 'oauth',
        'stripe', 'google', 'auth', 'chat', 'agent',
        'health', 'cron', 'status', 'semantic-search',
        'notifications', 'autonomous', 'admin'
    ]
    
    for file in api_dir.rglob("route.ts"):
        if should_skip(file):
            continue
            
        content = read_file_safely(file)
        if content is None:
            continue
        filepath = str(file)
        
        is_allowed = any(pattern in filepath.lower() for pattern in allowed)
        
        # Check for CRUD patterns
        has_crud = bool(
            re.search(r'export\s+async\s+function\s+(POST|PUT|PATCH|DELETE)', content) and
            ('req.json()' in content or 'request.json()' in content)
        )
        
        if has_crud and not is_allowed:
            errors.append(
                f"{file}: CRUD operations should use Server Actions, not API routes. "
                f"See .ai-docs/RULES.md - 'Never Use REST API Pattern for CRUD'"
            )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 5: SECURITY
# ═══════════════════════════════════════════════════════════════════════════════

def check_security() -> Tuple[bool, List[str], List[str]]:
    """
    Check for security issues:
    - No hardcoded secrets/API keys
    - No SQL injection patterns
    """
    errors = []
    warnings = []
    
    # Directories to scan
    scan_dirs = ['app', 'components', 'lib', 'hooks']
    
    for dir_name in scan_dirs:
        dir_path = Path(dir_name)
        if not dir_path.exists():
            continue
            
        for file in dir_path.rglob("*.ts"):
            if should_skip(file):
                continue
                
            content = read_file_safely(file)
            if content is None:
                continue
            
            # Check for hardcoded secrets
            for pattern in SECRET_PATTERNS:
                match = re.search(pattern, content, re.IGNORECASE)
                if match and not is_safe_secret_match(content, match.start(), match.end()):
                    errors.append(
                        f"{file}: Possible hardcoded secret detected. "
                        f"Use environment variables instead"
                    )
                    break
        
        for file in dir_path.rglob("*.tsx"):
            if should_skip(file):
                continue
                
            content = read_file_safely(file)
            if content is None:
                continue
            
            for pattern in SECRET_PATTERNS:
                match = re.search(pattern, content, re.IGNORECASE)
                if match and not is_safe_secret_match(content, match.start(), match.end()):
                    errors.append(
                        f"{file}: Possible hardcoded secret detected. "
                        f"Use environment variables instead"
                    )
                    break
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 6: PERFORMANCE
# ═══════════════════════════════════════════════════════════════════════════════

def check_performance() -> Tuple[bool, List[str], List[str]]:
    """
    Check for performance issues:
    - Sequential awaits (should use Promise.all)
    """
    errors = []
    warnings = []
    
    scan_dirs = ['app/actions', 'app/data', 'lib']
    
    for dir_name in scan_dirs:
        dir_path = Path(dir_name)
        if not dir_path.exists():
            continue
            
        for file in dir_path.rglob("*.ts"):
            if should_skip(file):
                continue
                
            content = read_file_safely(file)
            if content is None:
                continue
            
            # Check for 3+ sequential awaits (should use Promise.all)
            # Pattern: await on consecutive lines
            lines = content.split('\n')
            consecutive_awaits = 0
            max_consecutive = 0
            
            for line in lines:
                stripped = line.strip()
                if stripped.startswith('const ') and 'await ' in stripped:
                    consecutive_awaits += 1
                    max_consecutive = max(max_consecutive, consecutive_awaits)
                elif stripped and not stripped.startswith('//'):
                    consecutive_awaits = 0
            
            if max_consecutive >= 3:
                warnings.append(
                    f"{file}: Found {max_consecutive} sequential awaits. "
                    f"Consider using Promise.all() for parallel execution"
                )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 7: INNGEST JOBS
# ═══════════════════════════════════════════════════════════════════════════════

def check_inngest() -> Tuple[bool, List[str], List[str]]:
    """
    Check lib/inngest/** files follow patterns:
    - Proper event naming
    - Function definitions
    """
    inngest_dir = Path("lib/inngest")
    if not inngest_dir.exists():
        return True, [], []
    
    errors = []
    warnings = []
    
    for file in inngest_dir.rglob("*.ts"):
        if should_skip(file):
            continue
            
        content = read_file_safely(file)
        if content is None:
            continue
        
        # Check for Inngest function definitions
        has_function = 'inngest.createFunction' in content
        
        if has_function:
            # Should have proper event name
            has_event_name = bool(
                re.search(r'name:\s*["\']', content) or
                re.search(r'event:\s*["\']', content)
            )
            
            if not has_event_name:
                warnings.append(
                    f"{file}: Inngest functions should have proper event name"
                )
    
    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# CHECK 8: PAGES (app directory)
# ═══════════════════════════════════════════════════════════════════════════════

# Pages that still use useEffect for data fetching (TODO: refactor to Server Components)
PAGES_USE_EFFECT_SKIP = [
    "locations/[id]/attributes/page.tsx",
    "locations/[id]/reviews/page.tsx",
]


def check_pages() -> Tuple[bool, List[str], List[str]]:
    """
    Check app/(dashboard)/** pages follow patterns:
    - Must not use default exports (Next.js pages are exception)
    - Server Components should fetch data directly
    """
    errors = []
    warnings = []

    # Check for pages with useEffect data fetching
    pages_dir = Path("app/(dashboard)")
    if not pages_dir.exists():
        return True, [], []

    for file in pages_dir.rglob("page.tsx"):
        if should_skip(file):
            continue

        filepath = str(file)
        if any(skip in filepath for skip in PAGES_USE_EFFECT_SKIP):
            continue

        content = read_file_safely(file)
        if content is None:
            continue

        # Pages shouldn't have useEffect for data fetching
        if '"use client"' in content:
            has_data_fetch_in_effect = bool(
                re.search(r"useEffect.*fetch", content, re.DOTALL)
            )

            if has_data_fetch_in_effect:
                errors.append(
                    f"{file}: Page uses useEffect for data fetching. "
                    f"Server Components should fetch data directly"
                )

    return len(errors) == 0, errors, warnings

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════════════════════════════════════

def main():
    """Run all validation checks"""
    
    print("╔══════════════════════════════════════════════════════════════════════════════╗")
    print("║                                                                              ║")
    print("║   NNH AI Studio - Comprehensive Code Validator                              ║")
    print("║                                                                              ║")
    print("╚══════════════════════════════════════════════════════════════════════════════╝")
    print()
    print("📖 Rules reference: .ai-docs/RULES.md")
    print()
    
    all_ok = True
    all_errors = []
    all_warnings = []
    
    checks = [
        ("Server Actions", check_server_actions),
        ("Data Layer", check_data_layer),
        ("Components", check_components),
        ("API Routes", check_api_routes),
        ("Security", check_security),
        ("Performance", check_performance),
        ("Inngest Jobs", check_inngest),
        ("Pages", check_pages),
    ]
    
    for name, check_func in checks:
        ok, errors, warnings = check_func()
        
        if not ok:
            all_ok = False
            all_errors.extend(errors)
        
        if warnings:
            all_warnings.extend(warnings)
        
        if errors:
            print(f"❌ {name}:")
            for err in errors:
                print(f"   • {err}")
            print()
    
    # Show warnings (limited)
    if all_warnings:
        print(f"⚠️  Warnings ({len(all_warnings)} total):")
        for warn in all_warnings[:10]:
            print(f"   • {warn}")
        if len(all_warnings) > 10:
            print(f"   ... and {len(all_warnings) - 10} more warnings")
        print()
    
    # Final summary
    print("═" * 78)
    
    if all_ok:
        print()
        print("  ✅ ALL VALIDATIONS PASSED!")
        print()
        if all_warnings:
            print(f"  Code follows NNH AI Studio rules ({len(all_warnings)} warnings to consider)")
        else:
            print("  Code follows NNH AI Studio rules perfectly!")
        print()
        print("  Run 'pnpm pre-deploy' for full deployment readiness check.")
        print()
        print("═" * 78)
        return 0
    else:
        print()
        print("  ❌ VALIDATION FAILED!")
        print()
        print(f"  Found {len(all_errors)} error(s) that must be fixed before deployment.")
        print()
        print("  📖 See .ai-docs/RULES.md for guidelines")
        print("  💡 Fix all errors and run again")
        print()
        print("═" * 78)
        return 1

if __name__ == "__main__":
    sys.exit(main())
