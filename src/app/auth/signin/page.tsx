import type { Metadata } from 'next'
import SignInContent from './SignInContent'

export const metadata: Metadata = {
  title: 'Sign In · 登录',
}

export default function SignInPage() {
  return <SignInContent />
}
