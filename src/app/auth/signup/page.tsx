import type { Metadata } from 'next'
import SignUpContent from './SignUpContent'

export const metadata: Metadata = {
  title: 'Sign Up · 注册',
}

export default function SignUpPage() {
  return <SignUpContent />
}
