import { BookingStatus, UserRole } from '@prisma/client'
import { prisma } from '@/lib/db'
import { findTransition } from './state-machine'

export async function transitionBooking(
  bookingId: string,
  toStatus: BookingStatus,
  actor: { userId: string; role: UserRole },
  note?: string,
) {
  return await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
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

    // TODO: fire side effects (email notifications)
    // await fireSideEffects(transition.sideEffects, updated)

    return updated
  })
}
