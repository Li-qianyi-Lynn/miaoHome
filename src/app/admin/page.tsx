import type { Metadata } from 'next'
import { getAdminStats } from '@/lib/actions/admin'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Admin Dashboard',
}

export default async function AdminOverview() {
  const stats = await getAdminStats()

  return (
    <div>
      <h2 className="font-serif text-xl font-semibold text-ink mb-6">概览 · Overview</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { n: stats.pendingCount, l: '待审核 · Pending', color: 'text-amber-600', href: '/admin/bookings?status=PENDING_REVIEW' },
          { n: stats.inProgressCount, l: '服务中 · In Progress', color: 'text-purple-600', href: '/admin/bookings?status=IN_PROGRESS' },
          { n: stats.totalBookings, l: '总预约 · Total', color: 'text-ink', href: '/admin/bookings' },
          { n: stats.totalUsers, l: '用户数 · Users', color: 'text-ink', href: '/admin/users' },
        ].map(({ n, l, color, href }) => (
          <Link key={l} href={href} className="p-5 border border-surface-3 rounded-xl hover:border-rose/20 transition-colors">
            <p className={`font-serif text-3xl font-semibold ${color}`}>{n}</p>
            <p className="label mt-1">{l}</p>
          </Link>
        ))}
      </div>

      {stats.pendingCount > 0 && (
        <div className="p-5 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="font-sans text-sm font-medium text-amber-800">
            有 {stats.pendingCount} 个预约等待审核
          </p>
          <p className="font-sans text-xs text-amber-600 mt-1">
            {stats.pendingCount} booking(s) need your review
          </p>
          <Link href="/admin/bookings?status=PENDING_REVIEW" className="inline-block mt-3 font-sans text-xs text-amber-700 underline underline-offset-2">
            去审核 → View pending
          </Link>
        </div>
      )}
    </div>
  )
}
