'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { computeAge } from '@/lib/utils/catAge'

interface CatData {
  id: number | string
  slug?: string
  name: string
  nameEn: string
  age?: string | null
  ageZh?: string | null
  birthday?: string | null
  gender: string
  genderZh: string
  breed: string
  breedZh: string
  photo?: string | null
  accent: string
  tags: string[]
}

export default function CatCard({ cat, index = 0 }: { cat: CatData; index?: number }) {
  const { ageZh: computedAgeZh } = computeAge(cat.birthday)
  const displayAgeZh = computedAgeZh ?? cat.ageZh
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px' }}
      transition={{ duration: 0.5, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link href={`/cats/${cat.slug ?? cat.nameEn.toLowerCase().replace(/\s+/g, '-')}`} className="group block cursor-pointer">
        <div className="relative aspect-square sm:aspect-[3/4] bg-surface-2 rounded-xl sm:rounded-2xl overflow-hidden mb-2.5 sm:mb-4">
          {cat.photo ? (
            <Image
              src={cat.photo}
              alt={`${cat.name} — ${cat.nameEn}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              priority={index < 4}
            />
          ) : (
            <div
              role="img"
              aria-label={`${cat.name} — 照片即将上传`}
              className="w-full h-full flex flex-col items-center justify-center gap-3 transition-transform duration-500 group-hover:scale-105"
              style={{ background: `linear-gradient(145deg, ${cat.accent}22, ${cat.accent}44)` }}
            >
              <span aria-hidden="true" className="font-serif text-5xl font-semibold" style={{ color: cat.accent }}>
                {cat.name.charAt(0)}
              </span>
              <span aria-hidden="true" className="font-sans text-xs text-ink-faint tracking-widest uppercase">Photo coming</span>
            </div>
          )}

          <div aria-hidden="true" className="absolute inset-0 bg-ink/0 group-hover:bg-ink/10 transition-colors duration-300 rounded-xl sm:rounded-2xl" />
          <div aria-hidden="true" className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/0 group-hover:bg-white flex items-center justify-center transition-all duration-300 opacity-0 group-hover:opacity-100">
            <ArrowUpRight size={14} className="text-ink" />
          </div>

          <span className="absolute bottom-3 left-3 px-2.5 py-1 bg-white/90 backdrop-blur-sm font-sans text-xs font-medium text-ink rounded-full">
            {cat.genderZh} · {cat.gender}
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-2 mb-0.5">
            <h3 className="font-serif text-xl font-semibold text-ink group-hover:text-rose transition-colors duration-200">
              {cat.name}
            </h3>
            <span className="font-sans text-sm text-ink-faint">{cat.nameEn}</span>
          </div>
          <p className="font-sans text-sm text-ink-muted mb-2">
            {cat.breedZh} · {cat.breed} · {displayAgeZh}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {cat.tags.map(tag => (
              <span key={tag} className="font-sans text-xs text-ink-muted bg-surface-2 px-2 py-0.5 rounded-md">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
