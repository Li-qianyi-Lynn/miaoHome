import { PrismaClient, ServiceType } from '@prisma/client'
import { cats, pricing } from '../src/lib/data/cats'

const prisma = new PrismaClient()

function toSlug(nameEn: string) {
  return nameEn.toLowerCase().replace(/\s+/g, '-').replace(/[&]/g, 'and')
}

async function main() {
  console.log('Seeding cats...')

  for (let i = 0; i < cats.length; i++) {
    const c = cats[i]
    await prisma.cat.upsert({
      where: { slug: toSlug(c.nameEn) },
      update: {},
      create: {
        slug:          toSlug(c.nameEn),
        name:          c.name,
        nameEn:        c.nameEn,
        breed:         c.breed,
        breedZh:       c.breedZh,
        gender:        c.gender,
        genderZh:      c.genderZh,
        birthday:      c.birthday ? new Date(`${c.birthday}-01`) : null,
        age:           c.age,
        ageZh:         c.ageZh,
        personality:   c.personality,
        personalityEn: c.personalityEn,
        description:   c.description,
        descriptionEn: c.descriptionEn,
        story:         c.story ?? null,
        storyEn:       c.storyEn ?? null,
        photo:         c.photo ?? null,
        accent:        c.accent,
        tags:          c.tags,
        isDeceased:    false,
        displayOrder:  i,
      },
    })
  }

  console.log(`  ✓ ${cats.length} cats seeded`)

  console.log('Seeding pricing rules...')

  const serviceType = ServiceType.HOME_BOARDING

  const pricingData = [
    {
      name:     pricing[0].nameEn,
      nameZh:   pricing[0].name,
      minNights: 1,
      maxNights: 6,
      pricePerNight: pricing[0].price,
      features: pricing[0].features,
      badge:    null,
    },
    {
      name:     pricing[1].nameEn,
      nameZh:   pricing[1].name,
      minNights: 7,
      maxNights: 29,
      pricePerNight: pricing[1].price,
      features: pricing[1].features,
      badge:    pricing[1].badge ?? null,
    },
    {
      name:     pricing[2].nameEn,
      nameZh:   pricing[2].name,
      minNights: 30,
      maxNights: null,
      pricePerNight: '0', // pending
      features: pricing[2].features,
      badge:    null,
    },
  ]

  for (const p of pricingData) {
    const existing = await prisma.pricingRule.findFirst({
      where: { name: p.name, serviceType, isActive: true },
    })
    if (!existing) {
      await prisma.pricingRule.create({
        data: {
          serviceType,
          name:          p.name,
          nameZh:        p.nameZh,
          minNights:     p.minNights,
          maxNights:     p.maxNights,
          pricePerNight: p.pricePerNight === 'pending' ? 0 : parseFloat(p.pricePerNight),
          currency:      'USD',
          badge:         p.badge,
          features:      p.features,
          isActive:      p.pricePerNight !== 'pending',
        },
      })
    }
  }

  console.log('  ✓ 3 pricing rules seeded')

  console.log('Seeding admin user...')

  await prisma.user.upsert({
    where: { email: 'lynnliqianyi1215@gmail.com' },
    update: { role: 'ADMIN', passwordHash: '$2b$10$V4gOfYXOhnxLDkyE/73.vutuR3KtCVDBywJHMSxCaTf4RZIGhkgJy' },
    create: {
      email: 'lynnliqianyi1215@gmail.com',
      name:  'Lynn',
      role:  'ADMIN',
      passwordHash: '$2b$10$V4gOfYXOhnxLDkyE/73.vutuR3KtCVDBywJHMSxCaTf4RZIGhkgJy', // miaohome123
    },
  })

  console.log('  ✓ Admin user seeded')
  console.log('Done!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
