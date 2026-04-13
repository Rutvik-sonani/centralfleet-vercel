const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

function loadDotEnvIfNeeded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const idx = line.indexOf('=');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

const CANADA_TAX_ROWS = [
  { stateCode: 'AB', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529498' }, // CEN AB GST
  { stateCode: 'BC', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 7, zohoTaxId: '30379000001529382' }, // CEN BC
  { stateCode: 'MB', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 7, zohoTaxId: '30379000001529516' }, // CEN MB
  { stateCode: 'NB', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529548' }, // CEN NB HST
  { stateCode: 'NL', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529596' }, // CEN NL HST
  { stateCode: 'NS', gstRate: 0, qstRate: 0, hstRate: 14, pstRate: 0, zohoTaxId: '30379000001529564' }, // CEN NS HST
  { stateCode: 'NT', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529580' }, // CEN NT GST
  { stateCode: 'NU', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000000251047' }, // GST
  { stateCode: 'ON', gstRate: 0, qstRate: 0, hstRate: 13, pstRate: 0, zohoTaxId: '30379000000251051' }, // ON HST
  { stateCode: 'PE', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529572' }, // CEN PE HST
  { stateCode: 'QC', gstRate: 5, qstRate: 9.975, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529532' }, // CEN QC
  { stateCode: 'SK', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 6, zohoTaxId: '30379000001529524' }, // CEN SK
  { stateCode: 'YT', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529588' }, // CEN YT GST
];

async function main() {
  loadDotEnvIfNeeded();
  const prisma = new PrismaClient();

  try {
    for (const row of CANADA_TAX_ROWS) {
      await prisma.taxRate.upsert({
        where: {
          unique_state_country: {
            stateCode: row.stateCode,
            country: 'CA',
          },
        },
        update: {
          gstRate: row.gstRate,
          qstRate: row.qstRate,
          hstRate: row.hstRate,
          pstRate: row.pstRate,
          zohoTaxId: row.zohoTaxId,
        },
        create: {
          stateCode: row.stateCode,
          country: 'CA',
          gstRate: row.gstRate,
          qstRate: row.qstRate,
          hstRate: row.hstRate,
          pstRate: row.pstRate,
          zohoTaxId: row.zohoTaxId,
        },
      });
    }

    const synced = await prisma.taxRate.findMany({
      where: { country: 'CA', stateCode: { in: CANADA_TAX_ROWS.map((x) => x.stateCode) } },
      orderBy: { stateCode: 'asc' },
      select: { stateCode: true, gstRate: true, qstRate: true, hstRate: true, pstRate: true, zohoTaxId: true },
    });

    console.log('Synced Canada tax rows:', synced.length);
    console.table(
      synced.map((r) => ({
        stateCode: r.stateCode,
        gstRate: Number(r.gstRate),
        qstRate: Number(r.qstRate),
        hstRate: Number(r.hstRate || 0),
        pstRate: Number(r.pstRate || 0),
        zohoTaxId: r.zohoTaxId || '',
      }))
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Failed to sync Canada tax rates:', error);
  process.exit(1);
});
