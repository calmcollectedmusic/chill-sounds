function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value)
}

function push(parts: string[], key: string, value: string) {
  parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
}

function encode(value: unknown, key: string | undefined, parts: string[]) {
  if (value === undefined || value === null) return

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (Array.isArray(item) || isRecord(item)) {
        encode(item, key ? `${key}[${index}]` : String(index), parts)
        return
      }
      if (!key) return
      push(parts, `${key}[]`, String(item))
    })
    return
  }

  if (isRecord(value)) {
    for (const [child, next] of Object.entries(value)) {
      encode(next, key ? `${key}[${child}]` : child, parts)
    }
    return
  }

  if (!key) return
  push(parts, key, String(value))
}

/** Encode a JSON body the way the existing PHP API reads `$_POST`. */
export function encodePhp(value: unknown) {
  const parts: string[] = []
  encode(value, undefined, parts)
  return parts.filter(Boolean).join("&")
}
