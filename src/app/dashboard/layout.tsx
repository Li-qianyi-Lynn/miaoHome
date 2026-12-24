import Link from 'next/link'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/auth/signin')

  const links = [
    { href: '/dashboard',       label: '我的预约', labelEn: 'Bookings' },
    { href: '/dashboard/pets',  label: '我的猫咪', labelEn: 'My Cats' },
    { href: '/dashboard/profile', label: '个人资料', labelEn: 'Profile' },
  ]

  return (
    <div className="min-h-screen pt-24 pb-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <p className="label mb-2">Dashboard · 个人中心</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">
            你好, {session.user.name ?? 'there'} 👋
          </h1>
        </div>

        <div className="flex gap-1 mb-8 border-b border-surface-3">
          {links.map(({ href, label, labelEn }) => (
            <Link
              key={href}
              href={href}
              className="px-4 py-3 font-sans text-sm text-ink-muted hover:text-ink transition-colors
                         border-b-2 border-transparent hover:border-rose/30"
            >
              {label} <span className="text-ink-faint text-xs ml-1">{labelEn}</span>
            </Link>
          ))}
        </div>

        {children}
      </div>
    </div>
  )
}
