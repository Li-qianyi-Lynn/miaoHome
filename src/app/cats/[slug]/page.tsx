import type { Metadata } from 'next'
import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import CatDetailContent from './CatDetailContent'

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const cat = await prisma.cat.findUnique({ where: { slug: params.slug }, select: { name: true, nameEn: true, breed: true } })
  if (!cat) return { title: 'Cat Not Found' }
  return {
    title: `${cat.nameEn} (${cat.name})`,
    description: `Meet ${cat.nameEn} — a ${cat.breed} at miaoHome. 认识${cat.name}。`,
  }
}

export default async function CatDetailPage({ params }: { params: { slug: string } }) {
  const { slug } = params

  const cat = await prisma.cat.findUnique({ where: { slug } })
  if (!cat) notFound()

  const allCats = await prisma.cat.findMany({
    orderBy: { displayOrder: 'asc' },
    select: { slug: true, name: true, nameEn: true },
  })

  const idx = allCats.findIndex(c => c.slug === slug)
  const nextCat = allCats[(idx + 1) % allCats.length]

  const serialized = {
    name:          cat.name,
    nameEn:        cat.nameEn,
    age:           cat.age,
    ageZh:         cat.ageZh,
    birthday:      cat.birthday ? `${cat.birthday.getFullYear()}-${String(cat.birthday.getMonth() + 1).padStart(2, '0')}` : null,
    gender:        cat.gender,
    genderZh:      cat.genderZh,
    breed:         cat.breed,
    breedZh:       cat.breedZh,
    personality:   cat.personality,
    personalityEn: cat.personalityEn,
    description:   cat.description,
    descriptionEn: cat.descriptionEn,
    story:         cat.story,
    storyEn:       cat.storyEn,
    photo:         cat.photo,
    accent:        cat.accent,
    tags:          cat.tags,
  }

  return (
    <CatDetailContent
      cat={serialized}
      nextCat={nextCat ? { slug: nextCat.slug, name: nextCat.name, nameEn: nextCat.nameEn } : null}
    />
  )
}

export async function generateStaticParams() {
  try {
    const cats = await prisma.cat.findMany({ select: { slug: true } })
    return cats.map(c => ({ slug: c.slug }))
  } catch {
    // During Docker build (no DB), fall back to dynamic rendering
    return []
  }
}
