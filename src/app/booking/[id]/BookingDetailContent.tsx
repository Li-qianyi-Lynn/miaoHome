'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { cancelBooking } from '@/lib/actions/booking'
import { updateBookingStatus } from '@/lib/actions/admin'
import { STATUS_LABELS, getAvailableTransitions } from '@/lib/booking/state-machine'
import { BookingStatus } from '@prisma/client'

interface BookingProps {
  id: string
  status: BookingStatus
  serviceType: string
  startDate: string
  endDate: string
  nightCount: number
  unitPriceCents: number
  totalPriceCents: number
  currency: string
  specialNeeds: string | null
  adminNotes: string | null
  cancelReason: string | null
  createdAt: string
  pricingRule: { name: string; nameZh: string }
  user: { name: string | null; email: string; phone: string | null; wechatId: string | null }
  bookingPets: Array<{ petSnapshot: unknown; pet: { name: string } }>
  statusHistory: Array<{
    fromStatus: string; toStatus: string; actorType: string
    note: string | null; createdAt: string
    actor: { name: string | null } | null
  }>
}

export default function BookingDetailContent({ booking, isAdmin }: { booking: BookingProps; isAdmin: boolean }) {
  const [error, setError] = useState('')
  const status = STATUS_LABELS[booking.status]
  const transitions = getAvailableTransitions(booking.status, isAdmin ? 'ADMIN' : 'CUSTOMER')

  const handleTransition = async (toStatus: BookingStatus) => {
    const note = toStatus === 'CANCELLED' || toStatus === 'REJECTED'
      ? prompt(toStatus === 'CANCELLED' ? '取消原因 · Cancellation reason:' : '拒绝原因 · Rejection reason:')
      : undefined

    let result
    if (isAdmin) {
      result = await updateBookingStatus(booking.id, toStatus, note ?? undefined)
    } else {
      result = await cancelBooking(booking.id, note ?? undefined)
    }

    if (result.error) setError(result.error)
    else window.location.reload()
  }

  return (
    <div className="min-h-screen pt-28 pb-24 px-6">
      <div className="max-w-3xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}>
          <Link href={isAdmin ? '/admin/bookings' : '/dashboard'} className="inline-flex items-center gap-2 label text-ink-muted hover:text-ink transition-colors mb-8">
            <ArrowLeft size={13} /> {isAdmin ? 'All Bookings' : '返回 · Back'}
          </Link>

          <div className="flex items-start justify-between mb-8">
            <div>
              <p className="label mb-2">Booking #{booking.id.slice(-6)}</p>
              <h1 className="font-serif text-3xl font-semibold text-ink mb-2">
                {booking.pricingRule.nameZh} · {booking.pricingRule.name}
              </h1>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${status.color}`}>
                {status.zh} · {status.en}
              </span>
            </div>
            <p className="font-serif text-2xl font-semibold text-ink">
              ${(booking.totalPriceCents / 100).toFixed(2)}
            </p>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="p-4 bg-surface-2 rounded-xl">
              <p className="label mb-1">日期 · Dates</p>
              <p className="font-sans text-sm text-ink">
                {new Date(booking.startDate).toLocaleDateString()} — {new Date(booking.endDate).toLocaleDateString()}
              </p>
              <p className="font-sans text-xs text-ink-faint">{booking.nightCount} nights</p>
            </div>
            <div className="p-4 bg-surface-2 rounded-xl">
              <p className="label mb-1">单价 · Unit Price</p>
              <p className="font-sans text-sm text-ink">${(booking.unitPriceCents / 100).toFixed(2)} / night</p>
            </div>
            <div className="p-4 bg-surface-2 rounded-xl">
              <p className="label mb-1">猫咪 · Cat(s)</p>
              <p className="font-sans text-sm text-ink">
                {booking.bookingPets.map(bp => (bp.petSnapshot as { name: string }).name).join(', ')}
              </p>
            </div>
            <div className="p-4 bg-surface-2 rounded-xl">
              <p className="label mb-1">服务 · Service</p>
              <p className="font-sans text-sm text-ink">{booking.serviceType.replace(/_/g, ' ')}</p>
            </div>
          </div>

          {booking.specialNeeds && (
            <div className="p-4 bg-surface-2 rounded-xl mb-6">
              <p className="label mb-1">特殊需求 · Special Needs</p>
              <p className="font-sans text-sm text-ink-muted">{booking.specialNeeds}</p>
            </div>
          )}

          {isAdmin && (
            <div className="p-4 bg-surface-2 rounded-xl mb-6">
              <p className="label mb-1">客户信息 · Customer</p>
              <p className="font-sans text-sm text-ink">{booking.user.name} · {booking.user.email}</p>
              {booking.user.phone && <p className="font-sans text-xs text-ink-faint">{booking.user.phone}</p>}
              {booking.user.wechatId && <p className="font-sans text-xs text-ink-faint">WeChat: {booking.user.wechatId}</p>}
            </div>
          )}

          {booking.cancelReason && (
            <div className="p-4 bg-red-50 rounded-xl mb-6">
              <p className="label mb-1 text-red-600">取消/拒绝原因</p>
              <p className="font-sans text-sm text-red-700">{booking.cancelReason}</p>
            </div>
          )}

          {/* Action buttons */}
          {transitions.length > 0 && (
            <div className="flex flex-wrap gap-3 mb-8">
              {transitions.map(t => (
                <button
                  key={t.to}
                  onClick={() => handleTransition(t.to)}
                  className={`text-sm px-4 py-2 rounded-lg font-sans font-medium transition-colors ${
                    t.to === 'CANCELLED' || t.to === 'REJECTED'
                      ? 'border border-red-200 text-red-600 hover:bg-red-50'
                      : 'btn-primary'
                  }`}
                >
                  {STATUS_LABELS[t.to].zh} · {STATUS_LABELS[t.to].en}
                </button>
              ))}
            </div>
          )}

          {error && <p className="font-sans text-xs text-rose mb-4">{error}</p>}

          {/* Status timeline */}
          <div className="border-t border-surface-3 pt-8">
            <p className="label mb-4">状态历史 · Status History</p>
            <div className="flex flex-col gap-3">
              {booking.statusHistory.map((h, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-rose mt-1.5 flex-shrink-0" />
                  <div>
                    <p className="font-sans text-sm text-ink">
                      {STATUS_LABELS[h.toStatus as BookingStatus]?.zh ?? h.toStatus}
                    </p>
                    <p className="font-sans text-xs text-ink-faint">
                      {new Date(h.createdAt).toLocaleString()}
                      {h.actor?.name && ` · by ${h.actor.name}`}
                      {h.actorType === 'SYSTEM' && ' · System'}
                    </p>
                    {h.note && <p className="font-sans text-xs text-ink-muted italic mt-0.5">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
