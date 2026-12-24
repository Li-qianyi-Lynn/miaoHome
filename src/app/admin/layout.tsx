import Link from 'next/link'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  const role = (session?.user as { role?: string })?.role

  if (!session?.user) redirect('/auth/signin')
  if (role !== 'ADMIN') redirect('/dashboard')

  const links = [
    { href: '/admin',          label: '概览',   labelEn: 'Overview' },
    { href: '/admin/bookings', label: '预约管理', labelEn: 'Bookings' },
    { href: '/admin/cats',     label: '猫咪管理', labelEn: 'Cats' },
    { href: '/admin/users',    label: '用户',    labelEn: 'Users' },
  ]

  return (
    <div className="min-h-screen pt-24 pb-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <p className="label text-rose mb-2">Admin · 管理后台</p>
          <h1 className="font-serif text-3xl font-semibold text-ink">MiaoStories Admin</h1>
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
