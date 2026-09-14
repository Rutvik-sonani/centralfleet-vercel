/**
 * Seeds data for testing rate-request / carrier-quote sourcing.
 *
 * Creates:
 *   - 2 admin users
 *   - 20 customers (+ org + membership each)
 *   - 20 ACTIVE carriers (+ primary contact each)
 *   - 20 quotes with vehicles (mostly REQUESTED, ready to send rate requests)
 *
 * Usage:
 *   node scripts/seed-rate-request-test.js
 *   # or
 *   npm run db:seed:rate-request
 *
 * Login:
 *   admin1@centralfleet.test / Admin123!
 *   admin2@centralfleet.test / Admin123!
 *   customer01@seed.test / Customer123!
 */
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000)
const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000)
const noon = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0)
const pad = (n, w = 2) => String(n).padStart(w, '0')

const ROUTES = [
  { pickupCity: 'Toronto', pickupState: 'ON', pickupZip: 'M5V 1A1', deliveryCity: 'Montreal', deliveryState: 'QC', deliveryZip: 'H2X 1A1' },
  { pickupCity: 'Calgary', pickupState: 'AB', pickupZip: 'T2P 1A1', deliveryCity: 'Vancouver', deliveryState: 'BC', deliveryZip: 'V6B 1A1' },
  { pickupCity: 'Ottawa', pickupState: 'ON', pickupZip: 'K1P 1A1', deliveryCity: 'Toronto', deliveryState: 'ON', deliveryZip: 'M5H 2N2' },
  { pickupCity: 'Edmonton', pickupState: 'AB', pickupZip: 'T5J 0N3', deliveryCity: 'Winnipeg', deliveryState: 'MB', deliveryZip: 'R3C 0A1' },
  { pickupCity: 'Hamilton', pickupState: 'ON', pickupZip: 'L8P 1A1', deliveryCity: 'London', deliveryState: 'ON', deliveryZip: 'N6A 1A1' },
  { pickupCity: 'Mississauga', pickupState: 'ON', pickupZip: 'L5B 1A1', deliveryCity: 'Quebec City', deliveryState: 'QC', deliveryZip: 'G1R 1A1' },
  { pickupCity: 'Windsor', pickupState: 'ON', pickupZip: 'N9A 1A1', deliveryCity: 'Detroit', deliveryState: 'MI', deliveryZip: '48226' },
  { pickupCity: 'Halifax', pickupState: 'NS', pickupZip: 'B3J 1A1', deliveryCity: 'Moncton', deliveryState: 'NB', deliveryZip: 'E1C 1A1' },
  { pickupCity: 'Saskatoon', pickupState: 'SK', pickupZip: 'S7K 1A1', deliveryCity: 'Regina', deliveryState: 'SK', deliveryZip: 'S4P 1A1' },
  { pickupCity: 'Victoria', pickupState: 'BC', pickupZip: 'V8W 1A1', deliveryCity: 'Seattle', deliveryState: 'WA', deliveryZip: '98101' },
]

const VEHICLES = [
  { year: 2024, make: 'Toyota', model: 'Camry', type: 'Sedan' },
  { year: 2023, make: 'Honda', model: 'CR-V', type: 'SUV' },
  { year: 2022, make: 'Ford', model: 'F-150', type: 'Truck' },
  { year: 2024, make: 'BMW', model: 'X5', type: 'SUV' },
  { year: 2021, make: 'Tesla', model: 'Model 3', type: 'Sedan' },
  { year: 2023, make: 'Chevrolet', model: 'Silverado', type: 'Truck' },
  { year: 2022, make: 'Mazda', model: 'CX-5', type: 'SUV' },
  { year: 2024, make: 'Audi', model: 'A4', type: 'Sedan' },
]

const CARRIER_CITIES = [
  { city: 'Toronto', province: 'ON', postal: 'M5V 2T6', areas: ['ON', 'QC'] },
  { city: 'Montreal', province: 'QC', postal: 'H2Y 1C6', areas: ['QC', 'ON'] },
  { city: 'Calgary', province: 'AB', postal: 'T2P 1J9', areas: ['AB', 'BC', 'SK'] },
  { city: 'Vancouver', province: 'BC', postal: 'V6B 1A1', areas: ['BC', 'AB', 'WA'] },
  { city: 'Ottawa', province: 'ON', postal: 'K1P 5G4', areas: ['ON', 'QC'] },
  { city: 'Edmonton', province: 'AB', postal: 'T5J 2R7', areas: ['AB', 'SK'] },
  { city: 'Winnipeg', province: 'MB', postal: 'R3C 0A5', areas: ['MB', 'ON', 'SK'] },
  { city: 'Halifax', province: 'NS', postal: 'B3J 1S9', areas: ['NS', 'NB', 'PE'] },
  { city: 'Hamilton', province: 'ON', postal: 'L8P 4Y5', areas: ['ON'] },
  { city: 'Mississauga', province: 'ON', postal: 'L5B 3C1', areas: ['ON', 'QC'] },
]

const CUSTOMER_TYPES = ['DEALERSHIP', 'FLEET', 'INDIVIDUAL']
const QUOTE_STATUSES = [
  'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED',
  'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED',
  'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED', 'REQUESTED',
  'SOURCING_RATES', 'SOURCING_RATES', 'READY_FOR_REVIEW', 'REQUESTED', 'REQUESTED',
]

async function cleanSeedData() {
  console.log('Cleaning previous seed rows...')

  const seedQuotes = await prisma.quote.findMany({
    where: {
      OR: [
        { quoteId: { startsWith: 'QTE-SEED-' } },
        { quoteId: { startsWith: 'QT-SEED-' } }, // legacy seed ids
      ],
    },
    select: { id: true },
  })
  const quoteIds = seedQuotes.map((q) => q.id)

  if (quoteIds.length) {
    await prisma.carrierQuote.deleteMany({ where: { quoteId: { in: quoteIds } } })
    await prisma.carrierQuoteRequest.deleteMany({ where: { quoteId: { in: quoteIds } } })
    await prisma.quoteVehicle.deleteMany({ where: { quoteId: { in: quoteIds } } })
    await prisma.quote.deleteMany({ where: { id: { in: quoteIds } } })
  }

  await prisma.carrierContact.deleteMany({
    where: { carrierId: { startsWith: 'car-seed-' } },
  })
  await prisma.carrier.deleteMany({
    where: { id: { startsWith: 'car-seed-' } },
  })

  const seedEmails = [
    'admin1@centralfleet.test',
    'admin2@centralfleet.test',
    ...Array.from({ length: 20 }, (_, i) => `customer${pad(i + 1)}@seed.test`),
  ]

  const seedUsers = await prisma.user.findMany({
    where: { email: { in: seedEmails } },
    select: { id: true },
  })
  const userIds = seedUsers.map((u) => u.id)

  if (userIds.length) {
    await prisma.organizationMembership.deleteMany({ where: { userId: { in: userIds } } })
    await prisma.organization.deleteMany({
      where: {
        OR: [
          { primaryUserId: { in: userIds } },
          { slug: { startsWith: 'seed-customer-' } },
        ],
      },
    })
    await prisma.user.deleteMany({ where: { id: { in: userIds } } })
  }
}

async function main() {
  await cleanSeedData()

  const adminPassword = await bcrypt.hash('Admin123!', 10)
  const customerPassword = await bcrypt.hash('Customer123!', 10)
  const insuranceExpiry = noon(daysFromNow(365))
  const joinedDate = noon(daysAgo(90))

  console.log('Creating 2 admin users...')
  const admins = []
  for (const [i, name] of [
    ['Alex', 'Admin'],
    ['Jordan', 'Ops'],
  ].entries()) {
    const admin = await prisma.user.create({
      data: {
        email: `admin${i + 1}@centralfleet.test`,
        passwordHash: adminPassword,
        firstName: name[0],
        lastName: name[1],
        company: 'Central Fleet',
        role: 'ADMIN',
        phone: `41655501${pad(i)}`,
        contactPerson: `${name[0]} ${name[1]}`,
        portalStatus: 'ACTIVE',
        status: 'ACTIVE',
        isEmailVerified: true,
      },
    })
    admins.push(admin)
    console.log(`  ✅ ${admin.email}`)
  }

  console.log('Creating 20 customers...')
  const customers = []
  for (let i = 1; i <= 20; i++) {
    const n = pad(i)
    const company = `Seed Auto Group ${n}`
    const user = await prisma.user.create({
      data: {
        email: `customer${n}@seed.test`,
        passwordHash: customerPassword,
        firstName: `Cust`,
        lastName: n,
        company,
        role: 'CUSTOMER',
        customerType: CUSTOMER_TYPES[(i - 1) % CUSTOMER_TYPES.length],
        phone: `4165552${pad(i)}`,
        contactPerson: `Cust ${n}`,
        address: `${100 + i} Dealer Ave, Toronto, ON M5V 1A1`,
        paymentTerms: 'Net 30',
        creditLimit: 10000 + i * 500,
        portalStatus: 'ACTIVE',
        status: 'ACTIVE',
        isEmailVerified: true,
        accountManager: i % 2 === 0 ? 'Alex Admin' : 'Jordan Ops',
      },
    })

    const org = await prisma.organization.create({
      data: {
        name: company,
        slug: `seed-customer-${n}`,
        status: 'ACTIVE',
        primaryUserId: user.id,
      },
    })

    await prisma.organizationMembership.create({
      data: {
        organizationId: org.id,
        userId: user.id,
        role: 'OWNER',
        portalStatus: 'ACTIVE',
      },
    })

    customers.push({ user, org })
  }
  console.log(`  ✅ ${customers.length} customers + orgs`)

  console.log('Creating 20 ACTIVE carriers...')
  const carriers = []
  for (let i = 1; i <= 20; i++) {
    const n = pad(i)
    const loc = CARRIER_CITIES[(i - 1) % CARRIER_CITIES.length]
    const equipment = i % 3 === 0 ? ['ENCLOSED'] : i % 2 === 0 ? ['OPEN', 'ENCLOSED'] : ['OPEN']
    const carrier = await prisma.carrier.create({
      data: {
        id: `car-seed-${n}`,
        name: `Seed Carrier ${n}`,
        dotNumber: `DOT9${pad(i, 5)}`,
        mcNumber: `MC9${pad(i, 5)}`,
        contactName: `Dispatch ${n}`,
        contactTitle: 'Dispatcher',
        contactEmail: `dispatch${n}@seedcarrier.test`,
        contactPhone: `4165553${pad(i)}`,
        contactMobile: `4165554${pad(i)}`,
        streetAddress: `${200 + i} Transport Rd`,
        city: loc.city,
        province: loc.province,
        postalCode: loc.postal,
        country: 'Canada',
        equipmentTypes: equipment,
        coverageAreas: loc.areas,
        specialties: ['Auto Transport'],
        certifications: ['DOT Compliant'],
        capacity: 8 + (i % 5),
        insuranceCompany: 'Seed Mutual',
        liabilityCoverage: '2000000',
        cargoCoverage: '100000',
        insuranceExpiry,
        paymentTerms: i % 2 === 0 ? 'NET30' : 'NET15',
        ratePerMile: 1.5 + (i % 10) * 0.1,
        rating: 3.5 + (i % 15) * 0.1,
        performanceScore: 70 + (i % 30),
        totalLoads: 50 + i * 3,
        onTimeRate: 90 + (i % 10),
        status: 'ACTIVE',
        preferred: i <= 5,
        verified: i <= 10,
        joinedDate,
        notes: 'Seeded for rate-request testing',
      },
    })

    await prisma.carrierContact.create({
      data: {
        carrierId: carrier.id,
        name: `Dispatch ${n}`,
        title: 'Primary Dispatcher',
        email: `dispatch${n}@seedcarrier.test`,
        phone: `4165553${pad(i)}`,
        mobile: `4165554${pad(i)}`,
        type: 'PRIMARY',
        status: 'ACTIVE',
        isPrimary: true,
        preferredContact: 'EMAIL',
        department: 'Dispatch',
      },
    })

    carriers.push(carrier)
  }
  console.log(`  ✅ ${carriers.length} carriers + primary contacts`)

  console.log('Creating 20 quotes (for rate requests)...')
  for (let i = 1; i <= 20; i++) {
    const n = pad(i)
    const customer = customers[(i - 1) % customers.length]
    const route = ROUTES[(i - 1) % ROUTES.length]
    const vehicle = VEHICLES[(i - 1) % VEHICLES.length]
    const status = QUOTE_STATUSES[i - 1]
    const price = 800 + i * 50

    const quote = await prisma.quote.create({
      data: {
        // Must use QTE- prefix — admin quote APIs only resolve string IDs that start with QTE-
        quoteId: `QTE-SEED-${pad(i, 4)}`,
        userId: customer.user.id,
        organizationId: customer.org.id,
        status,
        pickupAddress: `${100 + i} Pickup St, ${route.pickupCity}, ${route.pickupState}`,
        pickupCity: route.pickupCity,
        pickupState: route.pickupState,
        pickupZip: route.pickupZip,
        pickupDate: noon(daysFromNow(3 + (i % 7))),
        pickupContactName: customer.user.contactPerson,
        pickupContactPhone: customer.user.phone,
        pickupContactEmail: customer.user.email,
        deliveryAddress: `${200 + i} Delivery Ave, ${route.deliveryCity}, ${route.deliveryState}`,
        deliveryCity: route.deliveryCity,
        deliveryState: route.deliveryState,
        deliveryZip: route.deliveryZip,
        deliveryDate: noon(daysFromNow(7 + (i % 7))),
        deliveryContactName: `Delivery Contact ${n}`,
        deliveryContactPhone: `4165555${pad(i)}`,
        deliveryContactEmail: `delivery${n}@seed.test`,
        pricePerVehicle: status === 'REQUESTED' ? null : price,
        totalPrice: status === 'REQUESTED' ? null : price,
        validUntil: noon(daysFromNow(14)),
        specialInstructions: 'Seed quote for rate-request testing',
        dealerName: customer.user.company,
        assignedVaUserId: admins[i % 2].id,
        requestedAt: daysAgo(i % 5),
        createdAt: daysAgo(i % 5),
      },
    })

    await prisma.quoteVehicle.create({
      data: {
        quoteId: quote.id,
        vin: `1HGCM${pad(i, 5)}${pad(1000 + i, 4)}`.slice(0, 17),
        year: vehicle.year,
        make: vehicle.make,
        model: vehicle.model,
        type: vehicle.type,
        condition: i % 5 === 0 ? 'NON_RUNNING' : 'RUNNING',
        transportType: i % 4 === 0 ? 'ENCLOSED' : 'OPEN',
      },
    })

    await prisma.user.update({
      where: { id: customer.user.id },
      data: { activeQuotes: { increment: 1 } },
    })
  }
  console.log('  ✅ 20 quotes + vehicles')

  console.log('\n🎉 Rate-request seed complete\n')
  console.log('Admins:')
  console.log('  admin1@centralfleet.test / Admin123!')
  console.log('  admin2@centralfleet.test / Admin123!')
  console.log('Customers:')
  console.log('  customer01@seed.test … customer20@seed.test / Customer123!')
  console.log('Carriers: car-seed-01 … car-seed-20 (ACTIVE, with primary contacts)')
  console.log('Quotes:   QTE-SEED-0001 … QTE-SEED-0020 (mostly REQUESTED — ready for rate requests)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
