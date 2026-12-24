import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <h1 className="font-serif text-6xl text-ink mb-4">404</h1>
        <p className="text-ink-muted mb-8">找不到页面 · Page not found</p>
        <Link href="/" className="btn-primary">
          回到首页 · Go Home
        </Link>
      </div>
    </main>
  )
}
