'use client'

import { useEffect } from 'react'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The server already reported it (instrumentation.ts onRequestError). The digest links the two.
    console.error(error.digest ?? error.message)
  }, [error])

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-slate-600">Please try again. If it keeps happening, contact support{error.digest ? ` and quote ${error.digest}` : ''}.</p>
      <button onClick={reset} className="btn mt-6">Try again</button>
    </div>
  )
}
