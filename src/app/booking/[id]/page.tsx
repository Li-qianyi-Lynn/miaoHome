import type { Metadata } from 'next'
import { auth } from '@/auth'
import { redirect, notFound } from 'next/navigation'
import { getBookingDetail } from '@/lib/actions/booking'
import BookingDetailContent from './BookingDetailContent'

export const metadata: Metadata = {
  title: 'Booking Details · 预约详情',
}

export default async function BookingDetailPage({ params }: { params: { id: string } }) {
  const session = await auth()
  if (!session?.user) redirect('/auth/signin')

  const booking = await getBookingDetail(params.id)
  if (!booking) notFound()

  // Serialize dates for client component
  const serialized = {
    ...booking,
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
    deletedAt: booking.deletedAt?.toISOString() ?? null,
    statusHistory: booking.statusHistory.map(h => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
    })),
    bookingPets: booking.bookingPets.map(bp => ({
      ...bp,
      pet: {
        ...bp.pet,
        birthDate: bp.pet.birthDate?.toISOString() ?? null,
        weightKg: bp.pet.weightKg ? Number(bp.pet.weightKg) : null,
        createdAt: bp.pet.createdAt.toISOString(),
        updatedAt: bp.pet.updatedAt.toISOString(),
        deletedAt: bp.pet.deletedAt?.toISOString() ?? null,
      },
    })),
  }

  const isAdmin = (session.user as { role?: string }).role === 'ADMIN'

  return <BookingDetailContent booking={serialized} isAdmin={isAdmin} />
}
