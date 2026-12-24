'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { BookingStatus, ServiceType } from '@prisma/client'
import { transitionBooking } from '@/lib/booking/transition'
import { revalidatePath } from 'next/cache'

async function requireAdmin() {
  const session = await auth()
  const user = session?.user as { id: string; role: string } | undefined
  if (!user || user.role !== 'ADMIN') throw new Error('Unauthorized')
  return user
}

export async function getAllBookings(filters?: {
  status?: BookingStatus
  serviceType?: ServiceType
  page?: number
  pageSize?: number
}) {
  await requireAdmin()

  const page = filters?.page ?? 1
  const pageSize = filters?.pageSize ?? 20
  const skip = (page - 1) * pageSize

  const where = {
    deletedAt: null,
    ...(filters?.status && { status: filters.status }),
    ...(filters?.serviceType && { serviceType: filters.serviceType }),
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        bookingPets: true,
        pricingRule: { select: { name: true, nameZh: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: pageSize,
    }),
    prisma.booking.count({ where }),
  ])

  return { bookings, total, page, pageSize, totalPages: Math.ceil(total / pageSize) }
}

export async function updateBookingStatus(bookingId: string, toStatus: BookingStatus, note?: string) {
  const admin = await requireAdmin()

  try {
    await transitionBooking(bookingId, toStatus, { userId: admin.id, role: 'ADMIN' }, note)
    revalidatePath('/admin/bookings')
    revalidatePath('/admin')
    return { success: true }
  } catch (e) {
    return { error: (e as Error).message }
  }
}

export async function addAdminNote(bookingId: string, note: string) {
  await requireAdmin()

  await prisma.booking.update({
    where: { id: bookingId },
    data: { adminNotes: note },
  })

  revalidatePath(`/admin/bookings/${bookingId}`)
  return { success: true }
}

export async function getAdminStats() {
  await requireAdmin()

  const [pendingCount, inProgressCount, totalBookings, totalUsers] = await Promise.all([
    prisma.booking.count({ where: { status: 'PENDING_REVIEW', deletedAt: null } }),
    prisma.booking.count({ where: { status: 'IN_PROGRESS', deletedAt: null } }),
    prisma.booking.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null, role: 'CUSTOMER' } }),
  ])

  return { pendingCount, inProgressCount, totalBookings, totalUsers }
}
