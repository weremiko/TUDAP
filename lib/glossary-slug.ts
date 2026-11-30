export function slugifyGlossaryTerm(term: string) {
  return term.trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function createGlossarySlug(term: string, id: number) {
  return `${slugifyGlossaryTerm(term) || 'terim'}-${id}`
}

export function getGlossaryIdFromSlug(slug: string) {
  const match = slug.match(/-(\d+)$/)
  if (!match) return null

  const id = Number(match[1])
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
