'use server'

import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'

export async function signUp(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const name = formData.get('name') as string

  if (!email || !password || !name) {
    return { error: '请填写所有字段 · All fields are required' }
  }

  if (password.length < 8) {
    return { error: '密码至少 8 位 · Password must be at least 8 characters' }
  }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return { error: '该邮箱已注册 · Email already registered' }
  }

  const hash = await bcrypt.hash(password, 12)

  await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: hash,
    },
  })

  return { success: true }
}
