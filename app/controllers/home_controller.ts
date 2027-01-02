import type { HttpContext } from '@adonisjs/core/http'
import HeroAsset from '#models/hero_asset'
import Media from '#models/media'
import Ministry from '#models/ministry'
import Agenda from '#models/agenda'
import Event from '#models/event'
import Galery from '#models/galery'
import { DateTime } from 'luxon'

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

function formatWeekLabel(start: DateTime, end: DateTime): string {
  const s = start.setLocale('fr')
  const e = end.setLocale('fr')
  if (s.year !== e.year) {
    return `Semaine du ${s.toFormat('d MMMM yyyy')} au ${e.toFormat('d MMMM yyyy')}`
  }
  if (s.month !== e.month) {
    return `Semaine du ${s.toFormat('d MMMM')} au ${e.toFormat('d MMMM yyyy')}`
  }
  return `Semaine du ${s.toFormat('d')} au ${e.toFormat('d MMMM yyyy')}`
}

function formatHour(raw: string | null | undefined): string {
  if (!raw) return ''
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return raw.trim()
  return `${match[1].padStart(2, '0')}h${match[2]}`
}

function formatEventDateLabel(event: Event): string {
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

export default class HomeController {
  public async index({ inertia }: HttpContext) {
    await Event.syncStatuses()

    const nowKinshasa = DateTime.now().setZone('Africa/Kinshasa')
    const startOfWeek = nowKinshasa.startOf('week')
    const endOfWeek = nowKinshasa.endOf('week')
    const todayIso = nowKinshasa.toISODate()!

    const [activeHero, allMinistries, lastPreach, weekAgendas, upcomingEvents, latestAlbums] =
      await Promise.all([
        HeroAsset.query().where('status', 'active').orderBy('id', 'desc').first(),
        Ministry.query().orderBy('name', 'asc').orderBy('id', 'asc').limit(6),
        Media.query()
          .whereHas('catMedia', (query) => {
            query.where('name', 'CULTE DOMINICAL')
          })
          .orderBy('date', 'desc')
          .orderBy('createdAt', 'desc')
          .orderBy('id', 'desc')
          .first(),
        Agenda.query()
          .whereNotNull('day')
          .andWhere('day', '>=', startOfWeek.toSQLDate() as string)
          .andWhere('day', '<=', endOfWeek.toSQLDate() as string)
          .preload('catActivity')
          .orderBy('day', 'asc')
          .orderBy('hourStart', 'asc')
          .orderBy('id', 'asc'),
        Event.query()
          .whereIn('status', ['en_cours', 'a_venir'])
          .preload('catEvent')
          .orderBy('date', 'asc')
          .orderBy('id', 'asc')
          .limit(3),
        Galery.query()
          .select('id', 'title', 'coverImg', 'urlImg', 'imgNber', 'createdAt')
          .withCount('images')
          .orderBy('createdAt', 'desc')
          .orderBy('id', 'desc')
          .limit(3),
      ])

    return inertia.render('home', {
      activeHero: activeHero
        ? {
            id: activeHero.id,
            name: activeHero.name,
            filePath: activeHero.filePath,
            type: activeHero.type,
            status: activeHero.status,
          }
        : null,
      lastPreach: lastPreach
        ? {
            id: lastPreach.id,
            title: lastPreach.title,
            format: lastPreach.format,
            orateur: lastPreach.orateur,
            duree: lastPreach.duration,
            url: lastPreach.urlFile,
            file: lastPreach.file,
            date: lastPreach.date ? lastPreach.date.toISODate() : null,
          }
        : null,
      allMinistries: allMinistries.map((min) => ({
        id: min.id,
        name: min.name,
        slug: min.slug?.trim() || null,
        description: min.description,
        urlImg: min.coverImg || min.urlImg,
        badgeColor: min.badgeColor,
        tag: min.tag,
      })),
      weekAgendas: weekAgendas.map((a) => ({
        id: a.id,
        day: a.day ? (a.day.toISODate() ?? '') : '',
        title: a.title,
        hourStart: a.hourStart,
        hourEnd: a.hourEnd,
        place: a.place,
        category: a.catActivity ? { id: a.catActivity.id, name: a.catActivity.name } : null,
      })),
      upcomingEvents: upcomingEvents.map((e) => {
        const fStart = formatHour(e.startTime)
        const fEnd = formatHour(e.endTime)
        const timeLabel = fStart && fEnd ? `${fStart} – ${fEnd}` : fStart ? `Dès ${fStart}` : ''
        return {
          id: e.id,
          title: e.name,
          slug: e.slug?.trim() || null,
          status: e.status === 'en_cours' ? 'ongoing' : 'upcoming',
          dateLabel: formatEventDateLabel(e),
          timeLabel,
          dateIso: e.date ? e.date.toISODate() : null,
          location: e.place || '',
          description: e.description || '',
          tag: e.catEvent?.name || 'Événement',
          image: e.urlImg || '',
        }
      }),
      latestAlbums: latestAlbums.map((a) => ({
        id: a.id,
        title: a.title,
        slug: toSlug(a.title, a.id),
        coverImg: a.coverImg || a.urlImg || null,
        imgNber: Number(a.$extras.images_count ?? a.imgNber ?? 0),
        createdAt: a.createdAt ? a.createdAt.toISODate() : null,
      })),
      currentWeekLabel: formatWeekLabel(startOfWeek, endOfWeek),
      todayIso,
      recaptchaSiteKey: process.env.RECAPTCHA_SITE_KEY ?? '',
    } as never)
  }
}
