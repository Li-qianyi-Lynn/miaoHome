'use client'

import { useSession } from 'next-auth/react'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'

const inputCls =
  'w-full px-4 py-3 bg-surface-2 border border-surface-3 rounded-xl font-sans text-sm text-ink ' +
  'focus:outline-none focus:border-rose/50 focus:bg-white transition-all duration-200 placeholder:text-ink-faint'

export default function ProfilePage() {
  const { data: session, update } = useSession()
  const [saved, setSaved] = useState(false)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: formData.get('name'),
        phone: formData.get('phone'),
        wechatId: formData.get('wechatId'),
      }),
    })

    if (res.ok) {
      setSaved(true)
      await update()
      setTimeout(() => setSaved(false), 2000)
    }
  }

  if (!session?.user) return null

  return (
    <div className="max-w-lg">
      <h2 className="font-serif text-xl font-semibold text-ink mb-6">个人资料 · Profile</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label className="label mb-2 block">名字 · Name</label>
          <input name="name" defaultValue={session.user.name ?? ''} className={inputCls} />
        </div>
        <div>
          <label className="label mb-2 block">邮箱 · Email</label>
          <input disabled value={session.user.email ?? ''} className={inputCls + ' opacity-50 cursor-not-allowed'} />
          <p className="font-sans text-xs text-ink-faint mt-1">邮箱不可修改</p>
        </div>
        <div>
          <label className="label mb-2 block">手机 · Phone</label>
          <input name="phone" className={inputCls} placeholder="+1 (206) ..." />
        </div>
        <div>
          <label className="label mb-2 block">微信 · WeChat</label>
          <input name="wechatId" className={inputCls} placeholder="WeChat ID" />
        </div>

        <button type="submit" className="btn-primary text-sm self-start">
          {saved ? (
            <>
              <Check size={14} /> 已保存
            </>
          ) : (
            '保存 · Save'
          )}
        </button>
      </form>
    </div>
  )
}
