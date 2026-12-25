import { BookingStatus, UserRole } from '@prisma/client'
import { prisma } from '@/lib/db'
import { findTransition } from './state-machine'
import { fireSideEffects } from '@/lib/notifications/email'

export async function transitionBooking(
  bookingId: string,
  toStatus: BookingStatus,
  actor: { userId: string; role: UserRole },
  note?: string,
) {
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
      include: { user: { select: { name: true, email: true } } },
    })

    const transition = findTransition(booking.status, toStatus)

    if (!transition) {
      throw new Error(`Invalid transition: ${booking.status} → ${toStatus}`)
    }

    if (!transition.allowedRoles.includes(actor.role)) {
      throw new Error('Unauthorized status change')
    }

    const updated = await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: toStatus,
        ...(toStatus === 'CANCELLED' && {
          cancelledAt: new Date(),
          cancelReason: note,
        }),
      },
    })

    await tx.bookingStatusHistory.create({
      data: {
        bookingId,
        fromStatus: booking.status,
        toStatus,
        actorId: actor.userId,
        actorType: actor.role === 'ADMIN' ? 'ADMIN' : 'USER',
        note,
      },
    })

    return { updated, transition, user: booking.user }
  })

  // Fire side effects outside the transaction (non-blocking)
  fireSideEffects(
    result.transition.sideEffects,
    {
      bookingId: result.updated.id,
      userName: result.user.name || 'Customer',
      userEmail: result.user.email,
      serviceType: result.updated.serviceType,
      startDate: result.updated.startDate.toISOString(),
      endDate: result.updated.endDate.toISOString(),
      nightCount: result.updated.nightCount,
      totalPriceCents: result.updated.totalPriceCents,
      currency: result.updated.currency,
    },
    note,
  ).catch(err => console.error('[transition] Side effects failed:', err))

  return result.updated
}
