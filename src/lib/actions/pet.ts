'use server'

import { auth } from '@/auth'
import { prisma } from '@/lib/db'
import { revalidatePath } from 'next/cache'

export async function getMyPets() {
  const session = await auth()
  if (!session?.user) return []

  const userId = (session.user as { id: string }).id
  return prisma.pet.findMany({
    where: { ownerId: userId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })
}

export async function createPet(formData: FormData) {
  const session = await auth()
  if (!session?.user) return { error: '请先登录' }

  const userId = (session.user as { id: string }).id
  const name = formData.get('name') as string

  if (!name?.trim()) return { error: '请输入猫咪名字' }

  const pet = await prisma.pet.create({
    data: {
      ownerId: userId,
      name: name.trim(),
      breed: (formData.get('breed') as string)?.trim() || null,
      gender: (formData.get('gender') as string)?.trim() || null,
      birthDate: formData.get('birthDate') ? new Date(formData.get('birthDate') as string) : null,
      weightKg: formData.get('weightKg') ? parseFloat(formData.get('weightKg') as string) : null,
      medicalNotes: (formData.get('medicalNotes') as string)?.trim() || null,
      feedingNotes: (formData.get('feedingNotes') as string)?.trim() || null,
      temperament: (formData.get('temperament') as string)?.trim() || null,
      isNeutered: formData.get('isNeutered') === 'true' ? true : formData.get('isNeutered') === 'false' ? false : null,
    },
  })

  revalidatePath('/dashboard/pets')
  return { success: true, petId: pet.id }
}

export async function updatePet(petId: string, formData: FormData) {
  const session = await auth()
  if (!session?.user) return { error: '请先登录' }

  const userId = (session.user as { id: string }).id

  const pet = await prisma.pet.findFirst({
    where: { id: petId, ownerId: userId, deletedAt: null },
  })
  if (!pet) return { error: '猫咪不存在' }

  await prisma.pet.update({
    where: { id: petId },
    data: {
      name: (formData.get('name') as string)?.trim() || pet.name,
      breed: (formData.get('breed') as string)?.trim() || null,
      gender: (formData.get('gender') as string)?.trim() || null,
      birthDate: formData.get('birthDate') ? new Date(formData.get('birthDate') as string) : null,
      weightKg: formData.get('weightKg') ? parseFloat(formData.get('weightKg') as string) : null,
      medicalNotes: (formData.get('medicalNotes') as string)?.trim() || null,
      feedingNotes: (formData.get('feedingNotes') as string)?.trim() || null,
      temperament: (formData.get('temperament') as string)?.trim() || null,
      isNeutered: formData.get('isNeutered') === 'true' ? true : formData.get('isNeutered') === 'false' ? false : null,
    },
  })

  revalidatePath('/dashboard/pets')
  return { success: true }
}

export async function deletePet(petId: string) {
  const session = await auth()
  if (!session?.user) return { error: '请先登录' }

  const userId = (session.user as { id: string }).id

  const pet = await prisma.pet.findFirst({
    where: { id: petId, ownerId: userId, deletedAt: null },
  })
  if (!pet) return { error: '猫咪不存在' }

  await prisma.pet.update({
    where: { id: petId },
    data: { deletedAt: new Date() },
  })

  revalidatePath('/dashboard/pets')
  return { success: true }
}
