import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    include: {
      _count: { select: { bookings: true, pets: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <div>
      <h2 className="font-serif text-xl font-semibold text-ink mb-6">用户管理 · Users</h2>

      <div className="border border-surface-3 rounded-xl overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-surface-2 border-b border-surface-3">
              <th className="label px-4 py-3 text-left">名字</th>
              <th className="label px-4 py-3 text-left">Email</th>
              <th className="label px-4 py-3 text-left">角色</th>
              <th className="label px-4 py-3 text-center">预约</th>
              <th className="label px-4 py-3 text-center">猫咪</th>
              <th className="label px-4 py-3 text-left">注册时间</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id} className="border-b border-surface-3 last:border-0 hover:bg-surface-2/50">
                <td className="px-4 py-3 font-sans text-sm text-ink">{user.name ?? '—'}</td>
                <td className="px-4 py-3 font-sans text-sm text-ink-muted">{user.email}</td>
                <td className="px-4 py-3">
                  <span className={`font-sans text-xs px-2 py-0.5 rounded-full ${
                    user.role === 'ADMIN' ? 'bg-rose/10 text-rose' : 'bg-surface-2 text-ink-faint'
                  }`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-4 py-3 font-sans text-sm text-ink-muted text-center">{user._count.bookings}</td>
                <td className="px-4 py-3 font-sans text-sm text-ink-muted text-center">{user._count.pets}</td>
                <td className="px-4 py-3 font-sans text-xs text-ink-faint">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="font-sans text-xs text-ink-faint text-center mt-4">共 {users.length} 位用户</p>
    </div>
  )
}
