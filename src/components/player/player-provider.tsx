"use client"

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { storedUtms, track } from "@/lib/analytics"
import { catalogClient } from "@/lib/catalog-client"
import { hasPlan } from "@/lib/format"
import { mediaKey, resolveMediaUrl, signedMediaUrl } from "@/lib/storage"
import type { Project, SessionUser, Song } from "@/lib/types"

const PREVIEW_SECONDS = 30

function filenameFromDisposition(header: string | null) {
  if (!header) return null
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1])
    } catch {
      return encoded[1]
    }
  }
  const quoted = /filename="([^"]+)"/i.exec(header)
  if (quoted?.[1]) return quoted[1]
  const plain = /filename=([^;]+)/i.exec(header)
  return plain?.[1]?.trim() || null
}

async function saveDownload(href: string, fallbackName: string) {
  const response = await fetch(href)
  const contentType = response.headers.get("content-type") || ""
  const disposition = response.headers.get("content-disposition") || ""
  const fileResponse =
    disposition.toLowerCase().includes("attachment") ||
    contentType.startsWith("audio/") ||
    contentType.includes("zip") ||
    contentType.includes("octet-stream")
  if (!response.ok || !fileResponse) throw new Error("Couldn't prepare that download")
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = objectUrl
  link.download = filenameFromDisposition(disposition) || fallbackName
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
}

type PlayerContextValue = {
  user: SessionUser | null
  ready: boolean
  current: Song | null
  queue: Song[]
  playing: boolean
  progress: number
  duration: number
  volume: number
  refreshSession: () => Promise<void>
  play: (song: Song, queue?: Song[]) => void
  toggle: () => void
  next: () => void
  previous: () => void
  seek: (ratio: number) => void
  setVolume: (volume: number) => void
  openSignup: () => void
  like: (song: Song) => Promise<void>
  download: (song: Song, type?: "mp3" | "wav" | "zip") => void
  saveToProject: (song: Song) => void
  share: (song: Song) => Promise<void>
  license: (song: Song) => void
}

const PlayerContext = createContext<PlayerContextValue | null>(null)

export function usePlayer() {
  const value = useContext(PlayerContext)
  if (!value) throw new Error("usePlayer must be used inside PlayerProvider")
  return value
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const userRef = useRef<SessionUser | null>(null)
  const queueRef = useRef<Song[]>([])
  const currentRef = useRef<Song | null>(null)
  const [user, setUser] = useState<SessionUser | null>(null)
  const [ready, setReady] = useState(false)
  const [current, setCurrent] = useState<Song | null>(null)
  const [queue, setQueue] = useState<Song[]>([])
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolumeState] = useState(0.9)
  const [signupOpen, setSignupOpen] = useState(false)
  const [projectSong, setProjectSong] = useState<Song | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [licenseSong, setLicenseSong] = useState<Song | null>(null)

  const refreshSession = async () => {
    const data = await catalogClient<unknown>("control/config")
    const next =
      data && typeof data === "object" && "user" in data
        ? ((data as { user?: SessionUser }).user ?? null)
        : null
    const session = next?.id ? next : null
    userRef.current = session
    setUser(session)
    setReady(true)
  }

  useEffect(() => {
    let cancelled = false
    void catalogClient<unknown>("control/config")
      .then((data) => {
        if (cancelled) return
        const next =
          data && typeof data === "object" && "user" in data
            ? ((data as { user?: SessionUser }).user ?? null)
            : null
        const session = next?.id ? next : null
        userRef.current = session
        setUser(session)
        setReady(true)
      })
      .catch(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    queueRef.current = queue
  }, [queue])
  currentRef.current = current

  const start = (song: Song, list: Song[]) => {
    const audio = audioRef.current
    if (!audio || !mediaKey(song.mp3)) {
      toast.error("This track has no stream yet")
      return
    }
    queueRef.current = list
    currentRef.current = song
    setQueue(list)
    setCurrent(song)
    track("play", { song_id: song.id, song_name: song.name || "" })
    setProgress(0)
    void signedMediaUrl(song.mp3)
      .then((src) => {
        if (!src) throw new Error("This track has no stream yet")
        audio.src = src
        return audio.play()
      })
      .catch(() => {
        toast.error("Couldn't start playback")
      })
  }

  const step = (direction: 1 | -1) => {
    const list = queueRef.current
    const audio = audioRef.current
    const playingNow = currentRef.current
    if (!audio || !list.length || !playingNow) return
    const index = list.findIndex((song) => song.id === playingNow.id)
    const nextIndex = (index + direction + list.length) % list.length
    start(list[nextIndex], list)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return
      const target = event.target
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable='true'], [role='slider'], [role='textbox']")
      ) {
        return
      }
      if (!currentRef.current || !queueRef.current.length) return
      event.preventDefault()
      step(event.key === "ArrowRight" ? 1 : -1)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [step])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !current) return
    if (!("mediaSession" in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.name,
      artist: current.artist?.text || "Chill Sounds",
      artwork: current.image
        ? [{ src: resolveMediaUrl(current.image) || current.image }]
        : undefined,
    })
    navigator.mediaSession.setActionHandler("play", () => void audio.play())
    navigator.mediaSession.setActionHandler("pause", () => audio.pause())
    navigator.mediaSession.setActionHandler("nexttrack", () => step(1))
    navigator.mediaSession.setActionHandler("previoustrack", () => step(-1))
  }, [current, step])

  const value = useMemo<PlayerContextValue>(
    () => ({
      user,
      ready,
      current,
      queue,
      playing,
      progress,
      duration,
      volume,
      refreshSession,
      play: (song, list) => {
        const audio = audioRef.current
        if (current?.id === song.id && audio) {
          if (audio.paused) void audio.play()
          else audio.pause()
          return
        }
        start(song, (list || queueRef.current).filter((item) => item.mp3))
      },
      toggle: () => {
        const audio = audioRef.current
        if (!audio) return
        if (audio.paused) void audio.play()
        else audio.pause()
      },
      next: () => step(1),
      previous: () => step(-1),
      seek: (ratio) => {
        const audio = audioRef.current
        if (!audio || !audio.duration) return
        audio.currentTime = Math.min(audio.duration, Math.max(0, ratio * audio.duration))
      },
      setVolume: (next) => {
        const audio = audioRef.current
        if (audio) audio.volume = next
        setVolumeState(next)
      },
      openSignup: () => setSignupOpen(true),
      like: async (song) => {
        if (!userRef.current) {
          setSignupOpen(true)
          return
        }
        await catalogClient(`song/like/${song.id}`)
        toast.success("Saved to your songs")
      },
      download: (song, type = "mp3") => {
        if (!userRef.current) {
          setSignupOpen(true)
          return
        }
        if (!hasPlan(userRef.current.plan)) {
          toast("A subscription unlocks downloads")
          return
        }
        const source = type === "wav" ? song.wav : type === "zip" ? song.zip : song.mp3
        if (!source) {
          toast.error("That file isn't available")
          return
        }
        const artist = song.artist?.text || "Chill Sounds"
        const fallback = `${song.name || "track"} - ${artist}.${type}`.replace(/[\\/:*?"<>|]+/g, " ").trim()
        track("file_download", { song_id: song.id, song_name: song.name || "", file_type: type })
        void saveDownload(`/api/song/download/${encodeURIComponent(song.id)}/${type}`, fallback).catch(() => {
          toast.error("Couldn't prepare that download")
        })
      },
      saveToProject: async (song) => {
        if (!userRef.current) {
          setSignupOpen(true)
          return
        }
        const result = await catalogClient<{ hits?: Project[] }>("project/search/100/0/desc/created")
        setProjects(result.hits || [])
        setProjectSong(song)
      },
      share: async (song) => {
        const url = `${window.location.origin}/song/${song.artist?.slug || "artist"}/${song.slug || song.id}`
        if (navigator.share) {
          await navigator.share({ title: song.name, url })
          return
        }
        await navigator.clipboard.writeText(url)
        toast.success("Link copied")
      },
      license: (song) => setLicenseSong(song),
    }),
    [current, duration, playing, progress, queue, ready, user, volume]
  )

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => step(1)}
        onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
        onTimeUpdate={(event) => {
          const audio = event.currentTarget
          if (!userRef.current && audio.currentTime > PREVIEW_SECONDS) {
            audio.pause()
            audio.currentTime = PREVIEW_SECONDS
            setSignupOpen(true)
          }
          if (audio.duration) setProgress(audio.currentTime / audio.duration)
        }}
      />
      <Dialog open={signupOpen} onOpenChange={setSignupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Listen to the full track</DialogTitle>
            <DialogDescription>
              Guests hear a 30 second preview. Create a free account to play
              complete songs, save them, and build projects.
            </DialogDescription>
          </DialogHeader>
          <Button
            render={<Link href="/account/signup" onClick={() => setSignupOpen(false)} />}
            className="w-full"
          >
            Sign up
          </Button>
          <Button
            variant="outline"
            render={<Link href="/account" onClick={() => setSignupOpen(false)} />}
            className="w-full"
          >
            Log in
          </Button>
        </DialogContent>
      </Dialog>
      <ProjectDialog
        song={projectSong}
        projects={projects}
        onOpenChange={(open) => {
          if (!open) setProjectSong(null)
        }}
        onCreated={(project) => setProjects((currentProjects) => [project, ...currentProjects])}
      />
      <LicenseDialog song={licenseSong} onOpenChange={(open) => !open && setLicenseSong(null)} />
    </PlayerContext.Provider>
  )
}

function ProjectDialog({
  song,
  projects,
  onOpenChange,
  onCreated,
}: {
  song: Song | null
  projects: Project[]
  onOpenChange: (open: boolean) => void
  onCreated: (project: Project) => void
}) {
  const [name, setName] = useState("")

  return (
    <Dialog open={Boolean(song)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to a project</DialogTitle>
          <DialogDescription>{song?.name}</DialogDescription>
        </DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!name.trim()) return
            const created = await catalogClient<{ id?: string; _id?: string }>("crud/save/project", {
              name,
              slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            })
            const id = created.id || created._id
            if (!id || !song) return
            const project = { id, name, song: [] }
            onCreated(project)
            await catalogClient("project/addSong", {
              id,
              song: { id: song.id, text: song.name, image: song.image },
            })
            toast.success(`Added to ${name}`)
            setName("")
            onOpenChange(false)
          }}
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="New project"
          />
          <Button type="submit">Create</Button>
        </form>
        <div className="max-h-64 space-y-1 overflow-auto">
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">No projects yet.</p>
          ) : (
            projects.map((project) => (
              <button
                key={project.id}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={async () => {
                  if (!song) return
                  await catalogClient("project/addSong", {
                    id: project.id,
                    song: { id: song.id, text: song.name, image: song.image },
                  })
                  toast.success(`Added to ${project.name}`)
                  onOpenChange(false)
                }}
              >
                <span>{project.name}</span>
                <span className="text-muted-foreground">
                  {project.song?.length || 0}
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function LicenseDialog({
  song,
  onOpenChange,
}: {
  song: Song | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={Boolean(song)} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>License {song?.name}</DialogTitle>
          <DialogDescription>
            Tell us how you want to use the track and we will follow up.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault()
            const form = new FormData(event.currentTarget)
            const result = await catalogClient<{ ok?: boolean; emailed?: boolean }>("song/license", {
              song_id: song?.id,
              song_name: song?.name,
              first_name: form.get("first_name"),
              last_name: form.get("last_name"),
              email: form.get("email"),
              details: form.get("details"),
              use: { id: "2", text: String(form.get("use") || "Other") },
              ...storedUtms(),
            })
            if (result.emailed === false || result.ok === false) {
              toast.error("Couldn't send that request")
              return
            }
            track("generate_lead", { song_id: song?.id || "", song_name: song?.name || "" })
            toast.success("License request sent")
            onOpenChange(false)
          }}
        >
          <div className="grid grid-cols-2 gap-2">
            <Input name="first_name" placeholder="First name" required />
            <Input name="last_name" placeholder="Last name" required />
          </div>
          <Input name="email" type="email" placeholder="Email" required />
          <Input name="use" placeholder="Use, such as film or podcast" required />
          <Textarea name="details" placeholder="Project details" required />
          <Button type="submit">Send inquiry</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
