import type { HttpContext } from '@adonisjs/core/http'
import Event from '#models/event'
import Galery from '#models/galery'

type PublicEventStatus = 'ongoing' | 'upcoming' | 'past' | 'cancelled'

const mapStatus = (status: string): PublicEventStatus => {
  switch (status) {
    case 'a_venir':
      return 'upcoming'
    case 'en_cours':
      return 'ongoing'
    case 'annule':
      return 'cancelled'
    case 'termine':
    default:
      return 'past'
  }
}

const toSlug = (title: string, fallbackId?: number) => {
  const slug = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || (fallbackId ? `album-${fallbackId}` : 'album')
}

function formatHour(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return trimmed
  return `${match[1].padStart(2, '0')}h${match[2]}`
}

function formatTimeLabel(start: string | null | undefined, end: string | null | undefined): string {
  const fStart = formatHour(start)
  const fEnd = formatHour(end)
  if (fStart && fEnd) return `${fStart} – ${fEnd}`
  if (fStart) return `Dès ${fStart}`
  if (fEnd) return `Jusqu'à ${fEnd}`
  return ''
}

function formatDateLabel(event: Event): string {
  if (!event.date) return ''
  const start = event.date.setLocale('fr')
  const end = event.dateFin ? event.dateFin.setLocale('fr') : null

  if (end && end.toMillis() > start.toMillis() && end.toISODate() !== start.toISODate()) {
    if (start.year !== end.year) {
      return `Du ${start.toFormat('d LLL yyyy')} au ${end.toFormat('d LLL yyyy')}`
    }
    if (start.month !== end.month) {
      return `Du ${start.toFormat('d LLL')} au ${end.toFormat('d LLL yyyy')}`
    }
    return `Du ${start.toFormat('d')} au ${end.toFormat('d LLL yyyy')}`
  }

  return start.toFormat('d LLL yyyy')
}

function sortEventsForPublic(events: Event[]): Event[] {
  const rank = (status: PublicEventStatus) => {
    if (status === 'ongoing') return 0
    if (status === 'upcoming') return 1
    if (status === 'past') return 2
    return 3 // cancelled
  }

  return [...events].sort((a, b) => {
    const ra = rank(mapStatus(a.status))
    const rb = rank(mapStatus(b.status))
    if (ra !== rb) return ra - rb

    // En cours & À venir : le plus proche en premier (dates nulles en dernier)
    // Passés & Annulés : le plus récent en premier (dates nulles en dernier)
    if (ra <= 1) {
      const da = a.date ? a.date.toMillis() : Number.MAX_SAFE_INTEGER
      const db = b.date ? b.date.toMillis() : Number.MAX_SAFE_INTEGER
      if (da !== db) return da - db
    } else {
      const da = a.date ? a.date.toMillis() : 0
      const db = b.date ? b.date.toMillis() : 0
      if (da !== db) return db - da
    }

    return b.id - a.id
  })
}

export default class EventsController {
  public async index({ inertia }: HttpContext) {
    await Event.syncStatuses()

    const rawEvents = await Event.query()
      .preload('catEvent')
      .orderBy('date', 'desc')
      .orderBy('id', 'desc')

    const sortedEvents = sortEventsForPublic(rawEvents)

    return inertia.render('evenements', {
      events: sortedEvents.map((e) => {
        const dateLabel = formatDateLabel(e)
        const timeLabel = formatTimeLabel(e.startTime, e.endTime)
        return {
          id: e.id,
          title: e.name,
          slug: e.slug?.trim() || '',
          status: mapStatus(e.status),
          date: timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel,
          dateLabel,
          timeLabel,
          dateIso: e.date ? e.date.toISODate() : null,
          endDateIso: e.dateFin ? e.dateFin.toISODate() : null,
          location: e.place || '',
          description: e.description || '',
          tag: e.catEvent?.name || 'Événement',
          image: e.urlImg || '',
        }
      }),
    } as never)
  }

  public async show({ params, inertia, response }: HttpContext) {
    await Event.syncStatuses()

    const rawOrdered = await Event.query()
      .select('id', 'name', 'slug', 'status', 'date')
      .whereNotNull('slug')
      .where('slug', '!=', '')
      .orderBy('date', 'desc')
      .orderBy('id', 'desc')

    const orderedEvents = sortEventsForPublic(rawOrdered.filter((e) => Boolean(e.slug?.trim())))
    const currentIndex = orderedEvents.findIndex((e) => e.slug?.trim() === params.slug)

    if (currentIndex === -1) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    const currentSummary = orderedEvents[currentIndex]
    const [event, albums] = await Promise.all([
      Event.query().where('id', currentSummary.id).preload('catEvent').first(),
      Galery.query()
        .select('id', 'title', 'coverImg', 'urlImg', 'imgNber')
        .withCount('images')
        .orderBy('createdAt', 'desc'),
    ])

    if (!event) {
      response.status(404)
      return inertia.render('errors/not_found', {})
    }

    // Détection stricte d'un album photo associé (uniquement pour les événements en cours ou passés)
    const publicStatus = mapStatus(event.status)
    const STOP_TOKENS = new Set([
      'seminaire',
      'conference',
      'culte',
      'evenement',
      'jeunesse',
      'louange',
      'priere',
      'soiree',
      'special',
      'edition',
      'jour',
      'matin',
      'soir',
      'phila',
      'eglise',
    ])
    const normalizedEventSlug = toSlug(event.slug || event.name)
    const eventTokenSet = new Set(
      normalizedEventSlug
        .split('-')
        .filter((t) => t.length >= 4 && !/^\d+$/.test(t) && !STOP_TOKENS.has(t))
    )

    const matchedAlbum =
      publicStatus === 'past' || publicStatus === 'ongoing'
        ? albums.find((a) => {
            const albumSlug = toSlug(a.title, a.id)
            if (albumSlug === normalizedEventSlug) return true
            const albumTokens = albumSlug
              .split('-')
              .filter((t) => t.length >= 4 && !/^\d+$/.test(t) && !STOP_TOKENS.has(t))
            return albumTokens.some((tok) => eventTokenSet.has(tok))
          })
        : undefined

    const prevItem = currentIndex > 0 ? orderedEvents[currentIndex - 1] : null
    const nextItem =
      currentIndex < orderedEvents.length - 1 ? orderedEvents[currentIndex + 1] : null

    const dateLabel = formatDateLabel(event)
    const timeLabel = formatTimeLabel(event.startTime, event.endTime)

    return inertia.render('detail-evenement', {
      event: {
        id: event.id,
        title: event.name,
        slug: event.slug?.trim() || '',
        status: mapStatus(event.status),
        date: timeLabel ? `${dateLabel} · ${timeLabel}` : dateLabel,
        dateLabel,
        timeLabel,
        dateIso: event.date ? event.date.toISODate() : null,
        endDateIso: event.dateFin ? event.dateFin.toISODate() : null,
        location: event.place || '',
        description: event.description || '',
        content: event.content || '',
        tag: event.catEvent?.name || 'Événement',
        image: event.urlImg || '',
      },
      relatedAlbum: matchedAlbum
        ? {
            id: matchedAlbum.id,
            title: matchedAlbum.title,
            slug: toSlug(matchedAlbum.title, matchedAlbum.id),
            coverImg: matchedAlbum.coverImg || matchedAlbum.urlImg || null,
            imgNber: Number(matchedAlbum.$extras.images_count ?? matchedAlbum.imgNber ?? 0),
          }
        : null,
      prevEvent: prevItem ? { title: prevItem.name, slug: prevItem.slug?.trim() || null } : null,
      nextEvent: nextItem ? { title: nextItem.name, slug: nextItem.slug?.trim() || null } : null,
    } as never)
  }
}
