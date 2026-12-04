import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// Resolve pg and dotenv from backend/node_modules so no root node_modules is needed
const backendNodeModules = path.resolve(__dirname, '../../backend/node_modules');
const pg = require(path.join(backendNodeModules, 'pg'));
const dotenv = require(path.join(backendNodeModules, 'dotenv'));

dotenv.config({ path: path.resolve(__dirname, '../../backend/.env') });

const command = process.argv[2] || 'status';
if (!['up', 'down', 'status'].includes(command)) {
  console.error('Usage: node database/migrations/migrate.mjs <up|down|status>');
  process.exit(1);
}

const pool = new pg.Pool({
  connectionString:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgrespassword@localhost:5433/glowrep',
});

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(255) PRIMARY KEY,
      applied_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

function listMigrationVersions() {
  const files = fs.readdirSync(__dirname);
  const versions = files
    .filter((f) => f.endsWith('.up.sql'))
    .map((f) => f.replace(/\.up\.sql$/, ''))
    .sort();
  return versions;
}

async function run() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    const { rows } = await client.query(
      'SELECT version, applied_at FROM schema_migrations ORDER BY version ASC',
    );
    const applied = new Set(rows.map((r) => r.version));
    const available = listMigrationVersions();

    if (command === 'status') {
      console.log('Migrations status:');
      for (const v of available) {
        console.log(`  ${applied.has(v) ? '[APPLIED]' : '[PENDING]'} ${v}`);
      }
      return;
    }

    if (command === 'up') {
      for (const v of available) {
        if (applied.has(v)) {
          console.log(`Skipping already applied migration: ${v}`);
          continue;
        }
        const sqlPath = path.join(__dirname, `${v}.up.sql`);
        const sql = fs.readFileSync(sqlPath, 'utf8');
        console.log(`Applying migration UP: ${v}`);
        await client.query('BEGIN');
        try {
          await client.query(sql);
          await client.query(
            'INSERT INTO schema_migrations (version) VALUES ($1)',
            [v],
          );
          await client.query('COMMIT');
          console.log(`Applied ${v}`);
        } catch (err) {
          await client.query('ROLLBACK');
          throw err;
        }
      }
      return;
    }

    if (command === 'down') {
      const appliedList = rows.map((r) => r.version);
      if (appliedList.length === 0) {
        console.log('No applied migrations to roll back.');
        return;
      }
      const latest = appliedList[appliedList.length - 1];
      const sqlPath = path.join(__dirname, `${latest}.down.sql`);
      if (!fs.existsSync(sqlPath)) {
        throw new Error(`Missing down migration file: ${sqlPath}`);
      }
      const sql = fs.readFileSync(sqlPath, 'utf8');
      console.log(`Rolling back migration DOWN: ${latest}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('DELETE FROM schema_migrations WHERE version = $1', [
          latest,
        ]);
        await client.query('COMMIT');
        console.log(`Rolled back ${latest}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
