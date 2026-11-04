/** PHP reads /table/amount/page/direction/field. Dotted fields are hyphenated. */
export function searchPath(
  index: string,
  options?: { max?: number; page?: number; direction?: string; field?: string }
) {
  const max = options?.max ?? 24
  const page = options?.page ?? 0
  const direction = options?.direction ?? "asc"
  const field = (options?.field ?? "id").replaceAll(".", "-")
  return `crud/search/${index}/${max}/${page}/${direction}/${field}`
}
