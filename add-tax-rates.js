const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  // Add Ontario tax rates (HST)
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'ON',
        country: 'CA'
      }
    },
    update: {
      hstRate: 13.0,
      gstRate: 0.0,
      qstRate: 0.0,
      pstRate: 0.0
    },
    create: {
      stateCode: 'ON',
      country: 'CA',
      gstRate: 0.0,
      qstRate: 0.0,
      hstRate: 13.0,
      pstRate: 0.0
    }
  })

  // Add Quebec tax rates (GST + QST)
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'QC',
        country: 'CA'
      }
    },
    update: {
      gstRate: 5.0,
      qstRate: 9.975,
      hstRate: 0.0,
      pstRate: 0.0
    },
    create: {
      stateCode: 'QC',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 9.975,
      hstRate: 0.0,
      pstRate: 0.0
    }
  })

  // Add British Columbia tax rates (GST + PST)
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'BC',
        country: 'CA'
      }
    },
    update: {
      gstRate: 5.0,
      qstRate: 0.0,
      hstRate: 0.0,
      pstRate: 7.0
    },
    create: {
      stateCode: 'BC',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 0.0,
      hstRate: 0.0,
      pstRate: 7.0
    }
  })

  // Add Alberta tax rates (GST only)
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'AB',
        country: 'CA'
      }
    },
    update: {},
    create: {
      stateCode: 'AB',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 0.0,
      hstRate: 0.0,
      pstRate: 0.0
    }
  })

  // Add other provinces with HST
  const hstProvinces = [
    { code: 'NB', rate: 15.0 }, // New Brunswick
    { code: 'NS', rate: 15.0 }, // Nova Scotia
    { code: 'PE', rate: 15.0 }, // Prince Edward Island
    { code: 'NL', rate: 15.0 }  // Newfoundland and Labrador
  ]

  for (const province of hstProvinces) {
    await prisma.taxRate.upsert({
      where: { 
        unique_state_country: {
          stateCode: province.code,
          country: 'CA'
        }
      },
      update: {},
      create: {
        stateCode: province.code,
        country: 'CA',
        gstRate: 0.0,
        qstRate: 0.0,
        hstRate: province.rate,
        pstRate: 0.0
      }
    })
  }

  console.log('Tax rates added successfully')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })