import { ServiceType } from '@prisma/client'
import { prisma } from '@/lib/db'

export async function matchPricingRule(serviceType: ServiceType, nightCount: number) {
  const now = new Date()

  const rule = await prisma.pricingRule.findFirst({
    where: {
      serviceType,
      isActive: true,
      minNights: { lte: nightCount },
      effectiveFrom: { lte: now },
      AND: [
        {
          OR: [
            { maxNights: null },
            { maxNights: { gte: nightCount } },
          ],
        },
        {
          OR: [
            { effectiveTo: null },
            { effectiveTo: { gte: now } },
          ],
        },
      ],
    },
    orderBy: { minNights: 'desc' },
  })

  return rule
}

export function calculateNights(startDate: Date, endDate: Date): number {
  const diffMs = endDate.getTime() - startDate.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

export function calculateTotal(pricePerNightCents: number, nightCount: number): number {
  return pricePerNightCents * nightCount
}
