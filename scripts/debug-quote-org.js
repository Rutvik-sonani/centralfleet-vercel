const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const quote = await prisma.quote.findFirst({
    where: { quoteId: 'QTE-20260902-0003' },
    select: {
      id: true,
      quoteId: true,
      userId: true,
      organizationId: true,
      dealerName: true,
      createdAt: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          company: true,
          notificationPreferences: true,
        },
      },
    },
  })
  console.log('QUOTE', JSON.stringify(quote, null, 2))

  const userId = quote?.userId || 14601
  const memberships = await prisma.organizationMembership.findMany({
    where: { userId },
    include: { organization: { select: { id: true, name: true, primaryUserId: true } } },
  })
  console.log('MEMBERSHIPS', JSON.stringify(memberships, null, 2))

  const orgs = await prisma.organization.findMany({
    where: {
      OR: [
        { name: { contains: 'Ishwar', mode: 'insensitive' } },
        { name: { contains: 'Ste-Marie', mode: 'insensitive' } },
        { name: { contains: 'new_test', mode: 'insensitive' } },
        { id: { in: [quote?.organizationId, 9043, 9084].filter(Boolean) } },
      ],
    },
    select: { id: true, name: true, primaryUserId: true },
  })
  console.log('ORGS', JSON.stringify(orgs, null, 2))

  const recent = await prisma.quote.findMany({
    where: { userId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 8,
    select: { quoteId: true, organizationId: true, dealerName: true, createdAt: true },
  })
  console.log('RECENT QUOTES', JSON.stringify(recent, null, 2))
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
