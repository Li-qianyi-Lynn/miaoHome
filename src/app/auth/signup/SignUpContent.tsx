'use client'

import { signIn } from 'next-auth/react'
import Link from 'next/link'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { signUp } from '@/lib/actions/auth'

const inputCls =
  'w-full px-4 py-3 bg-surface-2 border border-surface-3 rounded-xl font-sans text-sm text-ink ' +
  'focus:outline-none focus:border-rose/50 focus:bg-white transition-all duration-200 placeholder:text-ink-faint'

export default function SignUpPage() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)
    const result = await signUp(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    // Auto sign in after registration
    await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      callbackUrl: '/dashboard',
    })
  }

  return (
    <div className="min-h-screen pt-28 pb-24 px-6 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-10">
          <p className="label mb-3">Get started · 开始使用</p>
          <h1 className="font-serif text-4xl font-semibold text-ink mb-2">Create account</h1>
          <p className="font-sans text-sm text-ink-faint">
            注册以预约猫咪寄养 · Sign up to book cat boarding
          </p>
        </div>

        {/* Google OAuth */}
        <button
          onClick={() => signIn('google', { callbackUrl: '/dashboard' })}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 border border-surface-3 rounded-xl
                     font-sans text-sm text-ink hover:bg-surface-2 transition-colors duration-200 cursor-pointer mb-6"
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google · 使用 Google 注册
        </button>

        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 border-t border-surface-3" />
          <span className="font-sans text-xs text-ink-faint">or · 或</span>
          <div className="flex-1 border-t border-surface-3" />
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label className="label mb-2 block" htmlFor="name">Name · 名字</label>
            <input
              id="name" name="name" type="text" required
              placeholder="Your name"
              className={inputCls}
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="email">Email · 邮箱</label>
            <input
              id="email" name="email" type="email" required
              placeholder="you@example.com"
              className={inputCls}
            />
          </div>
          <div>
            <label className="label mb-2 block" htmlFor="password">Password · 密码</label>
            <input
              id="password" name="password" type="password" required minLength={8}
              placeholder="至少 8 位 · At least 8 characters"
              className={inputCls}
            />
          </div>

          {error && (
            <p className="font-sans text-xs text-rose text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary justify-center disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? '注册中…' : 'Create account · 注册'}
            {!loading && <ArrowRight size={14} />}
          </button>
        </form>

        <p className="font-sans text-sm text-ink-faint text-center mt-8">
          已有账号？ ·{' '}
          <Link href="/auth/signin" className="text-rose hover:text-rose-dark underline underline-offset-2">
            Sign in · 登录
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
