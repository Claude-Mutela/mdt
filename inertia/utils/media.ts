import type React from 'react'
import { DateTime } from 'luxon'

export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@phila_maison_de_temoignages'

/**
 * Validate media/document URLs: allows only http(s) URLs or root-relative paths ("/...").
 * Rejects "#", empty values, protocol-relative "//...", javascript:, data:, etc.
 */
export function sanitizeMediaUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '#' || trimmed.startsWith('//')) return null

  if (trimmed.startsWith('/')) {
    return trimmed
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

/**
 * Validate an email address before building a mailto: href (rejects query params, spaces, control chars).
 */
export function sanitizeEmail(raw: string | null | undefined): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 254) return null
  if (!/^[^\s@?&#/\\<>]+@[^\s@?&#/\\<>]+\.[^\s@?&#/\\<>]+$/.test(trimmed)) return null
  return trimmed
}

/**
 * Parse canonical ISO dates ("YYYY-MM-DD" or ISO timestamp) or legacy FR/EN
 * formatted strings ("14/10/2026", "06 Dec 2026", "06 déc. 2026") into French
 * without UTC timezone shift.
 */
export function formatFrenchDate(
  raw: string | null | undefined,
  style: 'short' | 'long' = 'short'
): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''

  // 1. Canonical ISO date (YYYY-MM-DD) or ISO datetime — unambiguous, zero UTC shift
  let dt = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? DateTime.fromFormat(trimmed, 'yyyy-MM-dd')
    : DateTime.fromISO(trimmed)

  // 2. French DD/MM/YYYY fallback (never interpreted as US MM/DD/YYYY)
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'dd/MM/yyyy')
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'd/M/yyyy')

  // 3. Legacy formatted strings (FR and EN)
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'dd LLL yyyy', { locale: 'fr' })
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'd LLL yyyy', { locale: 'fr' })
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'dd LLL yyyy', { locale: 'en' })
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'd LLL yyyy', { locale: 'en' })

  if (!dt.isValid) return trimmed

  return dt.setLocale('fr').toFormat(style === 'long' ? 'd MMMM yyyy' : 'd LLL yyyy')
}

/** Format HH:MM:SS or MM:SS duration into compact MM:SS or H:MM:SS; rejects invalid or zero values */
export function formatDuration(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  const match = trimmed.match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/)
  if (!match) return ''

  if (match[3] !== undefined) {
    const hours = Number.parseInt(match[1], 10)
    const minutes = Number.parseInt(match[2], 10)
    const seconds = Number.parseInt(match[3], 10)
    if (hours === 0 && minutes === 0 && seconds === 0) return ''
    if (hours === 0) {
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    }
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  const minutes = Number.parseInt(match[1], 10)
  const seconds = Number.parseInt(match[2], 10)
  if (minutes === 0 && seconds === 0) return ''
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

/** Gently harmonize ALL-CAPS or messy whitespace media titles */
export function formatTitle(raw: string | null | undefined): string {
  if (!raw) return 'Sans titre'
  const cleaned = raw.replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Sans titre'

  const letters = cleaned.match(/\p{L}/gu) ?? []
  const upperCount = cleaned.match(/\p{Lu}/gu)?.length ?? 0

  if (letters.length > 4 && upperCount / letters.length > 0.75) {
    const lower = cleaned.toLocaleLowerCase('fr-FR')
    return lower.replace(
      /(^|[:?!.—–-]\s*)(\p{Ll})/gu,
      (_, prefix: string, char: string) => prefix + char.toLocaleUpperCase('fr-FR')
    )
  }

  return cleaned
}

/** Uniformly format speaker names (trim, normalize casing if ALL-CAPS or all-lowercase) */
export function formatSpeaker(raw: string | null | undefined): string {
  if (!raw) return 'Phila MDT'
  const cleaned = raw.replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Phila MDT'

  const letters = cleaned.match(/\p{L}/gu) ?? []
  const upperCount = cleaned.match(/\p{Lu}/gu)?.length ?? 0
  const isUniformCase = letters.length > 2 && (upperCount === 0 || upperCount === letters.length)

  if (!isUniformCase) return cleaned

  const minorWords = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'd', 'l'])
  return cleaned
    .toLocaleLowerCase('fr-FR')
    .split(' ')
    .map((word, index) => {
      if (index > 0 && minorWords.has(word)) return word
      if (index > 0 && /^(d|l)['’]\p{Ll}/u.test(word)) {
        return word.replace(
          /^([dl]['’])(\p{Ll})/u,
          (_, prefix: string, char: string) => prefix + char.toLocaleUpperCase('fr-FR')
        )
      }
      return word.replace(
        /(^|[-'’])(\p{Ll})/gu,
        (_, sep: string, char: string) => sep + char.toLocaleUpperCase('fr-FR')
      )
    })
    .join(' ')
}

/** Fallback YouTube maxresdefault -> hqdefault -> default banner */
export function handleThumbnailError(e: React.SyntheticEvent<HTMLImageElement>) {
  const target = e.currentTarget
  if (target.src.includes('maxresdefault.jpg')) {
    target.src = target.src.replace('maxresdefault.jpg', 'hqdefault.jpg')
  } else if (!target.dataset.fallbackApplied) {
    target.dataset.fallbackApplied = '1'
    target.src = '/mdt-banner.jpg'
  }
}
