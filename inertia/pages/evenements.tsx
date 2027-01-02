import { useState, useMemo, useEffect, useRef } from 'react'
import { Head, Link } from '@inertiajs/react'
import { CalendarDays, Clock, MapPin, Search, X, ChevronDown } from 'lucide-react'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import { formatTitle, handleThumbnailError, sanitizeMediaUrl } from '~/utils/media'
import PublicPagination from '~/components/PublicPagination'

type EventStatus = 'ongoing' | 'upcoming' | 'past' | 'cancelled'
type PeriodFilter = 'all' | 'upcoming' | 'past'

interface PublicEvent {
  id?: number
  title: string
  slug: string
  status: EventStatus
  date: string
  dateLabel?: string
  timeLabel?: string
  dateIso?: string | null
  endDateIso?: string | null
  location: string
  description: string
  tag: string
  image: string
}

interface Props {
  events?: PublicEvent[]
}

const ITEMS_PER_PAGE = 9
const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const STATUS_BADGE: Record<EventStatus, { label: string; className: string }> = {
  ongoing: {
    label: 'En cours',
    className: 'border-[#C35100] bg-[#C35100] text-white',
  },
  upcoming: {
    label: 'À venir',
    className: 'border-[#EED2BE] bg-[#FDF3EC] text-[#9A3412]',
  },
  past: {
    label: 'Passé',
    className: 'border-[#DFD8CE] bg-[#F4F1EC] text-[#57534E]',
  },
  cancelled: {
    label: 'Annulé',
    className: 'border-[#DFD8CE] bg-[#F4F1EC] text-[#57534E]',
  },
}

function readInitialQueryParams(): {
  q: string
  period: PeriodFilter
  cat: string
  page: number
} {
  if (typeof window === 'undefined') {
    return { q: '', period: 'all', cat: 'all', page: 1 }
  }
  const params = new URLSearchParams(window.location.search)
  const q = params.get('q') ?? ''
  const rawPeriod = params.get('period')
  const period: PeriodFilter = rawPeriod === 'upcoming' || rawPeriod === 'past' ? rawPeriod : 'all'
  const cat = params.get('cat') || 'all'
  const parsedPage = Number.parseInt(params.get('page') || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  return { q, period, cat, page }
}

export default function Evenements({ events = [] }: Props) {
  const initial = useMemo(() => readInitialQueryParams(), [])
  const [searchTerm, setSearchTerm] = useState(initial.q)
  const [activePeriod, setActivePeriod] = useState<PeriodFilter>(initial.period)
  const [selectedCategory, setSelectedCategory] = useState<string>(initial.cat)
  const [currentPage, setCurrentPage] = useState<number>(initial.page)
  const catalogTopRef = useRef<HTMLElement>(null)

  const periodCounts = useMemo(() => {
    let upcoming = 0
    let past = 0
    for (const e of events) {
      if (e.status === 'ongoing' || e.status === 'upcoming') upcoming += 1
      else past += 1
    }
    return { all: events.length, upcoming, past }
  }, [events])

  const availableCategories = useMemo(() => {
    const set = new Set<string>()
    for (const e of events) {
      const cat = e.tag?.trim()
      if (cat) set.add(cat)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'))
  }, [events])

  // Reset stale URL filters if not present in current dataset
  useEffect(() => {
    if (activePeriod === 'upcoming' && periodCounts.upcoming === 0) {
      setActivePeriod('all')
    } else if (activePeriod === 'past' && periodCounts.past === 0) {
      setActivePeriod('all')
    }
  }, [activePeriod, periodCounts])

  useEffect(() => {
    if (selectedCategory !== 'all' && !availableCategories.includes(selectedCategory)) {
      setSelectedCategory('all')
    }
  }, [selectedCategory, availableCategories])

  const filteredEvents = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('fr-FR')

    return events.filter((event) => {
      if (
        activePeriod === 'upcoming' &&
        event.status !== 'ongoing' &&
        event.status !== 'upcoming'
      ) {
        return false
      }
      if (activePeriod === 'past' && event.status !== 'past' && event.status !== 'cancelled') {
        return false
      }
      if (selectedCategory !== 'all' && (event.tag?.trim() || '') !== selectedCategory) {
        return false
      }
      if (!q) return true

      const haystack = [event.title, event.location, event.tag, event.description]
        .join(' ')
        .toLocaleLowerCase('fr-FR')
      return haystack.includes(q)
    })
  }, [events, searchTerm, activePeriod, selectedCategory])

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedEvents = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredEvents.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredEvents, safePage])

  // Sync filters & pagination to URL without triggering server reload
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('q', searchTerm.trim())
    if (activePeriod !== 'all') params.set('period', activePeriod)
    if (selectedCategory !== 'all') params.set('cat', selectedCategory)
    if (safePage > 1) params.set('page', String(safePage))
    const qs = params.toString()
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${qs ? `?${qs}` : ''}`
    )
  }, [searchTerm, activePeriod, selectedCategory, safePage])

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(clamped)
    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    catalogTopRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const resetFilters = () => {
    setSearchTerm('')
    setActivePeriod('all')
    setSelectedCategory('all')
    setCurrentPage(1)
  }

  const hasActiveFilters =
    searchTerm.trim().length > 0 || activePeriod !== 'all' || selectedCategory !== 'all'

  return (
    <>
      <Head title="Événements — Phila MDT">
        <meta
          name="description"
          content="Conférences, séminaires, veillées et rassemblements de Phila Maison de Témoignages."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Header & Filters (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Événements
                  </span>
                </div>

                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.875rem, 1.35rem + 2vw, 2.875rem)' }}
                >
                  Événements &amp; rassemblements
                </h1>

                <p className="text-[1rem] text-[#44403C] leading-[1.55]">
                  Conférences, séminaires et temps forts de l'église, à venir et passés.
                </p>
              </div>

              {/* Search input */}
              <div className="w-full lg:w-80 shrink-0">
                <label htmlFor="events-search" className="sr-only">
                  Rechercher un événement
                </label>
                <div className="relative flex items-center">
                  <Search
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="absolute left-3.5 text-[#57534E] pointer-events-none"
                  />
                  <input
                    id="events-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Nom ou lieu…"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-lg border border-[#D6CEC2] bg-[#FAF8F5] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:bg-white focus:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/30 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('')
                        setCurrentPage(1)
                      }}
                      aria-label="Effacer la recherche"
                      className="absolute right-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECE7DF] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <X size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Period tabs + Category selector + Live count */}
            <div className="pt-5 border-t border-[#ECE7DF] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div
                role="group"
                aria-label="Filtrer par période"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0 md:flex-wrap"
              >
                {(
                  [
                    { id: 'all' as const, label: 'Tous', count: periodCounts.all },
                    { id: 'upcoming' as const, label: 'À venir', count: periodCounts.upcoming },
                    { id: 'past' as const, label: 'Passés', count: periodCounts.past },
                  ] as const
                )
                  .filter((tab) => tab.id === 'all' || tab.count > 0)
                  .map((tab) => {
                    const isActive = activePeriod === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActivePeriod(tab.id)
                          setCurrentPage(1)
                        }}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                          isActive
                            ? 'border-[#C35100] bg-[#C35100] text-white'
                            : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`text-[13px] tabular-nums ${
                            isActive ? 'text-white' : 'text-[#57534E]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    )
                  })}
              </div>

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                {availableCategories.length > 1 && (
                  <div className="relative flex items-center">
                    <label htmlFor="events-category" className="sr-only">
                      Filtrer par catégorie
                    </label>
                    <select
                      id="events-category"
                      name="cat"
                      value={selectedCategory}
                      onChange={(e) => {
                        setSelectedCategory(e.target.value)
                        setCurrentPage(1)
                      }}
                      className="appearance-none min-h-[44px] pl-3.5 pr-9 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-medium text-[#1C1917] hover:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] transition-colors cursor-pointer"
                    >
                      <option value="all">Toutes les catégories</option>
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 text-[#57534E]"
                    />
                  </div>
                )}

                <p aria-live="polite" className="text-[14px] text-[#57534E] tabular-nums">
                  {filteredEvents.length === 0
                    ? '0 événement'
                    : `${filteredEvents.length} événement${filteredEvents.length > 1 ? 's' : ''}`}
                </p>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center min-h-[44px] px-2 text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
                  >
                    Effacer les filtres
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Events Catalog Section (warm neutral #F8F6F2) */}
        <section
          ref={catalogTopRef}
          className="scroll-mt-20 py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <CalendarDays size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun événement programmé pour le moment
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                Consultez l'agenda hebdomadaire pour connaître les horaires de nos cultes et
                réunions régulières.
              </p>
              <Link
                href="/agenda"
                className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
              >
                Voir l'agenda de la semaine
              </Link>
            </div>
          ) : paginatedEvents.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {paginatedEvents.map((event, index) => {
                  const formattedTitle = formatTitle(event.title)
                  const safeImage = sanitizeMediaUrl(event.image)
                  const statusMeta = STATUS_BADGE[event.status] ?? STATUS_BADGE.past
                  const dateText = event.dateLabel || event.date
                  const timeText = event.timeLabel || ''
                  const placeText = event.location?.trim() || DEFAULT_PLACE
                  const isEager = safePage === 1 && index < 3

                  const cardInner = (
                    <>
                      {/* 16:9 Poster — strictly no text overlay */}
                      <div className="relative aspect-video w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                        {safeImage ? (
                          <img
                            src={getOptimizedCloudinaryUrl(safeImage, {
                              width: 640,
                              height: 360,
                              crop: 'fill',
                            })}
                            alt={formattedTitle}
                            width={640}
                            height={360}
                            loading={isEager ? 'eager' : 'lazy'}
                            fetchPriority={isEager ? 'high' : undefined}
                            onError={handleThumbnailError}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                            <CalendarDays size={32} strokeWidth={1.5} aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      {/* Metadata & Summary */}
                      <div className="flex flex-col flex-1 p-5 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center shrink-0 whitespace-nowrap rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412] leading-[1.35]">
                            {event.tag || 'Événement'}
                          </span>
                          <span
                            className={`inline-flex items-center shrink-0 whitespace-nowrap rounded-md border px-2.5 py-0.5 text-[12px] font-semibold leading-[1.35] ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <h2
                          className="mt-3.5 text-[1.125rem] font-bold text-[#1C1917] leading-[1.3] tracking-[-0.01em] line-clamp-2 group-hover:text-[#9A3412] transition-colors"
                          title={formattedTitle}
                        >
                          {formattedTitle}
                        </h2>

                        {event.description && (
                          <p className="mt-2 mb-5 text-[14px] text-[#57534E] leading-[1.55] line-clamp-2">
                            {event.description}
                          </p>
                        )}

                        <div className="mt-auto pt-3.5 border-t border-[#ECE7DF] space-y-2">
                          {dateText && (
                            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1C1917] tabular-nums">
                              <CalendarDays
                                size={14}
                                strokeWidth={1.75}
                                aria-hidden="true"
                                className="text-[#C35100] shrink-0"
                              />
                              <time dateTime={event.dateIso ?? undefined} className="truncate">
                                {dateText}
                              </time>
                            </div>
                          )}

                          {timeText && (
                            <div className="flex items-center gap-2 text-[13px] text-[#44403C] tabular-nums">
                              <Clock
                                size={14}
                                strokeWidth={1.75}
                                aria-hidden="true"
                                className="text-[#8C8278] shrink-0"
                              />
                              <span>{timeText}</span>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-3 pt-1 min-w-0">
                            <div className="flex items-center gap-2 text-[13px] text-[#57534E] min-w-0">
                              <MapPin
                                size={14}
                                strokeWidth={1.75}
                                aria-hidden="true"
                                className="text-[#8C8278] shrink-0"
                              />
                              <span className="truncate" title={placeText}>
                                {placeText}
                              </span>
                            </div>

                            {event.slug && (
                              <span className="shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#9A3412] group-hover:text-[#1C1917] transition-colors">
                                Détails
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </>
                  )

                  return (
                    <article key={event.id ?? event.slug ?? index} className="h-full">
                      {event.slug ? (
                        <Link
                          href={`/evenements/${encodeURIComponent(event.slug)}`}
                          className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                        >
                          {cardInner}
                        </Link>
                      ) : (
                        <div className="flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
                          {cardInner}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>

              <PublicPagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredEvents.length}
                perPage={ITEMS_PER_PAGE}
                onPageChange={handlePageChange}
                itemLabel="événements"
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Search size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun événement ne correspond à cette sélection
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                Essayez un autre mot-clé ou affichez l'ensemble des événements.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
              >
                Effacer les filtres
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
