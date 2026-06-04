/**
 * Runs Sequelize migrations for all stateful microservices in sequence.
 * reporting-service has no database and is skipped.
 */
const { execSync } = require('child_process');
const path = require('path');

const SERVICES = [
  'auth-service',
  'user-service',
  'extinguisher-service',
  'inspection-service',
  'notification-service',
];

const root = path.join(__dirname, '..');

// Load repo .env so host migrations use localhost + mapped ports (5432–5436)
require('dotenv').config({ path: path.join(root, '.env') });

for (const svc of SERVICES) {
  const dir = path.join(root, 'services', svc);
  console.log(`\n=== Migrating ${svc} ===`);
  execSync('npx sequelize-cli db:migrate', { cwd: dir, stdio: 'inherit', env: process.env });
}

console.log('\nAll migrations complete.');
