import { prisma } from '@/lib/db'
import { notFound } from 'next/navigation'
import CatDetailContent from './CatDetailContent'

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
  const cats = await prisma.cat.findMany({ select: { slug: true } })
  return cats.map(c => ({ slug: c.slug }))
}
