import type { Metadata } from 'next'
import AboutContent from './AboutContent'

export const metadata: Metadata = {
  title: 'About Lynn · 关于我',
  description: 'Meet Lynn — the person behind miaoHome. A counsellor-turned-developer who loves cats. 认识喵屋背后的人。',
}

export default function AboutPage() {
  return <AboutContent />
}
