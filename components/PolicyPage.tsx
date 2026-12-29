export default function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-4 px-4 py-12 leading-relaxed">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="rounded bg-amber-50 p-3 text-sm text-amber-800">
        Draft text. Replace it with your own wording and have a lawyer review it before launch.
      </p>
      {children}
    </article>
  )
}
