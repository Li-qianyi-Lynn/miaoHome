import { prisma } from '@/lib/db'
import CatsPageContent from './CatsPageContent'

export default async function CatsPage() {
  const cats = await prisma.cat.findMany({
    orderBy: { displayOrder: 'asc' },
  })

  // Serialize for client component (Decimal/Date → plain types)
  const serialized = cats.map(c => ({
    id:            c.id,
    slug:          c.slug,
    name:          c.name,
    nameEn:        c.nameEn,
    age:           c.age,
    ageZh:         c.ageZh,
    birthday:      c.birthday ? `${c.birthday.getFullYear()}-${String(c.birthday.getMonth() + 1).padStart(2, '0')}` : null,
    gender:        c.gender,
    genderZh:      c.genderZh,
    breed:         c.breed,
    breedZh:       c.breedZh,
    personality:   c.personality,
    personalityEn: c.personalityEn,
    description:   c.description,
    descriptionEn: c.descriptionEn,
    story:         c.story,
    storyEn:       c.storyEn,
    photo:         c.photo,
    accent:        c.accent,
    tags:          c.tags,
    isDeceased:    c.isDeceased,
  }))

  return <CatsPageContent cats={serialized} />
}
