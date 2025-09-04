const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  // Add Ontario tax rates
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'ON',
        country: 'CA'
      }
    },
    update: {},
    create: {
      stateCode: 'ON',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 8.0
    }
  })

  // Add Quebec tax rates
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'QC',
        country: 'CA'
      }
    },
    update: {},
    create: {
      stateCode: 'QC',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 9.975
    }
  })

  // Add British Columbia tax rates
  await prisma.taxRate.upsert({
    where: { 
      unique_state_country: {
        stateCode: 'BC',
        country: 'CA'
      }
    },
    update: {},
    create: {
      stateCode: 'BC',
      country: 'CA',
      gstRate: 5.0,
      qstRate: 7.0
    }
  })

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