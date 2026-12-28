import { useState, useMemo, useEffect } from 'react'
import { Head, router } from '@inertiajs/react'
import {
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ArrowUpRight,
  Radio,
} from 'lucide-react'
import { DateTime } from 'luxon'

interface AgendaItem {
  id: number
  day: string // "YYYY-MM-DD"
  title: string
  hourStart: string | null
  hourEnd: string | null
  place: string | null
  catActivity: { id: number; name: string } | null
}

interface Props {
  agendas: AgendaItem[]
  currentWeek: string // "YYYY-Www"
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"
const LIVE_URL = 'https://www.youtube.com/@phila_maison_de_temoignages/live'

/** Formatage d'une heure "17:30:00" ou "17:30" en "17h30" */
function formatHour(timeStr: string | null | undefined): string {
  if (!timeStr) return ''
  const [h, m] = timeStr.split(':')
  if (h !== undefined && m !== undefined) {
    return `${h.padStart(2, '0')}h${m}`
  }
  return timeStr
}

/** Formatage d'une plage horaire (ex: "17h30 – 19h30") */
function formatTimeRange(start: string | null | undefined, end: string | null | undefined): string {
  const fStart = formatHour(start)
  const fEnd = formatHour(end)
  if (fStart && fEnd) return `${fStart} – ${fEnd}`
  if (fStart) return `Dès ${fStart}`
  if (fEnd) return `Jusqu'à ${fEnd}`
  return ''
}

/** Formatage en français du jour (compact pour en-tête de carte + complet en info-bulle) */
function formatDay(dateStr: string): { shortDate: string; fullDate: string; isToday: boolean } {
  if (!dateStr) return { shortDate: '', fullDate: '', isToday: false }
  const dt = DateTime.fromISO(dateStr).setLocale('fr')
  const isToday = dt.hasSame(DateTime.now(), 'day')
  const rawShort = dt.toFormat('ccc d LLL')
  const shortDate = rawShort.charAt(0).toUpperCase() + rawShort.slice(1)
  const rawFull = dt.toFormat('EEEE d MMMM yyyy')
  const fullDate = rawFull.charAt(0).toUpperCase() + rawFull.slice(1)
  return { shortDate, fullDate, isToday }
}

/** Formatage sobre de la plage hebdomadaire (gère les chevauchements de mois et d'année) */
function formatWeekRange(start: DateTime, end: DateTime): string {
  if (start.year !== end.year) {
    return `Du ${start.toFormat('d LLLL yyyy')} au ${end.toFormat('d LLLL yyyy')}`
  }
  if (start.month !== end.month) {
    return `Du ${start.toFormat('d LLLL')} au ${end.toFormat('d LLLL yyyy')}`
  }
  return `Du ${start.toFormat('d')} au ${end.toFormat('d LLLL yyyy')}`
}

/** Palette sobre alignée sur la charte Phila MDT (cuivré / neutres chauds) */
const CATEGORY_STYLES: Record<string, string> = {
  culte: 'bg-[#FDF3EC] text-[#9A3412] border-[#EED2BE]',
  celebration: 'bg-[#FDF3EC] text-[#9A3412] border-[#EED2BE]',
  enseignement: 'bg-[#F4F1EC] text-[#3F3A34] border-[#DFD8CE]',
  etude: 'bg-[#F4F1EC] text-[#3F3A34] border-[#DFD8CE]',
  formation: 'bg-[#F4F1EC] text-[#3F3A34] border-[#DFD8CE]',
  priere: 'bg-[#F6EFE8] text-[#6B3F1F] border-[#E3D3C3]',
  intercession: 'bg-[#F6EFE8] text-[#6B3F1F] border-[#E3D3C3]',
  jeune: 'bg-[#F6EFE8] text-[#6B3F1F] border-[#E3D3C3]',
  jeunesse: 'bg-[#F0F3EE] text-[#3E4F3A] border-[#D3DBCF]',
  communion: 'bg-[#F7F2E8] text-[#6E4F1D] border-[#E5D7BC]',
  evangelisation: 'bg-[#F7F2E8] text-[#6E4F1D] border-[#E5D7BC]',
}

function getCategoryStyle(name?: string | null): string {
  if (!name) return 'bg-[#F4F1EC] text-[#57534E] border-[#DFD8CE]'
  const normalized = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  for (const [key, cls] of Object.entries(CATEGORY_STYLES)) {
    if (normalized.includes(key)) return cls
  }
  return 'bg-[#FDF3EC] text-[#9A3412] border-[#EED2BE]'
}

export default function Agenda({ agendas = [], currentWeek }: Props) {
  // Parse the currentWeek from the server or default to now
  const initialDate = useMemo(() => {
    if (currentWeek) {
      return DateTime.fromISO(currentWeek).setLocale('fr').startOf('week')
    }
    return DateTime.now().setLocale('fr').startOf('week')
  }, [currentWeek])

  const [weekStart, setWeekStart] = useState<DateTime>(initialDate)

  useEffect(() => {
    setWeekStart(initialDate)
  }, [initialDate])

  const weekEnd = weekStart.endOf('week')
  const weekRange = formatWeekRange(weekStart, weekEnd)
  const isCurrentWeek = weekStart.hasSame(DateTime.now().setLocale('fr'), 'week')

  // Navigate weeks by reloading via Inertia with query param
  const navigate = (dir: 1 | -1) => {
    const next = weekStart.plus({ weeks: dir })
    setWeekStart(next)
    router.get(
      '/agenda',
      { week: next.toFormat("kkkk-'W'WW") },
      { preserveScroll: false, replace: true }
    )
  }

  const resetToToday = () => {
    const today = DateTime.now().setLocale('fr').startOf('week')
    setWeekStart(today)
    router.get('/agenda', {}, { preserveScroll: false, replace: true })
  }

  // Tri chronologique des rendez-vous par jour puis heure de début
  const sortedAgendas = useMemo(() => {
    return [...agendas].sort((a, b) => {
      const cmpDay = a.day.localeCompare(b.day)
      if (cmpDay !== 0) return cmpDay
      return (a.hourStart || '').localeCompare(b.hourStart || '')
    })
  }, [agendas])

  const hasAnyEvent = agendas.length > 0

  return (
    <>
      <Head title="Agenda des Cultes - Phila Maison de Témoignages">
        <meta
          name="description"
          content="Consultez l'agenda et le programme de nos cultes, réunions de prière hebdomadaires et célébrations spéciales à la Phila Maison de Témoignages."
        />
      </Head>

      <main className="min-h-screen bg-background-off">
        {/* Hero Section */}
        <div className="relative h-[40vh] flex items-center justify-center text-center overflow-hidden">
          <div className="absolute inset-0 z-0">
            <img src="/mdt-banner.jpg" alt="Agenda Banner" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#7a3218]/35 to-[#5b2010]/75" />
          </div>

          <div className="relative z-10 space-y-6 max-w-4xl px-4">
            <span className="inline-block bg-white/10 backdrop-blur-md text-white border border-white/20 text-[10px] uppercase tracking-widest px-4 py-2 rounded-full font-bold">
              Programme Hebdomadaire
            </span>
            <h1 className="text-3xl sm:text-4xl md:text-6xl font-black font-serif text-white leading-tight">
              L'Agenda de Notre Église
            </h1>
            <p className="text-white/80 text-sm sm:text-base md:text-xl max-w-2xl mx-auto">
              Planifiez votre semaine spirituelle et ne manquez aucun rendez-vous avec la présence
              de Dieu.
            </p>
          </div>
        </div>

        {/* Weekly Calendar Section */}
        <section className="bg-[#F6F4F0] border-t border-[#E8E2D9] py-12 md:py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-2xl border border-[#E6E0D6] p-6 sm:p-8 lg:p-10">
              {/* Week navigation header */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#ECE7DF]">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Semaine {String(weekStart.weekNumber).padStart(2, '0')} · {weekStart.year}
                  </p>
                  <h2 className="text-2xl sm:text-[1.75rem] font-bold text-[#1C1917] leading-tight tracking-[-0.02em] tabular-nums">
                    {weekRange}
                  </h2>
                  <p className="text-sm text-[#78716C] tabular-nums">
                    {sortedAgendas.length === 0
                      ? 'Aucun rendez-vous programmé'
                      : `${sortedAgendas.length} rendez-vous programmé${sortedAgendas.length > 1 ? 's' : ''}`}
                  </p>
                </div>

                <div
                  className="inline-flex items-center self-start md:self-auto rounded-xl border border-[#DFD8CE] bg-[#FAF8F5] overflow-hidden shrink-0"
                  role="group"
                  aria-label="Navigation par semaine"
                >
                  <button
                    id="agenda-prev-week"
                    type="button"
                    onClick={() => navigate(-1)}
                    className="h-10 w-10 flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors border-r border-[#DFD8CE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C35100]"
                    aria-label="Semaine précédente"
                  >
                    <ChevronLeft size={18} strokeWidth={1.75} />
                  </button>
                  <button
                    id="agenda-today"
                    type="button"
                    onClick={resetToToday}
                    className={`h-10 px-4 text-sm font-semibold transition-colors whitespace-nowrap hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C35100] ${
                      isCurrentWeek ? 'text-[#C35100]' : 'text-[#1C1917]'
                    }`}
                  >
                    Aujourd'hui
                  </button>
                  <button
                    id="agenda-next-week"
                    type="button"
                    onClick={() => navigate(1)}
                    className="h-10 w-10 flex items-center justify-center text-[#57534E] hover:text-[#1C1917] hover:bg-white transition-colors border-l border-[#DFD8CE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C35100]"
                    aria-label="Semaine suivante"
                  >
                    <ChevronRight size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Cards grid or empty state */}
              <div className="pt-8">
                {!hasAnyEvent ? (
                  <div className="rounded-xl border border-dashed border-[#DDD6CB] bg-[#FAF8F5] py-16 px-6 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                      <CalendarDays size={22} strokeWidth={1.6} />
                    </div>
                    <h3 className="text-lg font-bold text-[#1C1917] tracking-[-0.01em]">
                      Aucun programme cette semaine
                    </h3>
                    <p className="mt-2 mx-auto max-w-md text-sm text-[#78716C] leading-relaxed">
                      Aucune activité n'est encore enregistrée pour la période du{' '}
                      <span className="font-medium text-[#57534E] tabular-nums">
                        {weekStart.toFormat('d LLLL')}
                      </span>{' '}
                      au{' '}
                      <span className="font-medium text-[#57534E] tabular-nums">
                        {weekEnd.toFormat('d LLLL yyyy')}
                      </span>
                      . Parcourez une autre semaine ou revenez au programme actuel.
                    </p>
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                      {!isCurrentWeek && (
                        <button
                          type="button"
                          onClick={resetToToday}
                          className="h-9 px-4 rounded-lg bg-[#C35100] text-white text-sm font-semibold hover:bg-[#9A3412] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/50"
                        >
                          Revenir à cette semaine
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="h-9 px-4 rounded-lg border border-[#DFD8CE] bg-white text-[#1C1917] text-sm font-semibold hover:border-[#C35100]/50 hover:text-[#9A3412] transition-colors"
                      >
                        Semaine précédente
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(1)}
                        className="h-9 px-4 rounded-lg border border-[#DFD8CE] bg-white text-[#1C1917] text-sm font-semibold hover:border-[#C35100]/50 hover:text-[#9A3412] transition-colors"
                      >
                        Semaine suivante
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                    {sortedAgendas.map((item) => {
                      const catName = item.catActivity?.name?.trim() || 'Activité'
                      const catBadgeClass = getCategoryStyle(catName)
                      const dateInfo = formatDay(item.day)
                      const timeRange = formatTimeRange(item.hourStart, item.hourEnd)
                      const place = item.place?.trim() || DEFAULT_PLACE
                      const isLive = item.place ? /live|direct/i.test(item.place) : false

                      return (
                        <article
                          key={item.id}
                          className={`flex flex-col h-full rounded-xl bg-white border p-5 sm:p-6 transition-colors duration-200 ${
                            dateInfo.isToday
                              ? 'border-[#C35100]/50 border-t-2 border-t-[#C35100]'
                              : 'border-[#E6E0D6] hover:border-[#C35100]/45'
                          }`}
                        >
                          {/* Header: Date + Category badge on a single line */}
                          <div className="flex items-center justify-between gap-3">
                            <time
                              dateTime={item.day}
                              title={dateInfo.fullDate}
                              className={`text-[13px] font-semibold whitespace-nowrap truncate tabular-nums ${
                                dateInfo.isToday ? 'text-[#C35100]' : 'text-[#57534E]'
                              }`}
                            >
                              {dateInfo.shortDate}
                            </time>

                            <span
                              className={`inline-flex items-center shrink-0 whitespace-nowrap rounded-md border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${catBadgeClass}`}
                            >
                              {catName}
                            </span>
                          </div>

                          {/* Title: max 2 lines */}
                          <h3
                            className="mt-4 mb-6 text-[1.0625rem] sm:text-[1.125rem] font-bold text-[#1C1917] leading-snug tracking-[-0.01em] line-clamp-2"
                            title={item.title}
                          >
                            {item.title}
                          </h3>

                          {/* Bottom block separated by hairline rule */}
                          <div className="mt-auto pt-4 border-t border-[#ECE7DF] space-y-2.5">
                            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1C1917] tabular-nums">
                              <Clock
                                size={14}
                                strokeWidth={1.75}
                                className="text-[#C35100] shrink-0"
                              />
                              <span>{timeRange || 'Horaire à confirmer'}</span>
                            </div>

                            <div className="flex items-start gap-2 text-[13px] text-[#57534E] leading-snug">
                              <MapPin
                                size={14}
                                strokeWidth={1.75}
                                className="text-[#8C8278] shrink-0 mt-0.5"
                              />
                              <span className="line-clamp-2" title={place}>
                                {place}
                              </span>
                            </div>

                            {isLive && (
                              <div className="pt-1">
                                <a
                                  href={LIVE_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#C35100] hover:text-[#9A3412] transition-colors whitespace-nowrap"
                                >
                                  <Radio size={14} strokeWidth={2} className="shrink-0" />
                                  <span>Suivre le direct</span>
                                  <ArrowUpRight size={13} strokeWidth={2} className="shrink-0" />
                                </a>
                              </div>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
