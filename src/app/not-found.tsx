import Link from "next/link"

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">That page is not in the library</h1>
      <p className="mt-3 text-muted-foreground">
        The track, playlist, or artist may have been removed.
      </p>
      <Link href="/music" className="mt-6 inline-block text-primary">
        Browse music
      </Link>
    </div>
  )
}
