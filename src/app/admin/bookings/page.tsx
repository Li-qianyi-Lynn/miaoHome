import { prisma } from '@/lib/db'
import Link from 'next/link'
import { STATUS_LABELS } from '@/lib/booking/state-machine'
import { BookingStatus } from '@prisma/client'

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: { status?: string; page?: string }
}) {
  const status = searchParams.status as BookingStatus | undefined
  const page = parseInt(searchParams.page ?? '1')
  const pageSize = 20

  const where = {
    deletedAt: null,
    ...(status && { status }),
  }

  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        bookingPets: true,
        pricingRule: { select: { name: true, nameZh: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.booking.count({ where }),
  ])

  const statuses: (BookingStatus | 'ALL')[] = ['ALL', 'PENDING_REVIEW', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED']

  return (
    <div>
      <h2 className="font-serif text-xl font-semibold text-ink mb-6">预约管理 · All Bookings</h2>

      {/* Status filter tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {statuses.map(s => (
          <Link
            key={s}
            href={s === 'ALL' ? '/admin/bookings' : `/admin/bookings?status=${s}`}
            className={`px-3 py-1.5 rounded-full font-sans text-xs transition-colors ${
              (s === 'ALL' && !status) || s === status
                ? 'bg-ink text-white'
                : 'bg-surface-2 text-ink-muted hover:bg-surface-3'
            }`}
          >
            {s === 'ALL' ? '全部 · All' : `${STATUS_LABELS[s].zh}`}
          </Link>
        ))}
      </div>

      {/* Bookings list */}
      {bookings.length === 0 ? (
        <div className="text-center py-16 border border-surface-3 rounded-2xl">
          <p className="font-sans text-sm text-ink-muted">暂无预约</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bookings.map(booking => {
            const s = STATUS_LABELS[booking.status]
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
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.color}`}>
                      {s.zh}
                    </span>
                    <span className="font-sans text-sm font-medium text-ink">
                      {booking.user.name ?? booking.user.email}
                    </span>
                  </div>
                  <span className="font-sans text-xs text-ink-faint">#{booking.id.slice(-6)}</span>
                </div>
                <p className="font-sans text-xs text-ink-muted">
                  {booking.pricingRule.nameZh} · {new Date(booking.startDate).toLocaleDateString()} — {new Date(booking.endDate).toLocaleDateString()}
                  {' · '}{booking.nightCount} nights · {petNames}
                  {' · '}${(booking.totalPriceCents / 100).toFixed(2)}
                </p>
              </Link>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      {total > pageSize && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: Math.ceil(total / pageSize) }, (_, i) => (
            <Link
              key={i}
              href={`/admin/bookings?${status ? `status=${status}&` : ''}page=${i + 1}`}
              className={`w-8 h-8 flex items-center justify-center rounded-lg font-sans text-sm ${
                page === i + 1 ? 'bg-ink text-white' : 'bg-surface-2 text-ink-muted hover:bg-surface-3'
              }`}
            >
              {i + 1}
            </Link>
          ))}
        </div>
      )}

      <p className="font-sans text-xs text-ink-faint text-center mt-4">共 {total} 条记录</p>
    </div>
  )
}
