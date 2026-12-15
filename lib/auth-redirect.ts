const APP_ORIGIN = 'https://dilbilim.org.tr'

export function safeAuthRedirect(value: string | string[] | undefined): string {
  const candidate = Array.isArray(value) ? value[0] : value
  if (!candidate || candidate.length > 2048 || !candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) {
    return '/'
  }

  try {
    const destination = new URL(candidate, APP_ORIGIN)
    if (destination.origin !== APP_ORIGIN) return '/'
    return `${destination.pathname}${destination.search}${destination.hash}`
  } catch {
    return '/'
  }
}
