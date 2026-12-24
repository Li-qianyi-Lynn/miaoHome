import { prisma } from '@/lib/db'
import HomeContent from './HomeContent'

export default async function HomePage() {
  const cats = await prisma.cat.findMany({
    orderBy: { displayOrder: 'asc' },
    take: 4,
  })

  const serialized = cats.map(c => ({
    id:       c.id,
    slug:     c.slug,
    name:     c.name,
    nameEn:   c.nameEn,
    age:      c.age,
    ageZh:    c.ageZh,
    birthday: c.birthday ? `${c.birthday.getFullYear()}-${String(c.birthday.getMonth() + 1).padStart(2, '0')}` : null,
    gender:   c.gender,
    genderZh: c.genderZh,
    breed:    c.breed,
    breedZh:  c.breedZh,
    photo:    c.photo,
    accent:   c.accent,
    tags:     c.tags,
  }))

  return <HomeContent cats={serialized} />
}
