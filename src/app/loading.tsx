export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border-2 border-rose/30 border-t-rose rounded-full animate-spin" />
        <p className="font-sans text-sm text-ink-muted">Loading...</p>
      </div>
    </div>
  )
}
