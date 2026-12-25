import type { Metadata } from 'next'
import ServicesContent from './ServicesContent'

export const metadata: Metadata = {
  title: 'Services & Pricing · 服务与价格',
  description: 'Cat boarding, home sitting, and drop-in visit services in Seattle. View pricing and book online. 猫咪寄养、上门陪住、上门喂养服务与价格。',
}

export default function ServicesPage() {
  return <ServicesContent />
}
