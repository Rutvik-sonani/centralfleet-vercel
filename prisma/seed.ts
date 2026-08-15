import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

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

  // Create VA admin users (Abdullah & Umair)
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

  // Create comprehensive customer user (Premier Auto Dealership - ID will be 1 when this is the first customer)
  const customerUser = await prisma.user.upsert({
    where: { email: 'sarah@premierauto.com' },
    update: {},
    create: {
      email: 'sarah@premierauto.com',
      passwordHash: hashedPassword,
      firstName: 'Sarah',
      lastName: 'Johnson',
      company: 'Premier Auto Dealership',
      role: 'CUSTOMER',
      
      // Customer-specific fields
      customerType: 'DEALERSHIP',
      status: 'ACTIVE',
      rating: 4.7,
      totalOrders: 342,
      totalSpent: 89750.00,
      averageOrderValue: 262.00,
      contactPerson: 'Sarah Johnson',
      phone: '(555) 987-6543',
      address: '456 Dealer Blvd, Austin, TX 78701',
      paymentTerms: 'Net 30',
      creditLimit: 25000.00,
      currentBalance: 3250.00,
      preferredCarriers: ['Reliable Transport Co.', 'Swift Auto Movers', 'Elite Car Carriers'],
      lastOrderDate: new Date('2024-01-15T14:30:00Z'),
      accountManager: 'Mike Rodriguez',
      activeQuotes: 3,
      activeOrders: 5,
      overdueInvoices: 1,
      paymentVelocity: 28,
      creditStatus: 'Good',
      preferredService: 'Mixed',
      
      // Portal access
      portalStatus: 'ACTIVE',
      lastLogin: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      portalUserCount: 4
    }
  })

  console.log('✅ Created customer user:', customerUser.email)

  // Create customer contacts
  const contacts = [
    {
      name: 'Sarah Johnson',
      role: 'Primary Contact',
      phone: '(555) 987-6543',
      email: 'sarah@premierauto.com',
      isPrimary: true,
      hasPortalAccess: true
    },
    {
      name: 'David Martinez',
      role: 'Fleet Manager',
      phone: '(555) 987-6544',
      email: 'fleet@premierauto.com',
      isPrimary: false,
      hasPortalAccess: true
    },
    {
      name: 'Jennifer Wong',
      role: 'Accounting',
      phone: '(555) 987-6545',
      email: 'accounting@premierauto.com',
      isPrimary: false,
      hasPortalAccess: false
    }
  ]

  for (const contactData of contacts) {
    await prisma.customerContact.upsert({
      where: { 
        unique_customer_contact: {
          userId: customerUser.id,
          email: contactData.email
        }
      },
      update: {},
      create: {
        userId: customerUser.id,
        ...contactData
      }
    })
  }

  console.log('✅ Created customer contacts')

  // Create customer addresses
  const addresses = [
    {
      name: 'Main Location',
      address: '456 Dealer Blvd, Austin, TX 78701',
      isMain: true
    },
    {
      name: 'North Branch',
      address: '789 Commerce St, Austin, TX 78702',
      isMain: false
    },
    {
      name: 'Service Center', 
      address: '123 Industrial Way, Austin, TX 78703',
      isMain: false
    }
  ]

  for (const addressData of addresses) {
    await prisma.address.create({
      data: {
        userId: customerUser.id,
        ...addressData
      }
    })
  }

  console.log('✅ Created customer addresses')

  // Create customer activities
  const activities = [
    {
      type: 'QUOTE',
      title: 'Quote Request - Dallas to Houston',
      description: '2024 BMW X5, Open Transport',
      status: 'pending',
      amount: 485.00
    },
    {
      type: 'ORDER',
      title: 'Order in Transit',
      description: 'ORD-2025-001240 - Austin to Dallas',
      status: 'in_transit',
      amount: 325.00
    },
    {
      type: 'INVOICE',
      title: 'Overdue Invoice',
      description: 'INV-2025-001235 - Payment due',
      status: 'overdue',
      amount: 450.00
    },
    {
      type: 'COMMUNICATION',
      title: 'Customer Called',
      description: 'Inquiry about delivery schedule',
      status: 'completed'
    }
  ]

  for (const activityData of activities) {
    await prisma.customerActivity.create({
      data: {
        userId: customerUser.id,
        ...activityData
      }
    })
  }

  console.log('✅ Created customer activities')

  // Create customer stats
  const stats = [
    { month: 'Jan', year: 2024, orders: 28, revenue: 7350.00, satisfaction: 4.8 },
    { month: 'Feb', year: 2024, orders: 32, revenue: 8420.00, satisfaction: 4.6 },
    { month: 'Mar', year: 2024, orders: 29, revenue: 7890.00, satisfaction: 4.9 },
    { month: 'Apr', year: 2024, orders: 35, revenue: 9180.00, satisfaction: 4.7 },
    { month: 'May', year: 2024, orders: 31, revenue: 8150.00, satisfaction: 4.8 },
    { month: 'Jun', year: 2024, orders: 33, revenue: 8640.00, satisfaction: 4.7 }
  ]

  for (const statData of stats) {
    await prisma.customerStats.upsert({
      where: {
        unique_user_month_year: {
          userId: customerUser.id,
          month: statData.month,
          year: statData.year
        }
      },
      update: {},
      create: {
        userId: customerUser.id,
        ...statData
      }
    })
  }

  console.log('✅ Created customer stats')

  // Create sample quotes, orders, and invoices for the customer
  const quote = await prisma.quote.create({
    data: {
      quoteId: 'QT-2025-001',
      userId: customerUser.id,
      status: 'REQUESTED',
      pickupAddress: '123 Main St',
      pickupCity: 'Austin',
      pickupState: 'TX',
      pickupZip: '78701',
      deliveryAddress: '456 Oak Ave',
      deliveryCity: 'Dallas',
      deliveryState: 'TX',
      deliveryZip: '75201',
      pricePerVehicle: 485.00,
      totalPrice: 485.00
    }
  })

  // Create sample orders
  const orderData = [
    {
      orderId: 'ORD-2024-001',
      status: 'DELIVERED',
      carrierName: 'Reliable Transport Co.',
      carrierContact: 'John Smith',
      carrierPhone: '(555) 123-4567',
      actualPickupDate: new Date('2024-01-10'),
      actualDeliveryDate: new Date('2024-01-12')
    },
    {
      orderId: 'ORD-2024-002',
      status: 'IN_TRANSIT',
      carrierName: 'Swift Auto Movers',
      carrierContact: 'Jane Doe',
      carrierPhone: '(555) 765-4321',
      actualPickupDate: new Date('2024-01-10')
    }
  ]

  for (const order of orderData) {
    await prisma.order.create({
      data: {
        ...order,
        quoteId: quote.id,
        userId: customerUser.id
      }
    })
  }

  // Create sample invoices
  const invoiceData = [
    {
      invoiceId: 'INV-2025-001234',
      status: 'UNPAID',
      issueDate: new Date('2025-01-16'),
      dueDate: new Date('2025-02-15'),
      subtotal: 1850.00,
      taxRate: 0.00,
      taxAmount: 0.00,
      totalAmount: 1850.00
    },
    {
      invoiceId: 'INV-2025-001235',
      status: 'OVERDUE',
      issueDate: new Date('2025-01-12'),
      dueDate: new Date('2025-01-27'),
      subtotal: 1650.00,
      taxRate: 0.00,
      taxAmount: 0.00,
      totalAmount: 1650.00
    },
    {
      invoiceId: 'INV-2025-001236',
      status: 'PAID',
      issueDate: new Date('2025-01-25'),
      dueDate: new Date('2025-02-24'),
      paidDate: new Date('2025-02-20'),
      subtotal: 2100.00,
      taxRate: 0.00,
      taxAmount: 0.00,
      totalAmount: 2100.00
    },
    {
      invoiceId: 'INV-2025-001237',
      status: 'PROCESSING',
      issueDate: new Date('2025-01-11'),
      dueDate: new Date('2025-02-10'),
      subtotal: 1750.00,
      taxRate: 0.00,
      taxAmount: 0.00,
      totalAmount: 1750.00
    }
  ]

  const createdOrders = await prisma.order.findMany({
    where: { userId: customerUser.id }
  })

  for (let i = 0; i < invoiceData.length; i++) {
    const invoice = invoiceData[i]
    const order = createdOrders[i % createdOrders.length]
    
    await prisma.invoice.create({
      data: {
        ...invoice,
        orderId: order.id,
        userId: customerUser.id
      }
    })
  }

  console.log('✅ Created sample quotes, orders, and invoices')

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