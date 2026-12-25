import type { Metadata } from 'next'
import ContactContent from './ContactContent'

export const metadata: Metadata = {
  title: 'Contact · 联系我们',
  description: 'Get in touch with miaoHome for cat boarding inquiries in Seattle. 联系喵屋，了解猫咪寄养服务。',
}

export default function ContactPage() {
  return <ContactContent />
}
