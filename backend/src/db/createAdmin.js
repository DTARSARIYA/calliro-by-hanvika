import bcrypt from 'bcryptjs';
import { getDb, closeDb } from '../config/db.js';
import { runMigrations } from './migrate.js';

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : null;
}

const email = (getArg('--email') || '').trim().toLowerCase();
const password = getArg('--password') || '';
const name = (getArg('--name') || 'Calliro Admin').trim();
const roleName = (getArg('--role') || 'super_admin').trim();

if (!email || !password || password.length < 10) {
  console.error(
    'Usage: node src/db/createAdmin.js --email admin@example.com --password <min-10-chars> [--name "Name"] [--role super_admin]'
  );
  process.exit(1);
}

const db = getDb();
runMigrations(db);

const role = db.prepare('SELECT id, name FROM admin_roles WHERE name = ?').get(roleName);
if (!role) {
  console.error(`Role "${roleName}" not found. Run db:seed:demo first.`);
  closeDb();
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
db.prepare(
  `INSERT INTO admin_users (name, email, password_hash, role_id, is_active)
   VALUES (?, ?, ?, ?, 1)
   ON CONFLICT(email) DO UPDATE SET
     name = excluded.name,
     password_hash = excluded.password_hash,
     role_id = excluded.role_id,
     is_active = 1,
     updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
).run(name, email, hash, role.id);

console.log(`[CreateAdmin] Admin account ready: ${email} (role: ${role.name})`);
closeDb();
