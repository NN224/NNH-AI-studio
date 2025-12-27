/**
 * Validate configuration before build
 * Ensures all required environment variables and configs are present
 */

import * as fs from 'fs';
import * as path from 'path';

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

function validateConfig(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for required files
  const requiredFiles = [
    'next.config.mjs',
    'tsconfig.json',
    'postcss.config.mjs',
  ];

  for (const file of requiredFiles) {
    const filePath = path.join(process.cwd(), file);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing required config file: ${file}`);
    }
  }

  // Check for .env.local in development
  const envLocalPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envLocalPath)) {
    warnings.push('.env.local not found - using default environment');
  }

  // Validate package.json
  const packageJsonPath = path.join(process.cwd(), 'package.json');
  if (fs.existsSync(packageJsonPath)) {
    try {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
      if (!packageJson.name) {
        errors.push('package.json missing "name" field');
      }
      if (!packageJson.version) {
        errors.push('package.json missing "version" field');
      }
    } catch (e) {
      errors.push('Invalid package.json');
    }
  } else {
    errors.push('package.json not found');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// Run validation
const result = validateConfig();

// Output results
if (result.warnings.length > 0) {
  console.log('\n⚠️  Warnings:');
  result.warnings.forEach(w => console.log(`   - ${w}`));
}

if (result.errors.length > 0) {
  console.log('\n❌ Validation Errors:');
  result.errors.forEach(e => console.log(`   - ${e}`));
  process.exit(1);
}

console.log('✅ Configuration validated successfully');
process.exit(0);
