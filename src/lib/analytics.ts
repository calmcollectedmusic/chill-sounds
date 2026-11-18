export const GA_ID = "G-6J4PFX795K"
export const GTM_ID = "GTM-5T6F7FWF"

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const
const STORAGE_KEY = "chill-sounds-utm"

type UtmKey = (typeof UTM_KEYS)[number]
export type UtmFields = Partial<Record<UtmKey, string>>

type Gtag = (...args: unknown[]) => void

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: Gtag
  }
}

function ensureGtag() {
  window.dataLayer = window.dataLayer || []
  if (typeof window.gtag === "function") return
  window.gtag = function gtag() {
    window.dataLayer?.push(arguments)
  }
}

export function captureUtms(search: string) {
  const params = new URLSearchParams(search)
  const next: UtmFields = {}
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim()
    if (value) next[key] = value
  }
  if (!Object.keys(next).length) return
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
}

export function storedUtms(): UtmFields {
  if (typeof window === "undefined") return {}
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}") as UtmFields
    const fields: UtmFields = {}
    for (const key of UTM_KEYS) {
      const value = parsed[key]
      if (typeof value === "string" && value) fields[key] = value
    }
    return fields
  } catch {
    return {}
  }
}

export function track(name: string, params: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined") return
  ensureGtag()
  const payload: Record<string, string | number> = {}
  for (const [key, value] of Object.entries({ ...storedUtms(), ...params })) {
    if (value !== undefined && value !== "") payload[key] = value
  }
  window.dataLayer?.push({ event: name, ...payload })
  window.gtag?.("event", name, payload)
}

export function trackPageView(path: string, search: string, skipPageView = false) {
  captureUtms(search)
  const query = search ? (search.startsWith("?") ? search : `?${search}`) : ""
  const utm = storedUtms()
  if (!skipPageView) track("page_view", {
    page_path: path,
    page_location: `${window.location.origin}${path}${query}`,
    page_title: document.title,
    campaign_source: utm.utm_source,
    campaign_medium: utm.utm_medium,
    campaign_name: utm.utm_campaign,
    campaign_term: utm.utm_term,
    campaign_content: utm.utm_content,
  })
  const term = new URLSearchParams(search).get("q")?.trim()
  if (path === "/music" && term) track("search", { search_term: term })
}
