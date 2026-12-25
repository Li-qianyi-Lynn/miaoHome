export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 bg-surface-2 rounded animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-surface-2 rounded-xl animate-pulse" />
        ))}
      </div>
      <div className="h-64 bg-surface-2 rounded-xl animate-pulse" />
    </div>
  )
}
