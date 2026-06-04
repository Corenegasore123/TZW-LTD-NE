/**
 * I only seed admin login data — auth credentials plus matching user profile.
 * Everything else (extinguishers, inspections, etc.) I create through the app.
 */
const { execSync } = require('child_process');
const path = require('path');

const SERVICES = ['auth-service', 'user-service'];

const root = path.join(__dirname, '..');

require('dotenv').config({ path: path.join(root, '.env') });

for (const svc of SERVICES) {
  const dir = path.join(root, 'services', svc);
  console.log(`\n=== Seeding ${svc} (admin only) ===`);
  execSync('npx sequelize-cli db:seed:all', { cwd: dir, stdio: 'inherit', env: process.env });
}

console.log('\nAdmin seed complete. Use corenegasore@gmail.com / @Admin@TZW@1 to sign in.');
