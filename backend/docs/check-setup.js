#!/usr/bin/env node

/**
 * Setup Verification Script for ReUnite AI
 * Checks if all required configurations are in place
 */

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkFile(filePath, label) {
  if (fs.existsSync(filePath)) {
    log(`✓ ${label} exists`, 'green');
    return true;
  } else {
    log(`✗ ${label} missing`, 'red');
    return false;
  }
}

function readEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  
  const content = fs.readFileSync(filePath, 'utf8');
  const env = {};
  
  content.split('\n').forEach(line => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^["']|["']$/g, '');
      env[key] = value;
    }
  });
  
  return env;
}

function checkEnvVariable(env, key, label, isRequired = true) {
  const value = env[key];
  const hasValue = value && value !== '' && !value.includes('your-') && !value.includes('change-this');
  
  if (hasValue) {
    log(`  ✓ ${label} configured`, 'green');
    return true;
  } else if (isRequired) {
    log(`  ✗ ${label} not configured`, 'red');
    return false;
  } else {
    log(`  ○ ${label} not configured (optional)`, 'yellow');
    return true;
  }
}

function checkMongoDBConnection(uri) {
  if (!uri) return false;
  
  if (uri.includes('mongodb+srv://')) {
    log('  ✓ Using MongoDB Atlas', 'green');
    return true;
  } else if (uri.includes('mongodb://')) {
    log('  ○ Using local MongoDB', 'yellow');
    return true;
  }
  
  return false;
}

async function main() {
  log('\n' + '='.repeat(60), 'cyan');
  log('ReUnite AI - Setup Verification', 'bold');
  log('='.repeat(60) + '\n', 'cyan');

  let allGood = true;

  // Check backend files
  log('📦 Backend Files:', 'cyan');
  const backendExists = checkFile('./backend/package.json', 'Backend package.json');
  const backendEnvExists = checkFile('./backend/.env', 'Backend .env file');
  allGood = allGood && backendExists && backendEnvExists;
  console.log();

  // Check backend environment variables
  if (backendEnvExists) {
    log('🔧 Backend Configuration:', 'cyan');
    const backendEnv = readEnvFile('./backend/.env');
    
    checkEnvVariable(backendEnv, 'PORT', 'Server Port');
    const mongoConfigured = checkEnvVariable(backendEnv, 'MONGODB_URI', 'MongoDB URI');
    if (mongoConfigured) {
      checkMongoDBConnection(backendEnv.MONGODB_URI);
    }
    checkEnvVariable(backendEnv, 'JWT_SECRET', 'JWT Secret');
    checkEnvVariable(backendEnv, 'FRONTEND_URL', 'Frontend URL');
    
    log('  Firebase Admin SDK:', 'yellow');
    const firebaseProject = checkEnvVariable(backendEnv, 'FIREBASE_PROJECT_ID', 'Project ID', false);
    const firebaseKey = checkEnvVariable(backendEnv, 'FIREBASE_PRIVATE_KEY', 'Private Key', false);
    const firebaseEmail = checkEnvVariable(backendEnv, 'FIREBASE_CLIENT_EMAIL', 'Client Email', false);
    const firebaseBucket = checkEnvVariable(backendEnv, 'FIREBASE_STORAGE_BUCKET', 'Storage Bucket', false);
    
    if (firebaseProject && firebaseKey && firebaseEmail && firebaseBucket) {
      log('  ✓ Firebase Admin fully configured', 'green');
    } else {
      log('  ⚠ Firebase Admin not configured (optional)', 'yellow');
    }
    
    checkEnvVariable(backendEnv, 'GEMINI_API_KEY', 'Gemini API Key', false);
    console.log();
  }

  // Check frontend files
  log('📦 Frontend Files:', 'cyan');
  const frontendExists = checkFile('./frontend/package.json', 'Frontend package.json');
  const frontendEnvExists = checkFile('./frontend/.env', 'Frontend .env file');
  allGood = allGood && frontendExists && frontendEnvExists;
  console.log();

  // Check frontend environment variables
  if (frontendEnvExists) {
    log('🔧 Frontend Configuration:', 'cyan');
    const frontendEnv = readEnvFile('./frontend/.env');
    
    checkEnvVariable(frontendEnv, 'VITE_API_URL', 'API URL');
    
    log('  Firebase Client SDK:', 'yellow');
    const fbApiKey = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_API_KEY', 'API Key', false);
    const fbAuthDomain = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_AUTH_DOMAIN', 'Auth Domain', false);
    const fbProjectId = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_PROJECT_ID', 'Project ID', false);
    const fbStorageBucket = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_STORAGE_BUCKET', 'Storage Bucket', false);
    const fbSenderId = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'Sender ID', false);
    const fbAppId = checkEnvVariable(frontendEnv, 'VITE_FIREBASE_APP_ID', 'App ID', false);
    
    if (fbApiKey && fbAuthDomain && fbProjectId && fbStorageBucket && fbSenderId && fbAppId) {
      log('  ✓ Firebase Client fully configured', 'green');
    } else {
      log('  ⚠ Firebase Client not configured (optional)', 'yellow');
    }
    console.log();
  }

  // Check node_modules
  log('📚 Dependencies:', 'cyan');
  checkFile('./backend/node_modules', 'Backend node_modules');
  checkFile('./frontend/node_modules', 'Frontend node_modules');
  console.log();

  // Check documentation
  log('📖 Documentation:', 'cyan');
  checkFile('./README.md', 'README.md');
  checkFile('./SETUP_GUIDE.md', 'SETUP_GUIDE.md');
  checkFile('./API_REFERENCE.md', 'API_REFERENCE.md');
  console.log();

  // Summary
  log('='.repeat(60), 'cyan');
  if (allGood) {
    log('✓ Setup looks good! You can start the application.', 'green');
    log('\nTo start:', 'cyan');
    log('  Backend:  cd backend && npm run dev', 'yellow');
    log('  Frontend: cd frontend && npm run dev', 'yellow');
  } else {
    log('⚠ Some issues found. Please check the items marked with ✗', 'yellow');
    log('\nFor help, see:', 'cyan');
    log('  ./SETUP_GUIDE.md - Complete setup instructions', 'yellow');
    log('  ./API_REFERENCE.md - API documentation', 'yellow');
  }
  log('='.repeat(60) + '\n', 'cyan');
}

main().catch(err => {
  console.error('Error running setup check:', err);
  process.exit(1);
});
