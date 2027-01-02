import React, { useState, useEffect, useRef } from 'react'
import { Link, Head, router } from '@inertiajs/react'
import { Images, ArrowLeft, Search, X, ChevronDown } from 'lucide-react'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import {
  formatFrenchDate,
  formatTitle,
  handleThumbnailError,
  sanitizeMediaUrl,
} from '~/utils/media'
import PublicPagination from '~/components/PublicPagination'

interface AlbumCategory {
  id: number
  name: string
}

interface Album {
  id: number
  title: string
  slug: string
  coverImg: string | null
  imgNber: number
  category: AlbumCategory | null
  createdAt: string | null
}

interface GalleryProps {
  albums?: Album[]
  categories?: AlbumCategory[]
  filters?: {
    q: string
    cat: string
  }
  pagination?: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
  }
}

const DEFAULT_PAGINATION = {
  total: 0,
  perPage: 12,
  currentPage: 1,
  lastPage: 1,
}

const Gallery: React.FC<GalleryProps> = ({
  albums = [],
  categories = [],
  filters = { q: '', cat: 'all' },
  pagination = DEFAULT_PAGINATION,
}) => {
  const [searchTerm, setSearchTerm] = useState(filters.q || '')
  const [selectedCat, setSelectedCat] = useState(filters.cat || 'all')
  const [isNavigating, setIsNavigating] = useState(false)
  const catalogTopRef = useRef<HTMLElement>(null)
  const debounceTimerRef = useRef<number | null>(null)
  const requestIdRef = useRef(0)

  // Keep local state in sync when browser back/forward changes server props
  useEffect(() => {
    setSearchTerm(filters.q || '')
    setSelectedCat(filters.cat || 'all')
  }, [filters.q, filters.cat])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  const buildQueryParams = (next: { q?: string; cat?: string; page?: number }) => {
    const params: Record<string, string> = {}
    const q = (next.q ?? searchTerm).trim()
    const cat = next.cat ?? selectedCat
    const page = next.page ?? 1

    if (q) params.q = q
    if (cat && cat !== 'all') params.cat = cat
    if (page > 1) params.page = String(page)
    return params
  }

  const visitGallery = (
    next: { q?: string; cat?: string; page?: number },
    options?: { replace?: boolean; scrollToGrid?: boolean }
  ) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    const params = buildQueryParams(next)
    const reqId = ++requestIdRef.current
    setIsNavigating(true)
    router.get('/gallery', params, {
      preserveState: true,
      preserveScroll: true,
      replace: options?.replace ?? false,
      onFinish: () => {
        if (requestIdRef.current !== reqId) return
        setIsNavigating(false)
        if (options?.scrollToGrid) {
          const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          catalogTopRef.current?.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
          })
        }
      },
    })
  }

  const handleSearchInput = (value: string) => {
    setSearchTerm(value)
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null
      visitGallery({ q: value, cat: selectedCat, page: 1 }, { replace: true })
    }, 300)
  }

  const handleCategoryChange = (nextCat: string) => {
    setSelectedCat(nextCat)
    visitGallery({ q: searchTerm, cat: nextCat, page: 1 })
  }

  const handlePageChange = (page: number) => {
    visitGallery({ q: filters.q, cat: filters.cat, page }, { scrollToGrid: true })
  }

  const resetFilters = () => {
    setSearchTerm('')
    setSelectedCat('all')
    visitGallery({ q: '', cat: 'all', page: 1 })
  }

  const hasActiveFilters = searchTerm.trim().length > 0 || selectedCat !== 'all'

  // Build return URL strictly from server-confirmed filters & page
  const confirmedParams = new URLSearchParams()
  if (filters.q.trim()) confirmedParams.set('q', filters.q.trim())
  if (filters.cat && filters.cat !== 'all') confirmedParams.set('cat', filters.cat)
  if (pagination.currentPage > 1) confirmedParams.set('page', String(pagination.currentPage))
  const confirmedQs = confirmedParams.toString()
  const currentGalleryUrl = `/gallery${confirmedQs ? `?${confirmedQs}` : ''}`

  return (
    <>
      <Head title="Galerie photo — Phila MDT">
        <meta
          name="description"
          content="Moments de culte, rassemblements et vie de l'église Phila Maison de Témoignages, classés par album."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Header & Filter Toolbar (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <nav aria-label="Fil d'Ariane">
              <Link
                href="/media"
                className="inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 text-[14px] font-semibold text-[#57534E] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Retour à la médiathèque</span>
              </Link>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.875rem, 1.35rem + 2vw, 2.875rem)' }}
                >
                  Galerie photo
                </h1>
                <p className="text-[1rem] text-[#44403C] leading-[1.55]">
                  Moments de culte, rassemblements et vie de l'église, classés par album.
                </p>
              </div>

              {/* Search input */}
              <div className="w-full lg:w-80 shrink-0">
                <label htmlFor="gallery-search" className="sr-only">
                  Rechercher un album
                </label>
                <div className="relative flex items-center">
                  <Search
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="absolute left-3.5 text-[#57534E] pointer-events-none"
                  />
                  <input
                    id="gallery-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Nom d'album…"
                    value={searchTerm}
                    onChange={(e) => handleSearchInput(e.target.value)}
                    className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-lg border border-[#D6CEC2] bg-[#FAF8F5] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:bg-white focus:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/30 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('')
                        visitGallery({ q: '', cat: selectedCat, page: 1 }, { replace: true })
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

            {/* Category filter + live count row */}
            <div className="pt-5 border-t border-[#ECE7DF] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {categories.length > 1 && (
                  <div className="relative flex items-center">
                    <label htmlFor="gallery-category" className="sr-only">
                      Filtrer par catégorie
                    </label>
                    <select
                      id="gallery-category"
                      name="cat"
                      value={selectedCat}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      className="appearance-none min-h-[44px] pl-3.5 pr-9 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-medium text-[#1C1917] hover:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] transition-colors cursor-pointer"
                    >
                      <option value="all">Toutes les catégories</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={String(cat.id)}>
                          {cat.name}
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

              <p aria-live="polite" className="text-[14px] text-[#57534E] tabular-nums">
                {isNavigating
                  ? 'Chargement…'
                  : pagination.total === 0
                    ? '0 album'
                    : `${pagination.total} album${pagination.total > 1 ? 's' : ''}`}
              </p>
            </div>
          </div>
        </section>

        {/* Albums Grid Section (warm neutral #F8F6F2) */}
        <section
          ref={catalogTopRef}
          aria-busy={isNavigating}
          className="scroll-mt-20 py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {albums.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Images size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                {hasActiveFilters
                  ? 'Aucun album ne correspond à cette sélection'
                  : 'Aucun album publié pour le moment'}
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                {hasActiveFilters
                  ? 'Essayez un autre nom ou réinitialisez les filtres pour parcourir toute la galerie.'
                  : 'Les albums photos apparaîtront ici dès leur mise en ligne.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                >
                  Effacer les filtres
                </button>
              )}
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch transition-opacity duration-200 motion-reduce:transition-none ${
                  isNavigating ? 'opacity-60' : 'opacity-100'
                }`}
              >
                {albums.map((album, index) => {
                  const formattedTitle = formatTitle(album.title)
                  const formattedDate = formatFrenchDate(album.createdAt)
                  const safeCoverUrl = sanitizeMediaUrl(album.coverImg)
                  const albumHref =
                    currentGalleryUrl !== '/gallery'
                      ? `/gallery/${album.slug}?from=${encodeURIComponent(currentGalleryUrl)}`
                      : `/gallery/${album.slug}`

                  return (
                    <article key={album.id} className="h-full">
                      <Link
                        href={albumHref}
                        className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                      >
                        {/* 4:3 Cover — strictly no text overlay on image */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                          {safeCoverUrl ? (
                            <img
                              src={getOptimizedCloudinaryUrl(safeCoverUrl, {
                                width: 640,
                                height: 480,
                                crop: 'fill',
                              })}
                              alt={formattedTitle}
                              width={640}
                              height={480}
                              loading={pagination.currentPage === 1 && index < 3 ? 'eager' : 'lazy'}
                              fetchPriority={
                                pagination.currentPage === 1 && index < 3 ? 'high' : undefined
                              }
                              onError={handleThumbnailError}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                              <Images size={36} strokeWidth={1.5} aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        {/* Metadata strictly below image */}
                        <div className="flex flex-col flex-1 p-5 min-w-0">
                          <div className="flex items-center justify-between gap-3">
                            {album.category ? (
                              <span className="inline-flex items-center shrink-0 whitespace-nowrap rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412] leading-[1.35]">
                                {album.category.name}
                              </span>
                            ) : (
                              <span className="text-[13px] font-medium text-[#57534E]">Album</span>
                            )}

                            {formattedDate && (
                              <time
                                dateTime={album.createdAt ?? undefined}
                                className="text-[13px] text-[#57534E] tabular-nums whitespace-nowrap shrink-0"
                              >
                                {formattedDate}
                              </time>
                            )}
                          </div>

                          <h2
                            className="mt-3 mb-4 text-[1.0625rem] font-bold text-[#1C1917] leading-[1.35] tracking-[-0.01em] line-clamp-2 group-hover:text-[#9A3412] transition-colors"
                            title={formattedTitle}
                          >
                            {formattedTitle}
                          </h2>

                          <div className="mt-auto pt-3.5 border-t border-[#ECE7DF] flex items-center justify-between gap-3">
                            <span className="text-[13px] font-medium text-[#44403C] tabular-nums">
                              {album.imgNber} photo{album.imgNber !== 1 ? 's' : ''}
                            </span>
                            <span className="text-[13px] font-semibold text-[#9A3412] group-hover:text-[#1C1917] transition-colors whitespace-nowrap">
                              Ouvrir l'album
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  )
                })}
              </div>

              <PublicPagination
                currentPage={pagination.currentPage}
                totalPages={pagination.lastPage}
                totalItems={pagination.total}
                perPage={pagination.perPage}
                onPageChange={handlePageChange}
                itemLabel="albums"
              />
            </>
          )}
        </section>
      </div>
    </>
  )
}

export default Gallery
