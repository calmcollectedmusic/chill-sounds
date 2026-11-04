export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 px-4 py-8 text-sm text-muted-foreground">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <p>Chill Sounds</p>
        <p>Music for focus, film, and quiet rooms.</p>
        <div className="flex gap-4">
          <a href="/downloads">Downloads</a>
          <a href="https://chillsounds.com/terms">Terms</a>
          <a href="https://chillsounds.com/privacy">Privacy</a>
        </div>
      </div>
    </footer>
  )
}
