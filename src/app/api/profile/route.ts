import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function PATCH(request: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = (session.user as { id: string }).id
  const body = await request.json()

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: body.name || undefined,
      phone: body.phone || null,
      wechatId: body.wechatId || null,
    },
  })

  return NextResponse.json({ success: true })
}
