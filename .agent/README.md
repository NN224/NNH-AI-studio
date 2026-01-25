# Antigravity Kit - NNH AI Studio Integration

This folder contains Antigravity Kit - a comprehensive AI Agent toolkit integrated with NNH AI Studio.

## Structure

- `agents/` - 20 specialist agents
- `skills/` - 36 domain skills + `nnh-ai-studio/` (project-specific)
- `workflows/` - 11 slash command workflows
- `rules/` - Always-on rules (GEMINI.md + glob-rules.md)
- `scripts/` - Validation scripts

## Integration with NNH AI Studio

Antigravity Kit is integrated as **always-on rules** and **guidelines** for AI coding assistants.

**Primary Documentation:** `.ai-docs/` folder

**Key Files:**

- `.agent/rules/GEMINI.md` - Main always-on rules
- `.agent/skills/nnh-ai-studio/SKILL.md` - Project-specific knowledge
- `.agent/rules/glob-rules.md` - Folder-specific rules

## Usage

AI coding assistants automatically:

1. Load `nnh-ai-studio` skill when working on this project
2. Reference `.ai-docs/` folder for project patterns
3. Follow Antigravity Kit agents/skills for domain expertise
4. Apply glob rules based on file location

## How It Works

### 1. Always-On Rules

When any AI agent works on this codebase:

- `.agent/rules/GEMINI.md` is automatically loaded
- It directs agents to load `nnh-ai-studio` skill first
- It enforces reference to `.ai-docs/` folder

### 2. Project-Specific Skill

`.agent/skills/nnh-ai-studio/SKILL.md` provides:

- Links to all `.ai-docs/` files
- Critical rules from the project
- Tech stack information
- Code patterns quick reference

### 3. Glob Rules

`.agent/rules/glob-rules.md` applies automatically based on file location:

- `app/actions/**` → Server Actions rules
- `app/data/**` → Data Layer rules
- `components/**` → UI Component rules
- `lib/db/**` → Database rules
- `lib/inngest/**` → Background Jobs rules

### 4. Specialist Agents

20 specialist agents (frontend, backend, database, etc.) are enhanced with:

- `nnh-ai-studio` skill in their frontmatter
- Integration section in their documentation
- Direct references to `.ai-docs/` files

## Validation

Before committing code, run:

```bash
python .agent/scripts/nnh-validate.py
```

This validates:

- Server Actions use `createSafeAction`
- No `any` types
- Zod validation present
- Data functions use `cache()`
- No default exports
- UUID validation in data functions

## See Also

- [.ai-docs/README.md](../.ai-docs/README.md) - Project documentation
- [Antigravity Kit Architecture](ARCHITECTURE.md) - Kit structure
- [GEMINI.md](rules/GEMINI.md) - Always-on rules
- [nnh-ai-studio Skill](skills/nnh-ai-studio/SKILL.md) - Project-specific knowledge
