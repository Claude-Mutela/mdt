import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Head, Link } from '@inertiajs/react'
import {
  Search,
  Play,
  Headphones,
  FileText,
  Image as ImageIcon,
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  X,
  Film,
  ChevronDown,
} from 'lucide-react'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import {
  isYoutubeUrl,
  getYoutubeVideoId,
  getYoutubeEmbedUrl,
  getVideoPlayUrl,
  getVideoThumbnail,
} from '~/utils/youtube'
import {
  YOUTUBE_CHANNEL_URL,
  sanitizeMediaUrl,
  formatFrenchDate,
  formatDuration,
  formatTitle,
  formatSpeaker,
  handleThumbnailError,
} from '~/utils/media'
import PublicPagination from '~/components/PublicPagination'
import type { MediaItem, MediaType } from '../../types'

const ITEMS_PER_PAGE = 12

const TYPE_META: Record<
  MediaType,
  {
    pluralLabel: string
    actionLabel: string
    Icon: React.ComponentType<{ size?: number; className?: string }>
  }
> = {
  video: { pluralLabel: 'Vidéos', actionLabel: 'Regarder', Icon: Play },
  audio: { pluralLabel: 'Audios', actionLabel: 'Écouter', Icon: Headphones },
  document: { pluralLabel: 'Documents', actionLabel: 'Lire le document', Icon: FileText },
  image: { pluralLabel: 'Images', actionLabel: "Voir l'image", Icon: ImageIcon },
}

const ORDERED_TYPES: MediaType[] = ['video', 'audio', 'document', 'image']

function readInitialQueryParams(): {
  q: string
  type: MediaType | 'all'
  cat: string
  page: number
} {
  if (typeof window === 'undefined') {
    return { q: '', type: 'all', cat: 'all', page: 1 }
  }
  const params = new URLSearchParams(window.location.search)
  const q = params.get('q') ?? ''
  const rawType = params.get('type')
  const type: MediaType | 'all' =
    rawType && ORDERED_TYPES.includes(rawType as MediaType) ? (rawType as MediaType) : 'all'
  const cat = params.get('cat') || 'all'
  const parsedPage = Number.parseInt(params.get('page') || '1', 10)
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1
  return { q, type, cat, page }
}

interface MediaGridCardProps {
  item: MediaItem
  eager?: boolean
  onSelect: (item: MediaItem) => void
}

const MediaGridCard: React.FC<MediaGridCardProps> = ({ item, eager = false, onSelect }) => {
  const displayThumbnail = getVideoThumbnail(item.thumbnail, item.url)
  const formattedTitle = formatTitle(item.title)
  const formattedDate = formatFrenchDate(item.date)
  const formattedSpeaker = formatSpeaker(item.speaker)
  const formattedDuration = formatDuration(item.duration)
  const typeInfo = TYPE_META[item.type] ?? TYPE_META.video
  const TypeIcon = typeInfo.Icon

  const isDocument = item.type === 'document'
  const safeDocumentUrl = isDocument ? sanitizeMediaUrl(item.url) : null
  const safePlayUrl = sanitizeMediaUrl(getVideoPlayUrl(item.thumbnail, item.url))
  const isAvailable = isDocument ? Boolean(safeDocumentUrl) : Boolean(safePlayUrl)
  const cardAriaLabel = `${typeInfo.actionLabel} : ${formattedTitle}`

  const cardInner = (
    <>
      {/* 16:9 Thumbnail — discrete bottom-left format indicator only */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#EAE4DA] shrink-0">
        <img
          src={getOptimizedCloudinaryUrl(displayThumbnail, 640)}
          alt={formattedTitle}
          width={640}
          height={360}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          onError={handleThumbnailError}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
        />
        <span
          className="absolute bottom-3 left-3 inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#1C1917]/80 text-white transition-colors group-hover:bg-[#C35100]"
          aria-hidden="true"
        >
          <TypeIcon
            size={15}
            className={item.type === 'video' ? 'fill-current ml-0.5' : undefined}
          />
        </span>
        {formattedDuration && (
          <span className="absolute bottom-3 right-3 rounded-md bg-[#1C1917]/80 px-2 py-1 text-[13px] font-medium text-white tabular-nums leading-none">
            {formattedDuration}
          </span>
        )}
      </div>

      {/* Metadata block */}
      <div className="flex flex-col flex-1 p-5 min-w-0">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center shrink-0 whitespace-nowrap rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412] leading-[1.35]">
            {item.category || 'Média'}
          </span>
          {formattedDate && (
            <time className="text-[13px] text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
              {formattedDate}
            </time>
          )}
        </div>

        <h2
          className="mt-3.5 mb-5 text-[1.0625rem] font-bold text-[#1C1917] leading-[1.35] tracking-[-0.01em] line-clamp-2 group-hover:text-[#9A3412] transition-colors"
          title={formattedTitle}
        >
          {formattedTitle}
        </h2>

        <div className="mt-auto pt-3.5 border-t border-[#ECE7DF] flex items-center justify-between gap-3 min-w-0">
          <p className="text-[13px] font-medium text-[#44403C] truncate" title={formattedSpeaker}>
            {formattedSpeaker}
          </p>
          {isAvailable ? (
            <span className="inline-flex items-center gap-1 shrink-0 whitespace-nowrap text-[13px] font-semibold text-[#9A3412] group-hover:text-[#1C1917] transition-colors">
              <span>{typeInfo.actionLabel}</span>
              {isDocument && <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />}
            </span>
          ) : (
            <span className="shrink-0 whitespace-nowrap text-[13px] font-medium text-[#57534E]">
              Indisponible
            </span>
          )}
        </div>
      </div>
    </>
  )

  const sharedCardClasses =
    'group flex flex-col h-full w-full text-left rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]'

  if (!isAvailable) {
    return (
      <article className="h-full">
        <div className="flex flex-col h-full w-full text-left rounded-xl border border-[#E6E0D6] bg-white overflow-hidden opacity-80">
          {cardInner}
        </div>
      </article>
    )
  }

  if (isDocument && safeDocumentUrl) {
    return (
      <article className="h-full">
        <a
          href={safeDocumentUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${cardAriaLabel} (ouvre un nouvel onglet)`}
          className={sharedCardClasses}
        >
          {cardInner}
        </a>
      </article>
    )
  }

  return (
    <article className="h-full">
      <button
        type="button"
        onClick={() => onSelect(item)}
        aria-label={cardAriaLabel}
        className={sharedCardClasses}
      >
        {cardInner}
      </button>
    </article>
  )
}

const AllContent: React.FC<{ items?: MediaItem[] }> = ({ items = [] }) => {
  const initial = useMemo(() => readInitialQueryParams(), [])
  const [searchTerm, setSearchTerm] = useState(initial.q)
  const [activeType, setActiveType] = useState<MediaType | 'all'>(initial.type)
  const [activeCategory, setActiveCategory] = useState<string>(initial.cat)
  const [currentPage, setCurrentPage] = useState<number>(initial.page)
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null)

  const catalogTopRef = useRef<HTMLElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)

  // Available types dynamically derived from catalog (avoids empty dead-end tabs)
  const typeCounts = useMemo(() => {
    const counts: Record<MediaType, number> = { video: 0, audio: 0, document: 0, image: 0 }
    for (const item of items) {
      if (item.type in counts) {
        counts[item.type] += 1
      }
    }
    return counts
  }, [items])

  const availableTypes = useMemo(
    () => ORDERED_TYPES.filter((type) => typeCounts[type] > 0),
    [typeCounts]
  )

  // Available categories derived from catalog
  const availableCategories = useMemo(() => {
    const set = new Set<string>()
    for (const item of items) {
      const cat = item.category?.trim()
      if (cat) set.add(cat)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'))
  }, [items])

  // Reset invalid URL type/category filters if not present in current dataset
  useEffect(() => {
    if (activeType !== 'all' && typeCounts[activeType] === 0) {
      setActiveType('all')
    }
  }, [activeType, typeCounts])

  useEffect(() => {
    if (activeCategory !== 'all' && !availableCategories.includes(activeCategory)) {
      setActiveCategory('all')
    }
  }, [activeCategory, availableCategories])

  // Multi-field search (title, speaker, category) + type + category filtering
  const filteredItems = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLocaleLowerCase('fr-FR')

    return items.filter((item) => {
      if (activeType !== 'all' && item.type !== activeType) return false
      if (activeCategory !== 'all' && (item.category?.trim() || '') !== activeCategory) {
        return false
      }
      if (!normalizedQuery) return true

      const haystack = [item.title, item.speaker ?? '', item.category ?? '']
        .join(' ')
        .toLocaleLowerCase('fr-FR')

      return haystack.includes(normalizedQuery)
    })
  }, [items, searchTerm, activeType, activeCategory])

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages)

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredItems.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredItems, safePage])

  // Sync filter state to URL query parameters without triggering server reload
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('q', searchTerm.trim())
    if (activeType !== 'all') params.set('type', activeType)
    if (activeCategory !== 'all') params.set('cat', activeCategory)
    if (safePage > 1) params.set('page', String(safePage))

    const query = params.toString()
    const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}`
    window.history.replaceState(window.history.state, '', nextUrl)
  }, [searchTerm, activeType, activeCategory, safePage])

  // Accessible modal lifecycle: Escape key, Tab focus trap, scroll lock, focus restoration
  useEffect(() => {
    if (!selectedItem) return

    lastFocusedRef.current = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedItem(null)
        return
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), iframe, video, audio, [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      lastFocusedRef.current?.focus()
    }
  }, [selectedItem])

  const handleSelectItem = (item: MediaItem) => {
    const safeUrl = sanitizeMediaUrl(getVideoPlayUrl(item.thumbnail, item.url))
    if (!safeUrl) return
    setSelectedItem({ ...item, url: safeUrl })
  }

  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const handleTypeChange = (nextType: MediaType | 'all') => {
    setActiveType(nextType)
    setCurrentPage(1)
  }

  const handleCategoryChange = (nextCategory: string) => {
    setActiveCategory(nextCategory)
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    const clamped = Math.max(1, Math.min(page, totalPages))
    setCurrentPage(clamped)
    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    catalogTopRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const resetFilters = () => {
    setSearchTerm('')
    setActiveType('all')
    setActiveCategory('all')
    setCurrentPage(1)
  }

  const hasActiveFilters =
    searchTerm.trim().length > 0 || activeType !== 'all' || activeCategory !== 'all'

  return (
    <>
      <Head title="Tous les contenus — Médiathèque Phila MDT">
        <meta
          name="description"
          content="Cultes, enseignements et enregistrements audio de Phila Maison de Témoignages, classés du plus récent au plus ancien."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Header & Filter Toolbar (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            {/* Back link */}
            <nav aria-label="Fil d'Ariane">
              <Link
                href="/media"
                className="inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 text-[14px] font-semibold text-[#57534E] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Retour à la médiathèque</span>
              </Link>
            </nav>

            {/* Title + Search row */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.875rem, 1.35rem + 2vw, 2.875rem)' }}
                >
                  Tous les contenus
                </h1>
                <p className="text-[1rem] text-[#44403C] leading-[1.55]">
                  Cultes, enseignements et enregistrements audio de l'église, classés du plus récent
                  au plus ancien.
                </p>
              </div>

              {/* Search input */}
              <div className="w-full lg:w-96 shrink-0">
                <label htmlFor="catalog-search" className="sr-only">
                  Rechercher un titre, un orateur ou un thème
                </label>
                <div className="relative flex items-center">
                  <Search
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="absolute left-3.5 text-[#57534E] pointer-events-none"
                  />
                  <input
                    id="catalog-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Titre, orateur ou thème…"
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-lg border border-[#D6CEC2] bg-[#FAF8F5] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:bg-white focus:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/30 transition-colors"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      aria-label="Effacer la recherche"
                      className="absolute right-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECE7DF] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <X size={16} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Filter controls row */}
            <div className="pt-5 border-t border-[#ECE7DF] flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Format pills — horizontal scroll on narrow screens, wrap cleanly on desktop */}
              <div
                role="group"
                aria-label="Filtrer par format"
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0 md:flex-wrap"
              >
                <button
                  type="button"
                  onClick={() => handleTypeChange('all')}
                  aria-pressed={activeType === 'all'}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                    activeType === 'all'
                      ? 'border-[#C35100] bg-[#C35100] text-white'
                      : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                  }`}
                >
                  <span>Tous</span>
                  <span
                    className={`text-[13px] tabular-nums ${
                      activeType === 'all' ? 'text-white' : 'text-[#57534E]'
                    }`}
                  >
                    {items.length}
                  </span>
                </button>

                {availableTypes.map((type) => {
                  const meta = TYPE_META[type]
                  const Icon = meta.Icon
                  const isActive = activeType === type
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleTypeChange(type)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                        isActive
                          ? 'border-[#C35100] bg-[#C35100] text-white'
                          : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                      }`}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{meta.pluralLabel}</span>
                      <span
                        className={`text-[13px] tabular-nums ${
                          isActive ? 'text-white' : 'text-[#57534E]'
                        }`}
                      >
                        {typeCounts[type]}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Category selector + Live result count */}
              <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                {availableCategories.length > 1 && (
                  <div className="relative flex items-center">
                    <label htmlFor="catalog-category" className="sr-only">
                      Filtrer par catégorie
                    </label>
                    <select
                      id="catalog-category"
                      name="cat"
                      value={activeCategory}
                      onChange={(e) => handleCategoryChange(e.target.value)}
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
                  {filteredItems.length === 0
                    ? '0 résultat'
                    : `${filteredItems.length} ressource${filteredItems.length > 1 ? 's' : ''}`}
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

        {/* Catalog Grid Section (warm neutral #F8F6F2) */}
        <section
          ref={catalogTopRef}
          className="scroll-mt-20 py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Film size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun contenu publié pour le moment
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                Les cultes et enseignements apparaîtront ici dès leur mise en ligne. En attendant,
                retrouvez nos diffusions sur la chaîne YouTube officielle.
              </p>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
              >
                <span>Voir la chaîne YouTube</span>
                <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
              </a>
            </div>
          ) : paginatedItems.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {paginatedItems.map((item, index) => (
                  <MediaGridCard
                    key={item.id}
                    item={item}
                    eager={safePage === 1 && index < 3}
                    onSelect={handleSelectItem}
                  />
                ))}
              </div>

              <PublicPagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredItems.length}
                perPage={ITEMS_PER_PAGE}
                onPageChange={handlePageChange}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Search size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun contenu ne correspond à cette sélection
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                {searchTerm.trim()
                  ? `Aucun résultat pour « ${searchTerm.trim()} » avec les filtres actifs. Essayez un autre mot-clé ou réinitialisez les filtres.`
                  : 'Aucune ressource disponible dans cette combinaison de filtres.'}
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

        {/* Accessible Media Player / Lightbox Modal */}
        {selectedItem &&
          (() => {
            const modalTitle = formatTitle(selectedItem.title)
            const modalSpeaker = formatSpeaker(selectedItem.speaker)
            const modalDate = formatFrenchDate(selectedItem.date)
            const safeModalUrl = sanitizeMediaUrl(selectedItem.url)
            const isValidYoutube = Boolean(
              safeModalUrl && isYoutubeUrl(safeModalUrl) && getYoutubeVideoId(safeModalUrl)
            )

            return (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="media-modal-title"
                onClick={() => setSelectedItem(null)}
                className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 overscroll-contain cursor-pointer"
              >
                <div
                  ref={modalRef}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-4xl bg-[#1C1917] rounded-xl overflow-hidden border border-white/15 cursor-default"
                >
                  {/* Modal top bar */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#1C1917]">
                    <div className="min-w-0">
                      <h2
                        id="media-modal-title"
                        className="text-[15px] font-semibold text-white truncate"
                      >
                        {modalTitle}
                      </h2>
                      <p className="text-[13px] text-[#D6CEC2] truncate tabular-nums">
                        {modalSpeaker}
                        {modalDate ? ` · ${modalDate}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {selectedItem.type === 'video' && isValidYoutube && safeModalUrl && (
                        <a
                          href={safeModalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Ouvrir sur YouTube (ouvre un nouvel onglet)"
                          className="inline-flex items-center gap-1.5 min-w-[44px] min-h-[44px] justify-center px-3.5 rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                          <span className="hidden sm:inline">Ouvrir sur YouTube</span>
                          <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      )}

                      <button
                        ref={closeButtonRef}
                        type="button"
                        onClick={() => setSelectedItem(null)}
                        aria-label="Fermer le lecteur"
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        <X size={20} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {!safeModalUrl ? (
                    <div className="p-8 text-center text-[#D6CEC2] text-[15px]">
                      Ce média n'est pas disponible pour la lecture pour le moment.
                    </div>
                  ) : (
                    <>
                      {selectedItem.type === 'video' && (
                        <>
                          <div className="aspect-video w-full bg-black">
                            {isValidYoutube ? (
                              <iframe
                                className="w-full h-full"
                                src={getYoutubeEmbedUrl(safeModalUrl, true)}
                                title={modalTitle}
                                referrerPolicy="strict-origin-when-cross-origin"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                              />
                            ) : (
                              <video controls autoPlay className="w-full h-full object-contain">
                                <source src={safeModalUrl} />
                                Votre navigateur ne supporte pas la lecture de cette vidéo.
                              </video>
                            )}
                          </div>
                          {isValidYoutube && (
                            <div className="px-4 py-2.5 border-t border-white/10 bg-[#1C1917] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#D6CEC2]">
                              <span>Un souci de lecture sur mobile ?</span>
                              <a
                                href={safeModalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-[#FDBA74] hover:text-white underline underline-offset-4 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm"
                              >
                                <span>Ouvrir dans l'app YouTube</span>
                                <ExternalLink size={13} aria-hidden="true" />
                              </a>
                            </div>
                          )}
                        </>
                      )}

                      {selectedItem.type === 'audio' && (
                        <div className="p-6 sm:p-10 bg-[#1C1917] flex flex-col items-center gap-6 text-center">
                          <div className="w-16 h-16 rounded-xl border border-[#C35100]/40 bg-[#C35100]/15 flex items-center justify-center text-[#FDBA74]">
                            <Headphones size={28} strokeWidth={1.75} aria-hidden="true" />
                          </div>
                          <div className="space-y-1.5 max-w-lg">
                            <span className="inline-block text-[13px] font-semibold text-[#FDBA74]">
                              {selectedItem.category || 'Audio'}
                            </span>
                            <p className="text-white text-[1.125rem] font-bold leading-snug">
                              {modalTitle}
                            </p>
                            <p className="text-[#D6CEC2] text-[14px]">{modalSpeaker}</p>
                          </div>
                          <audio controls autoPlay className="w-full max-w-md">
                            <source src={safeModalUrl} />
                            Votre navigateur ne supporte pas la lecture audio.
                          </audio>
                        </div>
                      )}

                      {selectedItem.type === 'image' && (
                        <div className="bg-black flex items-center justify-center">
                          <img
                            src={getOptimizedCloudinaryUrl(safeModalUrl, 1600)}
                            alt={modalTitle}
                            width={1600}
                            height={900}
                            onError={handleThumbnailError}
                            className="max-w-full max-h-[75vh] w-auto object-contain"
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })()}
      </div>
    </>
  )
}

export default AllContent
