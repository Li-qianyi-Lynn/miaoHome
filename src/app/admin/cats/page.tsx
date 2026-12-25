import Image from 'next/image'
import { prisma } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function AdminCatsPage() {
  const cats = await prisma.cat.findMany({
    orderBy: { displayOrder: 'asc' },
  })

  return (
    <div>
      <h2 className="font-serif text-xl font-semibold text-ink mb-6">猫咪管理 · Manage Cats</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cats.map(cat => (
          <div key={cat.id} className="p-5 border border-surface-3 rounded-xl">
            <div className="flex items-start gap-4">
              {cat.photo && (
                <Image src={cat.photo} alt={cat.name} width={64} height={64} className="rounded-xl object-cover flex-shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-lg font-semibold text-ink truncate">{cat.name}</h3>
                <p className="font-sans text-xs text-ink-faint">{cat.nameEn} · {cat.breedZh}</p>
                <p className="font-sans text-xs text-ink-faint mt-1">
                  Slug: {cat.slug} · Order: {cat.displayOrder}
                </p>
                {cat.isDeceased && (
                  <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded bg-gray-100 text-gray-500">已故</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="font-sans text-xs text-ink-faint text-center mt-8">
        猫咪数据管理功能开发中 · Full CRUD coming soon. Use Prisma Studio for now: <code>npm run db:studio</code>
      </p>
    </div>
  )
}
