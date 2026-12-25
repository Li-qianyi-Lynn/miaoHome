import type { Metadata } from 'next'
import BookingNewContent from './BookingNewContent'

export const metadata: Metadata = {
  title: 'New Booking · 新建预约',
  description: 'Book cat boarding or sitting services with miaoHome. 在线预约猫咪寄养服务。',
}

export default function BookingNewPage() {
  return <BookingNewContent />
}
