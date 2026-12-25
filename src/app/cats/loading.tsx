export default function CatsLoading() {
  return (
    <div className="min-h-screen pt-28 pb-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-16 border-b border-surface-3 pb-14">
          <div className="h-4 w-20 bg-surface-2 rounded animate-pulse mb-5" />
          <div className="h-12 w-64 bg-surface-2 rounded animate-pulse mb-6" />
          <div className="h-5 w-96 bg-surface-2 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-surface-2 animate-pulse aspect-[3/4]" />
          ))}
        </div>
      </div>
    </div>
  )
}
