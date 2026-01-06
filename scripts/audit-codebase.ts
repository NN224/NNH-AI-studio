import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// 🎨 Colors for output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  bold: '\x1b[1m',
};

function log(message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') {
  const color =
    type === 'success' ? colors.green :
    type === 'error' ? colors.red :
    type === 'warn' ? colors.yellow : colors.blue;
  console.log(`${color}${colors.bold}[${type.toUpperCase()}]${colors.reset} ${message}`);
}

// 📂 Helper to walk directories
function getAllFiles(dirPath: string, arrayOfFiles: string[] = []) {
  const files = fs.readdirSync(dirPath);
  files.forEach((file) => {
    if (fs.statSync(dirPath + '/' + file).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== '.next') {
        getAllFiles(dirPath + '/' + file, arrayOfFiles);
      }
    } else {
      arrayOfFiles.push(path.join(dirPath, '/', file));
    }
  });
  return arrayOfFiles;
}

let hasError = false;

// 🔍 CHECK 1: Safe Action Architecture Violation
function checkSafeActions() {
  log('Checking Server Actions Architecture...', 'info');
  const actionsDir = path.join(process.cwd(), 'app', 'actions');
  if (!fs.existsSync(actionsDir)) return;

  const files = getAllFiles(actionsDir);
  let violations = 0;

  files.forEach((file) => {
    if (!file.endsWith('.ts')) return;
    const content = fs.readFileSync(file, 'utf8');

    // Rule: Don't use createClient() inside action body (use ctx instead)
    if (content.includes('createClient()') && !content.includes('export const createClient')) {
      // Exclude imports
      const lines = content.split('\n');
      lines.forEach((line, index) => {
        if (line.includes('createClient()') && !line.trim().startsWith('import')) {
          console.error(`${colors.red}❌ Violation in ${path.basename(file)}:${index + 1}${colors.reset}`);
          console.error(`   Found manual 'createClient()'. Please use 'ctx.supabase' injected from context.`);
          violations++;
          hasError = true;
        }
      });
    }
  });

  if (violations === 0) log('✅ Safe Actions Architecture: CLEAN', 'success');
}

// 🔍 CHECK 2: Forbidden Client-Side Fetches
function checkClientComponents() {
  log('Checking Client Components for Forbidden Fetches...', 'info');
  const componentsDir = path.join(process.cwd(), 'components');
  const files = getAllFiles(componentsDir);
  let violations = 0;

  files.forEach((file) => {
    if (!file.endsWith('.tsx')) return;
    const content = fs.readFileSync(file, 'utf8');

    // Rule: Avoid fetch('/api/...') for internal logic
    // We allow external fetches or strictly necessary ones
    if (content.includes('fetch("/api/') || content.includes("fetch('/api/")) {
      // Allow specific whitelisted paths:
      // - /api/chat, /api/agent: AI streaming endpoints
      // - /api/status: Public status endpoint with external API + caching
      // - /api/semantic-search: Streaming search endpoint
      if (
        content.includes('/api/chat') ||
        content.includes('/api/agent') ||
        content.includes('/api/status') ||
        content.includes('/api/semantic-search')
      ) return;

      console.warn(`${colors.yellow}⚠️ Warning in ${path.basename(file)}${colors.reset}`);
      console.warn(`   Found 'fetch(/api/...)'. Consider using a Server Action with 'useServerAction' hook instead.`);
      violations++;
    }
  });

  if (violations === 0) log('✅ Client Components: OPTIMIZED', 'success');
}

// 🔍 CHECK 3: Zombie API Routes
function checkZombieRoutes() {
  log('Checking for Zombie API Routes...', 'info');
  const apiDir = path.join(process.cwd(), 'app', 'api');
  
  // List of routes we AGREED to delete
  const forbiddenRoutes = [
    'post-templates',
    'waitlist',
    'notifications/preferences'
  ];

  let foundZombies = 0;
  
  if (fs.existsSync(apiDir)) {
    forbiddenRoutes.forEach(route => {
      const routePath = path.join(apiDir, route);
      if (fs.existsSync(routePath)) {
        console.error(`${colors.red}❌ Zombie Route Found: /app/api/${route}${colors.reset}`);
        console.error(`   This route should have been migrated to a Server Action. Please DELETE it.`);
        foundZombies++;
        hasError = true;
      }
    });
  }

  if (foundZombies === 0) log('✅ API Routes: CLEAN', 'success');
}

// 🔍 CHECK 4: Standard Type Check
function runTypeCheck() {
  log('Running TypeScript Compiler...', 'info');
  try {
    execSync('npx tsc --noEmit', { stdio: 'inherit' });
    log('✅ TypeScript: PASSING', 'success');
  } catch (e) {
    console.error(`${colors.red}❌ TypeScript Errors Found${colors.reset}`);
    hasError = true;
  }
}

// 🚀 RUN ALL CHECKS
async function runAudit() {
  console.log(`${colors.bold}\n🔍 NNH AI STUDIO - ARCHITECTURE AUDIT\n=====================================${colors.reset}`);
  
  checkZombieRoutes();
  checkSafeActions();
  checkClientComponents();
  runTypeCheck();

  console.log(`${colors.bold}\n=====================================${colors.reset}`);
  
  if (hasError) {
    console.log(`${colors.red}${colors.bold}⛔ AUDIT FAILED. Fix errors before sleeping! ⛔${colors.reset}\n`);
    process.exit(1);
  } else {
    console.log(`${colors.green}${colors.bold}🎉 AUDIT PASSED. Sleep well, Architect. 🎉${colors.reset}\n`);
    process.exit(0);
  }
}

runAudit();