'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { ServiceType, BookingStatus } from '@prisma/client'
import { calculateNights } from '@/lib/booking/pricing'
import { transitionBooking } from '@/lib/booking/transition'
import { revalidatePath } from 'next/cache'
import { notifyNewBooking } from '@/lib/notifications/email'

export async function createBooking(formData: FormData) {
  const session = await auth()
  if (!session?.user) return { error: '请先登录' }

  const userId = (session.user as { id: string }).id
  const serviceType = formData.get('serviceType') as ServiceType
  const startDateStr = formData.get('startDate') as string
  const endDateStr = formData.get('endDate') as string
  const petIds = (formData.get('petIds') as string)?.split(',').filter(Boolean)
  const specialNeeds = (formData.get('specialNeeds') as string)?.trim() || null

  if (!serviceType || !startDateStr || !endDateStr) {
    return { error: '请填写所有必填字段' }
  }

  if (!petIds?.length) {
    return { error: '请至少选择一只猫咪' }
  }

  const startDate = new Date(startDateStr)
  const endDate = new Date(endDateStr)

  if (endDate <= startDate) {
    return { error: '结束日期必须在开始日期之后' }
  }

  const nightCount = calculateNights(startDate, endDate)

  // Verify pets belong to this user
  const pets = await prisma.pet.findMany({
    where: { id: { in: petIds }, ownerId: userId, deletedAt: null },
  })

  if (pets.length !== petIds.length) {
    return { error: '部分猫咪不存在' }
  }

  // Find matching pricing rule
  const pricingRule = await prisma.pricingRule.findFirst({
    where: {
      serviceType,
      isActive: true,
      minNights: { lte: nightCount },
      AND: [
        { OR: [{ maxNights: null }, { maxNights: { gte: nightCount } }] },
        { OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }] },
      ],
      effectiveFrom: { lte: new Date() },
    },
    orderBy: { minNights: 'desc' },
  })

  if (!pricingRule) {
    return { error: '未找到匹配的价格规则，请联系我们' }
  }

  const unitPriceCents = Math.round(Number(pricingRule.pricePerNight) * 100)
  const totalPriceCents = unitPriceCents * nightCount

  const booking = await prisma.booking.create({
    data: {
      userId,
      pricingRuleId: pricingRule.id,
      status: 'PENDING_REVIEW',
      serviceType,
      startDate,
      endDate,
      nightCount,
      unitPriceCents,
      totalPriceCents,
      currency: 'USD',
      specialNeeds,
      bookingPets: {
        create: pets.map(pet => ({
          petId: pet.id,
          petSnapshot: {
            name: pet.name,
            breed: pet.breed,
            gender: pet.gender,
            weightKg: pet.weightKg ? Number(pet.weightKg) : null,
            medicalNotes: pet.medicalNotes,
            feedingNotes: pet.feedingNotes,
            temperament: pet.temperament,
          },
        })),
      },
      statusHistory: {
        create: {
          fromStatus: 'PENDING_REVIEW',
          toStatus: 'PENDING_REVIEW',
          actorId: userId,
          actorType: 'USER',
          note: 'Booking created',
        },
      },
    },
  })

  // Notify admin of new booking (non-blocking)
  notifyNewBooking({
    bookingId: booking.id,
    userName: session.user.name || 'Customer',
    userEmail: session.user.email || '',
    serviceType,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    nightCount,
    totalPriceCents,
    currency: 'USD',
  }).catch(err => console.error('[booking] Admin notification failed:', err))

  revalidatePath('/dashboard')
  return { success: true, bookingId: booking.id }
}

export async function cancelBooking(bookingId: string, reason?: string) {
  const session = await auth()
  if (!session?.user) return { error: '请先登录' }

  const user = session.user as { id: string; role: string }

  try {
    await transitionBooking(
      bookingId,
      'CANCELLED',
      { userId: user.id, role: user.role as 'CUSTOMER' | 'ADMIN' },
      reason,
    )
    revalidatePath('/dashboard')
    revalidatePath('/admin/bookings')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function getMyBookings(status?: BookingStatus) {
  const session = await auth()
  if (!session?.user) return []

  const userId = (session.user as { id: string }).id

  return prisma.booking.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(status && { status }),
    },
    include: {
      bookingPets: true,
      pricingRule: { select: { name: true, nameZh: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getBookingDetail(bookingId: string) {
  const session = await auth()
  if (!session?.user) return null

  const user = session.user as { id: string; role: string }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      bookingPets: { include: { pet: true } },
      pricingRule: { select: { name: true, nameZh: true } },
      statusHistory: { orderBy: { createdAt: 'asc' }, include: { actor: { select: { name: true } } } },
      user: { select: { name: true, email: true, phone: true, wechatId: true } },
    },
  })

  if (!booking) return null

  // Customers can only see their own bookings
  if (user.role !== 'ADMIN' && booking.userId !== user.id) return null

  return booking
}
