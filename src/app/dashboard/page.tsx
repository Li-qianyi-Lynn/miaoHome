import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { auth } from '@/auth'

export const metadata: Metadata = {
  title: 'Dashboard · 我的面板',
}
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { STATUS_LABELS } from '@/lib/booking/state-machine'
import { BookingStatus } from '@prisma/client'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user) redirect('/auth/signin')

  const userId = (session.user as { id: string }).id

  const bookings = await prisma.booking.findMany({
    where: { userId, deletedAt: null },
    include: {
      bookingPets: true,
      pricingRule: { select: { name: true, nameZh: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-serif text-xl font-semibold text-ink">预约记录 · My Bookings</h2>
        <Link href="/booking/new" className="btn-primary text-sm">
          新预约 · New Booking
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="text-center py-16 border border-surface-3 rounded-2xl">
          <p className="text-4xl mb-4">🐱</p>
          <p className="font-sans text-sm text-ink-muted mb-2">还没有预约记录</p>
          <p className="font-sans text-xs text-ink-faint mb-6">No bookings yet</p>
          <Link href="/booking/new" className="btn-ghost text-sm">
            创建第一个预约 · Create your first booking
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bookings.map(booking => {
            const status = STATUS_LABELS[booking.status as BookingStatus]
            const petNames = booking.bookingPets
              .map(bp => (bp.petSnapshot as { name: string }).name)
              .join(', ')

            return (
              <Link
                key={booking.id}
                href={`/booking/${booking.id}`}
                className="block p-5 border border-surface-3 rounded-xl hover:border-rose/20 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                      {status.zh} · {status.en}
                    </span>
                  </div>
                  <p className="font-sans text-xs text-ink-faint">
                    #{booking.id.slice(-6)}
                  </p>
                </div>
                <div className="flex items-baseline gap-3 mb-1">
                  <p className="font-sans text-sm font-medium text-ink">
                    {booking.pricingRule.nameZh} · {booking.pricingRule.name}
                  </p>
                </div>
                <p className="font-sans text-xs text-ink-muted">
                  {new Date(booking.startDate).toLocaleDateString()} — {new Date(booking.endDate).toLocaleDateString()}
                  {' · '}{booking.nightCount} nights
                  {petNames && ` · ${petNames}`}
                </p>
                <p className="font-sans text-xs text-ink-faint mt-1">
                  ${(booking.totalPriceCents / 100).toFixed(2)}
                </p>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
