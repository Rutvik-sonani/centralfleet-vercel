const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcrypt')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Create test user
  const hashedPassword = await bcrypt.hash('password123', 10)
  
  const testUser = await prisma.user.upsert({
    where: { email: 'test@example.com' },
    update: {},
    create: {
      email: 'test@example.com',
      passwordHash: hashedPassword,
      firstName: 'Test',
      lastName: 'User',
      company: 'Test Company',
      role: 'CUSTOMER'
    }
  })

  console.log('✅ Created test user:', testUser.email)

  // Create admin user
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      company: 'Central Fleet',
      role: 'ADMIN'
    }
  })

  console.log('✅ Created admin user:', adminUser.email)

  const abdullahPassword = await bcrypt.hash('abdullah123', 10)
  const abdullahUser = await prisma.user.upsert({
    where: { email: 'abdullah@centralfleet.ca' },
    update: {
      firstName: 'Abdullah',
      lastName: 'Khan',
      company: 'Central Fleet',
      role: 'ADMIN',
      phone: '(416) 555-0101',
      contactPerson: 'Abdullah Khan',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
    },
    create: {
      email: 'abdullah@centralfleet.ca',
      passwordHash: abdullahPassword,
      firstName: 'Abdullah',
      lastName: 'Khan',
      company: 'Central Fleet',
      role: 'ADMIN',
      phone: '(416) 555-0101',
      contactPerson: 'Abdullah Khan',
      address: '100 Fleet Street, Toronto, ON M5V 2T6',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
      isEmailVerified: true,
    }
  })
  console.log('✅ Created VA admin user:', abdullahUser.email)

  const umairPassword = await bcrypt.hash('umair123', 10)
  const umairUser = await prisma.user.upsert({
    where: { email: 'umair@centralfleet.ca' },
    update: {
      firstName: 'Umair',
      lastName: 'Ahmed',
      company: 'Central Fleet',
      role: 'ADMIN',
      phone: '(416) 555-0102',
      contactPerson: 'Umair Ahmed',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
    },
    create: {
      email: 'umair@centralfleet.ca',
      passwordHash: umairPassword,
      firstName: 'Umair',
      lastName: 'Ahmed',
      company: 'Central Fleet',
      role: 'ADMIN',
      phone: '(416) 555-0102',
      contactPerson: 'Umair Ahmed',
      address: '100 Fleet Street, Toronto, ON M5V 2T6',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
      isEmailVerified: true,
    }
  })
  console.log('✅ Created VA admin user:', umairUser.email)

  console.log('🎉 Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })