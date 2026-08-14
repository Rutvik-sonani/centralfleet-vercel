/**
 * Creates local DB central_fleet_test, pushes Prisma schema, and seeds dashboard test data.
 */
const { execSync } = require('child_process')
const { Client } = require('pg')

const TEST_URL = process.env.TEST_DATABASE_URL || 'postgresql://apple:password@localhost:5432/central_fleet_test'
const ADMIN_URL = TEST_URL.replace(/\/[^/]+$/, '/postgres')

async function ensureDatabase() {
  const client = new Client({ connectionString: ADMIN_URL })
  await client.connect()
  const { rows } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'central_fleet_test'")
  if (rows.length === 0) {
    await client.query('CREATE DATABASE central_fleet_test')
    console.log('Created database central_fleet_test')
  } else {
    console.log('Database central_fleet_test already exists')
  }
  await client.end()
}

async function main() {
  await ensureDatabase()
  const env = { ...process.env, DATABASE_URL: TEST_URL }
  console.log('Pushing Prisma schema...')
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit', env })
  console.log('Seeding test records...')
  execSync('node scripts/seed-dashboard-test.js', { stdio: 'inherit', env })
  console.log('\nDone. Point DATABASE_URL at:')
  console.log(TEST_URL)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
