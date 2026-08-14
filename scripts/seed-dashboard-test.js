/**
 * Seeds a small dashboard test dataset covering every status used by
 * Orders, Quotes, Carriers, and Rates summary cards + filters.
 *
 * Usage (against central_fleet_test):
 *   DATABASE_URL="postgresql://apple:password@localhost:5432/central_fleet_test" node scripts/seed-dashboard-test.js
 */
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000)
const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000)
const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000)
const noon = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0)

async function main() {
  console.log('Cleaning existing test rows...')
  await prisma.order.deleteMany({})
  await prisma.quoteVehicle.deleteMany({})
  await prisma.quote.deleteMany({})
  await prisma.rate.deleteMany({})
  await prisma.carrier.deleteMany({})
  await prisma.organizationMembership.deleteMany({})
  await prisma.organization.deleteMany({})
  await prisma.user.deleteMany({
    where: { email: { in: ['admin@test.local', 'customer@test.local'] } },
  })

  const passwordHash = await bcrypt.hash('Test1234!', 10)

  const admin = await prisma.user.create({
    data: {
      email: 'admin@test.local',
      passwordHash,
      firstName: 'Test',
      lastName: 'Admin',
      company: 'Central Fleet Test',
      role: 'ADMIN',
      phone: '4165550100',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
      isEmailVerified: true,
    },
  })

  const customer = await prisma.user.create({
    data: {
      email: 'customer@test.local',
      passwordHash,
      firstName: 'Test',
      lastName: 'Customer',
      company: 'Acme Auto',
      role: 'CUSTOMER',
      phone: '4165550101',
      portalStatus: 'ACTIVE',
      status: 'ACTIVE',
      isEmailVerified: true,
    },
  })

  const org = await prisma.organization.create({
    data: {
      name: 'Acme Auto',
      slug: 'acme-auto-test',
      status: 'ACTIVE',
      primaryUserId: customer.id,
    },
  })

  await prisma.organizationMembership.create({
    data: {
      organizationId: org.id,
      userId: customer.id,
      role: 'OWNER',
      portalStatus: 'ACTIVE',
    },
  })

  const lastMonth = noon(daysAgo(40))
  const insuranceExpiry = noon(daysFromNow(365))

  const carrierActive = await prisma.carrier.create({
    data: {
      id: 'car-test-active',
      name: 'Northstar Haul',
      dotNumber: 'DOT100001',
      mcNumber: 'MC100001',
      contactName: 'Sam Active',
      contactEmail: 'sam@northstar.test',
      contactPhone: '4165551001',
      streetAddress: '100 King St',
      city: 'Toronto',
      province: 'ON',
      postalCode: 'M5V 1A1',
      country: 'Canada',
      equipmentTypes: ['OPEN'],
      coverageAreas: ['ON', 'QC'],
      insuranceExpiry,
      paymentTerms: 'NET30',
      status: 'ACTIVE',
      joinedDate: lastMonth,
      createdAt: lastMonth,
    },
  })

  const carrierActive2 = await prisma.carrier.create({
    data: {
      id: 'car-test-active-2',
      name: 'Prairie Express',
      dotNumber: 'DOT100002',
      mcNumber: 'MC100002',
      contactName: 'Pat Loads',
      contactEmail: 'pat@prairie.test',
      contactPhone: '4165551002',
      streetAddress: '200 Main St',
      city: 'Calgary',
      province: 'AB',
      postalCode: 'T2P 1A1',
      country: 'Canada',
      equipmentTypes: ['ENCLOSED'],
      coverageAreas: ['AB', 'BC'],
      insuranceExpiry,
      paymentTerms: 'NET15',
      status: 'ACTIVE',
      joinedDate: lastMonth,
      createdAt: lastMonth,
    },
  })

  await prisma.carrier.create({
    data: {
      id: 'car-test-inactive',
      name: 'Lakeside Idle',
      dotNumber: 'DOT100003',
      mcNumber: 'MC100003',
      contactName: 'Lee Idle',
      contactEmail: 'lee@lakeside.test',
      contactPhone: '4165551003',
      streetAddress: '300 Queen St',
      city: 'Hamilton',
      province: 'ON',
      postalCode: 'L8P 1A1',
      country: 'Canada',
      equipmentTypes: ['OPEN'],
      coverageAreas: ['ON'],
      insuranceExpiry,
      paymentTerms: 'NET30',
      status: 'INACTIVE',
      joinedDate: lastMonth,
      createdAt: lastMonth,
    },
  })

  await prisma.carrier.create({
    data: {
      id: 'car-test-pending',
      name: 'Summit Pending',
      dotNumber: 'DOT100004',
      mcNumber: 'MC100004',
      contactName: 'Kim Pending',
      contactEmail: 'kim@summit.test',
      contactPhone: '4165551004',
      streetAddress: '400 Bay St',
      city: 'Ottawa',
      province: 'ON',
      postalCode: 'K1P 1A1',
      country: 'Canada',
      equipmentTypes: ['OPEN'],
      coverageAreas: ['ON'],
      insuranceExpiry,
      paymentTerms: 'NET30',
      status: 'PENDING',
      joinedDate: lastMonth,
      createdAt: lastMonth,
    },
  })

  await prisma.carrier.create({
    data: {
      id: 'car-test-suspended',
      name: 'Redline Suspended',
      dotNumber: 'DOT100005',
      mcNumber: 'MC100005',
      contactName: 'Rio Suspended',
      contactEmail: 'rio@redline.test',
      contactPhone: '4165551005',
      streetAddress: '500 Yonge St',
      city: 'Toronto',
      province: 'ON',
      postalCode: 'M4Y 1A1',
      country: 'Canada',
      equipmentTypes: ['OPEN'],
      coverageAreas: ['ON'],
      insuranceExpiry,
      paymentTerms: 'NET30',
      status: 'SUSPENDED',
      joinedDate: lastMonth,
      createdAt: lastMonth,
    },
  })

  const route = {
    pickupAddress: '100 Pickup Rd, Toronto, ON',
    pickupCity: 'Toronto',
    pickupState: 'ON',
    pickupZip: 'M5V 1A1',
    deliveryAddress: '200 Drop Ave, Montreal, QC',
    deliveryCity: 'Montreal',
    deliveryState: 'QC',
    deliveryZip: 'H2X 1A1',
  }

  async function makeQuote(opts) {
    const quote = await prisma.quote.create({
      data: {
        quoteId: opts.quoteId,
        userId: customer.id,
        organizationId: org.id,
        status: opts.status,
        ...route,
        pricePerVehicle: opts.price ?? 1200,
        totalPrice: opts.price ?? 1200,
        validUntil: opts.validUntil ?? null,
        requestedAt: opts.requestedAt ?? lastMonth,
        sentAt: opts.sentAt ?? null,
        respondedAt: opts.respondedAt ?? null,
        createdAt: opts.createdAt ?? lastMonth,
      },
    })
    const vehicle = await prisma.quoteVehicle.create({
      data: {
        quoteId: quote.id,
        year: 2022,
        make: 'Toyota',
        model: 'Camry',
        type: 'Sedan',
        vin: `VIN${opts.quoteId.replace(/\W/g, '').slice(-8)}`,
      },
    })
    return { quote, vehicle }
  }

  const qRequested = await makeQuote({ quoteId: 'QT-TEST-01', status: 'REQUESTED' })
  const qSourcingExpired = await makeQuote({
    quoteId: 'QT-TEST-02',
    status: 'SOURCING_RATES',
    validUntil: noon(daysAgo(10)),
  })
  const qReviewExpired = await makeQuote({
    quoteId: 'QT-TEST-03',
    status: 'READY_FOR_REVIEW',
    validUntil: noon(daysAgo(5)),
  })
  const qAssigned = await makeQuote({ quoteId: 'QT-TEST-04', status: 'CARRIER_ASSIGNED' })
  const qSent = await makeQuote({
    quoteId: 'QT-TEST-05',
    status: 'SENT',
    validUntil: noon(daysFromNow(14)),
    requestedAt: hoursAgo(5),
    sentAt: hoursAgo(2),
    createdAt: hoursAgo(5),
  })
  const qSentExpired = await makeQuote({
    quoteId: 'QT-TEST-06',
    status: 'SENT',
    validUntil: noon(daysAgo(2)),
    requestedAt: daysAgo(20),
    sentAt: daysAgo(19),
    createdAt: daysAgo(20),
  })
  const qRejected = await makeQuote({
    quoteId: 'QT-TEST-07',
    status: 'REJECTED',
    requestedAt: daysAgo(25),
    sentAt: daysAgo(24),
    respondedAt: daysAgo(23),
    createdAt: daysAgo(25),
  })
  const qCancelled = await makeQuote({ quoteId: 'QT-TEST-08', status: 'CANCELLED' })

  const qPending = await makeQuote({
    quoteId: 'QT-TEST-09',
    status: 'ACCEPTED',
    requestedAt: daysAgo(18),
    sentAt: daysAgo(17),
    respondedAt: daysAgo(16),
    createdAt: daysAgo(18),
  })
  const qConfirmed = await makeQuote({
    quoteId: 'QT-TEST-10',
    status: 'ACCEPTED',
    requestedAt: daysAgo(15),
    sentAt: daysAgo(14),
    respondedAt: daysAgo(13),
    createdAt: daysAgo(15),
  })
  const qTransit = await makeQuote({
    quoteId: 'QT-TEST-11',
    status: 'ACCEPTED',
    requestedAt: daysAgo(12),
    sentAt: daysAgo(11),
    respondedAt: daysAgo(10),
    createdAt: daysAgo(12),
  })
  const qDeliveredToday = await makeQuote({
    quoteId: 'QT-TEST-12',
    status: 'ACCEPTED',
    requestedAt: daysAgo(8),
    sentAt: daysAgo(7),
    respondedAt: daysAgo(6),
    createdAt: daysAgo(8),
  })
  const qDeliveredOnTime = await makeQuote({
    quoteId: 'QT-TEST-13',
    status: 'ACCEPTED',
    requestedAt: daysAgo(45),
    sentAt: daysAgo(44),
    respondedAt: daysAgo(43),
    createdAt: daysAgo(45),
  })
  const qDeliveredLate = await makeQuote({
    quoteId: 'QT-TEST-14',
    status: 'ACCEPTED',
    requestedAt: daysAgo(35),
    sentAt: daysAgo(34),
    respondedAt: daysAgo(33),
    createdAt: daysAgo(35),
  })
  const qOrderCancelled = await makeQuote({
    quoteId: 'QT-TEST-15',
    status: 'ACCEPTED',
    requestedAt: daysAgo(22),
    sentAt: daysAgo(21),
    respondedAt: daysAgo(20),
    createdAt: daysAgo(22),
  })

  async function makeOrder(opts) {
    return prisma.order.create({
      data: {
        orderId: opts.orderId,
        quoteId: opts.quote.id,
        userId: customer.id,
        organizationId: org.id,
        vehicleId: opts.vehicle.id,
        status: opts.status,
        carrierId: opts.carrier?.id ?? null,
        carrierName: opts.carrier?.name ?? null,
        carrierEmail: opts.carrier?.contactEmail ?? null,
        estimatedPickupDate: opts.estimatedPickup ?? null,
        estimatedDeliveryDate: opts.estimatedDelivery ?? null,
        actualPickupDate: opts.actualPickup ?? null,
        actualDeliveryDate: opts.actualDelivery ?? null,
        customerPrice: 1500,
        createdAt: opts.createdAt ?? lastMonth,
      },
    })
  }

  await makeOrder({
    orderId: 'ORD-TEST-01',
    quote: qPending.quote,
    vehicle: qPending.vehicle,
    status: 'PENDING',
    createdAt: daysAgo(2),
  })
  await makeOrder({
    orderId: 'ORD-TEST-02',
    quote: qConfirmed.quote,
    vehicle: qConfirmed.vehicle,
    status: 'CONFIRMED',
    carrier: carrierActive2,
    estimatedPickup: noon(daysFromNow(2)),
    estimatedDelivery: noon(daysFromNow(6)),
    createdAt: daysAgo(5),
  })
  await makeOrder({
    orderId: 'ORD-TEST-03',
    quote: qTransit.quote,
    vehicle: qTransit.vehicle,
    status: 'IN_TRANSIT',
    carrier: carrierActive2,
    estimatedPickup: noon(daysAgo(1)),
    actualPickup: daysAgo(1),
    estimatedDelivery: noon(daysFromNow(3)),
    createdAt: daysAgo(6),
  })
  await makeOrder({
    orderId: 'ORD-TEST-04',
    quote: qDeliveredToday.quote,
    vehicle: qDeliveredToday.vehicle,
    status: 'DELIVERED',
    carrier: carrierActive,
    estimatedPickup: noon(daysAgo(3)),
    actualPickup: daysAgo(3),
    estimatedDelivery: noon(daysFromNow(1)),
    actualDelivery: new Date(),
    createdAt: daysAgo(4),
  })
  await makeOrder({
    orderId: 'ORD-TEST-05',
    quote: qDeliveredOnTime.quote,
    vehicle: qDeliveredOnTime.vehicle,
    status: 'DELIVERED',
    carrier: carrierActive,
    estimatedPickup: noon(daysAgo(40)),
    actualPickup: daysAgo(40),
    estimatedDelivery: noon(daysAgo(36)),
    actualDelivery: daysAgo(37),
    createdAt: daysAgo(42),
  })
  await makeOrder({
    orderId: 'ORD-TEST-06',
    quote: qDeliveredLate.quote,
    vehicle: qDeliveredLate.vehicle,
    status: 'DELIVERED',
    carrier: carrierActive,
    estimatedPickup: noon(daysAgo(30)),
    actualPickup: daysAgo(30),
    estimatedDelivery: noon(daysAgo(28)),
    actualDelivery: daysAgo(25),
    createdAt: daysAgo(32),
  })
  await makeOrder({
    orderId: 'ORD-TEST-07',
    quote: qOrderCancelled.quote,
    vehicle: qOrderCancelled.vehicle,
    status: 'CANCELLED',
    createdAt: daysAgo(12),
  })

  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-01',
      carrierId: carrierActive.id,
      carrierName: carrierActive.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'Toronto',
      fromState: 'ON',
      toCity: 'Montreal',
      toState: 'QC',
      vehicleType: 'Sedan',
      equipmentType: 'OPEN',
      basePrice: 900,
      fuelSurcharge: 50,
      totalRate: 950,
      validUntil: null,
      isDisabled: false,
      createdAt: lastMonth,
    },
  })
  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-02',
      carrierId: carrierActive.id,
      carrierName: carrierActive.name,
      sourceType: 'PRICE_SHEET',
      fromCity: 'Calgary',
      fromState: 'AB',
      toCity: 'Vancouver',
      toState: 'BC',
      vehicleType: 'SUV',
      equipmentType: 'ENCLOSED',
      basePrice: 1400,
      fuelSurcharge: 80,
      totalRate: 1480,
      validUntil: noon(daysFromNow(30)),
      isDisabled: false,
      createdAt: lastMonth,
    },
  })
  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-03',
      carrierId: carrierActive2.id,
      carrierName: carrierActive2.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'Ottawa',
      fromState: 'ON',
      toCity: 'Toronto',
      toState: 'ON',
      vehicleType: 'Sedan',
      equipmentType: 'OPEN',
      basePrice: 400,
      fuelSurcharge: 20,
      totalRate: 420,
      validUntil: noon(daysFromNow(3)),
      isDisabled: false,
      createdAt: lastMonth,
    },
  })
  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-04',
      carrierId: carrierActive2.id,
      carrierName: carrierActive2.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'Hamilton',
      fromState: 'ON',
      toCity: 'Buffalo',
      toState: 'NY',
      vehicleType: 'Truck',
      equipmentType: 'OPEN',
      basePrice: 700,
      fuelSurcharge: 40,
      totalRate: 740,
      validUntil: noon(daysAgo(8)),
      isDisabled: false,
      createdAt: lastMonth,
    },
  })
  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-05',
      carrierId: carrierActive.id,
      carrierName: carrierActive.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'London',
      fromState: 'ON',
      toCity: 'Windsor',
      toState: 'ON',
      vehicleType: 'Sedan',
      equipmentType: 'OPEN',
      basePrice: 350,
      fuelSurcharge: 15,
      totalRate: 365,
      validUntil: noon(daysAgo(20)),
      isDisabled: false,
      createdAt: lastMonth,
    },
  })
  const liveRate = await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-06',
      carrierId: carrierActive.id,
      carrierName: carrierActive.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'Toronto',
      fromState: 'ON',
      toCity: 'Ottawa',
      toState: 'ON',
      vehicleType: 'Sedan',
      equipmentType: 'OPEN',
      basePrice: 500,
      fuelSurcharge: 25,
      totalRate: 525,
      validUntil: noon(daysFromNow(20)),
      isDisabled: false,
      createdAt: new Date(),
    },
  })
  await prisma.rate.create({
    data: {
      rateId: 'RT-TEST-07-OLD',
      carrierId: carrierActive.id,
      carrierName: carrierActive.name,
      sourceType: 'MANUAL_UPLOAD',
      fromCity: 'Toronto',
      fromState: 'ON',
      toCity: 'Ottawa',
      toState: 'ON',
      vehicleType: 'Sedan',
      equipmentType: 'OPEN',
      basePrice: 480,
      fuelSurcharge: 20,
      totalRate: 500,
      validUntil: noon(daysFromNow(20)),
      isDisabled: true,
      supersededByRateId: liveRate.id,
      supersededAt: new Date(),
      createdAt: lastMonth,
    },
  })

  console.log('\n========== EXPECTED DASHBOARD NUMBERS ==========')
  console.log(`
Login: admin@test.local / Test1234!

ORDERS
  Cards:
    Active Orders = PENDING + CONFIRMED + IN_TRANSIT = 1+1+1 = 3
    Delivered Today = 1 (ORD-TEST-04)
    This Month = orders created this month (ORD-TEST-01..04,07) ≈ 5
    On-Time Rate = on-time delivered / delivered with both dates = 2/3 = 67%
      on-time: ORD-TEST-04, ORD-TEST-05
      late: ORD-TEST-06
  Tabs:
    All 7 | Order Received 1 | Awaiting Pickup 1 | In Transit 1 | Delivered 3 | Cancelled 1
    1+1+1+3+1 = 7

QUOTES
  Cards:
    New Requests = REQUESTED = 1
    Awaiting Customer = SENT (QT-TEST-05 + expired QT-TEST-06) = 2
    Conversion Rate = Accepted / (Accepted + Declined + Expired)
      Accepted 7 | Declined 1 | Expired 3 (sourcing, ready for review, sent-expired)
      7 / (7+1+3) = 7/11 = 64%
    Avg Response Time = average (sentAt - requestedAt) for quotes with sentAt
  Tabs:
    All 15
    New Requests 1 | Sourcing 1 | Ready for Review 1 | Carrier Assigned 1
    Awaiting Response 2 | Accepted 7 | Declined 1 | Cancelled 1
    1+1+1+1+2+7+1+1 = 15

CARRIERS
  Cards:
    Active Carriers = 2
    Active Loads = CONFIRMED + IN_TRANSIT with carrier = 1+1 = 2
    Avg Performance = on-time delivered with carrier / delivered with dates = 2/3 = 67%
  Tabs:
    All 5 | Active 2 | Inactive 1 | Pending 1 | Suspended 1
    2+1+1+1 = 5

RATES
  Cards:
    Active Rates (available now) = not expired, not disabled = 2 no/far expiry + 1 expiring soon + 1 fresh = 4
    Fresh Quotes = created last 24h = 1 (RT-TEST-06)
  Tabs:
    All (not disabled) 6
    Active (not expiring within 7 days) 3
    Expiring Soon 1
    Expired 2
    Disabled RT-TEST-07-OLD is hidden
    3+1+2 = 6
`)
  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
