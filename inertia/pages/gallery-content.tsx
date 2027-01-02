import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link, Head, router } from '@inertiajs/react'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import {
  formatFrenchDate,
  formatTitle,
  handleThumbnailError,
  sanitizeMediaUrl,
} from '~/utils/media'
import PublicPagination from '~/components/PublicPagination'
import { X, ChevronLeft, ChevronRight, ArrowLeft, Images, ExternalLink } from 'lucide-react'

interface GalleryImage {
  id: string
  url: string
  title: string
  date: string | null
}

interface AlbumInfo {
  id: number
  title: string
  slug: string
  category: { id: number; name: string } | null
}

interface PaginationMeta {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
}

interface GalleryContentProps {
  album?: AlbumInfo
  images?: GalleryImage[]
  pagination?: PaginationMeta
  backUrl?: string
  initialOpen?: 'first' | 'last' | null
}

const DEFAULT_PAGINATION: PaginationMeta = {
  total: 0,
  perPage: 24,
  currentPage: 1,
  lastPage: 1,
}

const GalleryContent: React.FC<GalleryContentProps> = ({
  album,
  images = [],
  pagination = DEFAULT_PAGINATION,
  backUrl = '/gallery',
  initialOpen = null,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [isNavigating, setIsNavigating] = useState(false)

  const gridTopRef = useRef<HTMLElement>(null)
  const modalRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const cardButtonRefs = useRef<(HTMLButtonElement | null)[]>([])

  // Strip transient ?open=first|last from URL once consumed so reload/share stays clean
  const stripOpenQueryParam = useCallback(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    if (!url.searchParams.has('open')) return
    url.searchParams.delete('open')
    const qs = url.searchParams.toString()
    window.history.replaceState(window.history.state, '', `${url.pathname}${qs ? `?${qs}` : ''}`)
  }, [])

  // Support seamless cross-page lightbox navigation (?page=N&open=first|last)
  useEffect(() => {
    if (initialOpen === 'first' && images.length > 0) {
      setSelectedIdx(0)
      stripOpenQueryParam()
    } else if (initialOpen === 'last' && images.length > 0) {
      setSelectedIdx(images.length - 1)
      stripOpenQueryParam()
    } else {
      setSelectedIdx(null)
    }
  }, [pagination.currentPage, initialOpen, images.length, stripOpenQueryParam])

  const buildAlbumUrl = useCallback(
    (page: number, open?: 'first' | 'last') => {
      if (!album) return '/gallery'
      const params = new URLSearchParams()
      if (page > 1) params.set('page', String(page))
      if (open) params.set('open', open)
      if (backUrl && backUrl !== '/gallery') params.set('from', backUrl)
      const qs = params.toString()
      return `/gallery/${album.slug}${qs ? `?${qs}` : ''}`
    },
    [album, backUrl]
  )

  const handlePageChange = useCallback(
    (page: number, options?: { open?: 'first' | 'last'; scrollToGrid?: boolean }) => {
      if (!album) return
      const clamped = Math.max(1, Math.min(page, pagination.lastPage))
      setIsNavigating(true)
      router.get(
        buildAlbumUrl(clamped, options?.open),
        {},
        {
          preserveState: true,
          preserveScroll: Boolean(options?.open),
          onFinish: () => {
            setIsNavigating(false)
            if (options?.scrollToGrid) {
              const prefersReduced =
                typeof window !== 'undefined' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches
              gridTopRef.current?.scrollIntoView({
                behavior: prefersReduced ? 'auto' : 'smooth',
                block: 'start',
              })
            }
          },
        }
      )
    },
    [album, pagination.lastPage, buildAlbumUrl]
  )

  const closeLightbox = useCallback(() => {
    const idxToFocus = selectedIdx
    setSelectedIdx(null)
    stripOpenQueryParam()
    if (idxToFocus !== null) {
      window.requestAnimationFrame(() => {
        cardButtonRefs.current[idxToFocus]?.focus()
      })
    }
  }, [selectedIdx, stripOpenQueryParam])

  const hasPrevGlobal = selectedIdx !== null && (selectedIdx > 0 || pagination.currentPage > 1)
  const hasNextGlobal =
    selectedIdx !== null &&
    (selectedIdx < images.length - 1 || pagination.currentPage < pagination.lastPage)

  const goPrev = useCallback(() => {
    if (selectedIdx === null || isNavigating) return
    if (selectedIdx > 0) {
      setSelectedIdx(selectedIdx - 1)
    } else if (pagination.currentPage > 1) {
      handlePageChange(pagination.currentPage - 1, { open: 'last' })
    }
  }, [selectedIdx, isNavigating, pagination.currentPage, handlePageChange])

  const goNext = useCallback(() => {
    if (selectedIdx === null || isNavigating) return
    if (selectedIdx < images.length - 1) {
      setSelectedIdx(selectedIdx + 1)
    } else if (pagination.currentPage < pagination.lastPage) {
      handlePageChange(pagination.currentPage + 1, { open: 'first' })
    }
  }, [
    selectedIdx,
    isNavigating,
    images.length,
    pagination.currentPage,
    pagination.lastPage,
    handlePageChange,
  ])

  // Lightweight preloading of adjacent full-size images when lightbox is open
  useEffect(() => {
    if (selectedIdx === null) return
    const neighbors = [images[selectedIdx + 1], images[selectedIdx - 1]].filter(Boolean)
    for (const img of neighbors) {
      const safe = sanitizeMediaUrl(img.url)
      if (!safe) continue
      const preloader = new window.Image()
      preloader.src = getOptimizedCloudinaryUrl(safe, { width: 1600, crop: 'limit' })
    }
  }, [selectedIdx, images])

  const isLightboxOpen = selectedIdx !== null

  // Lock page scroll & set initial focus ONLY when lightbox opens (never steal focus on Next/Prev)
  useEffect(() => {
    if (!isLightboxOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isLightboxOpen])

  // Keyboard navigation & strict Tab focus trap while lightbox is open
  useEffect(() => {
    if (!isLightboxOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeLightbox()
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goNext()
        return
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const activeInside = modalRef.current.contains(document.activeElement)
        if (!activeInside) {
          e.preventDefault()
          ;(e.shiftKey ? last : first).focus()
        } else if (e.shiftKey && document.activeElement === first) {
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
    }
  }, [isLightboxOpen, closeLightbox, goPrev, goNext])

  if (!album) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-[1.125rem] font-bold text-[#1C1917]">Album introuvable</p>
        <Link
          href="/gallery"
          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
        >
          Retour à la galerie
        </Link>
      </div>
    )
  }

  const formattedAlbumTitle = formatTitle(album.title)
  const activeImage = selectedIdx !== null ? images[selectedIdx] : null
  const activeSafeUrl = activeImage ? sanitizeMediaUrl(activeImage.url) : null
  const globalPhotoNumber =
    selectedIdx !== null
      ? (pagination.currentPage - 1) * pagination.perPage + selectedIdx + 1
      : null

  return (
    <>
      <Head title={`${formattedAlbumTitle} — Galerie — Phila MDT`}>
        <meta
          name="description"
          content={`Découvrez l'album photo « ${formattedAlbumTitle} » de Phila Maison de Témoignages.`}
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Album Header (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <nav aria-label="Fil d'Ariane">
              <Link
                href={backUrl}
                className="inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 text-[14px] font-semibold text-[#57534E] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Retour à la galerie</span>
              </Link>
            </nav>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2.5 max-w-3xl">
                {album.category && (
                  <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412]">
                    {album.category.name}
                  </span>
                )}
                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.75rem, 1.25rem + 2vw, 2.75rem)' }}
                >
                  {formattedAlbumTitle}
                </h1>
              </div>

              <p aria-live="polite" className="text-[14px] text-[#57534E] tabular-nums shrink-0">
                {pagination.total} photo{pagination.total !== 1 ? 's' : ''}
                {pagination.lastPage > 1
                  ? ` · Page ${pagination.currentPage} sur ${pagination.lastPage}`
                  : ''}
              </p>
            </div>
          </div>
        </section>

        {/* Photos Grid Section (warm neutral #F8F6F2) */}
        <section
          ref={gridTopRef}
          aria-busy={isNavigating}
          className="scroll-mt-20 py-10 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          {images.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Images size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h2 className="text-[1.125rem] font-bold text-[#1C1917]">
                Cet album ne contient pas encore de photos
              </h2>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                Revenez plus tard ou parcourez les autres albums disponibles.
              </p>
              <Link
                href={backUrl}
                className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
              >
                Retour à la galerie
              </Link>
            </div>
          ) : (
            <>
              <div
                className={`grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 transition-opacity duration-200 motion-reduce:transition-none ${
                  isNavigating ? 'opacity-60' : 'opacity-100'
                }`}
              >
                {images.map((img, idx) => {
                  const photoTitle = formatTitle(img.title)
                  const safeThumbUrl = sanitizeMediaUrl(img.url)
                  const photoNumber = (pagination.currentPage - 1) * pagination.perPage + idx + 1
                  const isEager = pagination.currentPage === 1 && idx < 4

                  return (
                    <button
                      key={img.id}
                      ref={(el) => {
                        cardButtonRefs.current[idx] = el
                      }}
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      aria-label={`Agrandir la photo ${photoNumber} sur ${pagination.total} : ${photoTitle}`}
                      className="group relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#EAE4DA] border border-[#E6E0D6] hover:border-[#C35100]/60 transition-colors duration-200 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      {safeThumbUrl ? (
                        <img
                          src={getOptimizedCloudinaryUrl(safeThumbUrl, {
                            width: 640,
                            height: 480,
                            crop: 'fill',
                          })}
                          alt={photoTitle}
                          width={640}
                          height={480}
                          loading={isEager ? 'eager' : 'lazy'}
                          fetchPriority={isEager ? 'high' : undefined}
                          onError={handleThumbnailError}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                          <Images size={28} strokeWidth={1.5} aria-hidden="true" />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              <PublicPagination
                currentPage={pagination.currentPage}
                totalPages={pagination.lastPage}
                totalItems={pagination.total}
                perPage={pagination.perPage}
                onPageChange={(p) => handlePageChange(p, { scrollToGrid: true })}
                itemLabel="photos"
              />
            </>
          )}
        </section>

        {/* Accessible Fullscreen Lightbox */}
        {activeImage && selectedIdx !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lightbox-photo-title"
            onClick={closeLightbox}
            className="fixed inset-0 z-[100] bg-black/92 flex flex-col overscroll-contain cursor-pointer"
          >
            <div
              ref={modalRef}
              onClick={(e) => e.stopPropagation()}
              className="flex flex-col h-full w-full max-w-6xl mx-auto p-3 sm:p-6 cursor-default"
            >
              {/* Top bar */}
              <div className="flex items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-white/10">
                <div className="min-w-0">
                  <h2
                    id="lightbox-photo-title"
                    className="text-[15px] sm:text-[16px] font-semibold text-white truncate"
                  >
                    {formatTitle(activeImage.title)}
                  </h2>
                  <p aria-live="polite" className="text-[13px] text-[#D6CEC2] tabular-nums">
                    Photo {globalPhotoNumber} / {pagination.total}
                    {formatFrenchDate(activeImage.date)
                      ? ` · ${formatFrenchDate(activeImage.date)}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeSafeUrl && (
                    <a
                      href={activeSafeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ouvrir l'image originale (ouvre un nouvel onglet)"
                      className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white text-[13px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <span className="hidden sm:inline">Original</span>
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  )}

                  <button
                    ref={closeButtonRef}
                    type="button"
                    onClick={closeLightbox}
                    aria-label="Fermer la visionneuse"
                    className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <X size={20} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Image stage */}
              <div className="relative flex-1 min-h-0 flex items-center justify-center py-4">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={!hasPrevGlobal || isNavigating}
                  aria-label="Photo précédente"
                  className="absolute left-0 sm:left-2 z-10 inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-lg border border-white/20 bg-black/75 text-white hover:bg-[#C35100] hover:border-[#C35100] disabled:opacity-25 disabled:pointer-events-none transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronLeft size={24} aria-hidden="true" />
                </button>

                {activeSafeUrl ? (
                  <img
                    src={getOptimizedCloudinaryUrl(activeSafeUrl, {
                      width: 1600,
                      crop: 'limit',
                    })}
                    alt={formatTitle(activeImage.title)}
                    width={1600}
                    height={1200}
                    onError={handleThumbnailError}
                    className="max-w-full max-h-[75vh] w-auto object-contain rounded-lg"
                  />
                ) : (
                  <p className="text-[15px] text-[#D6CEC2]">Image indisponible.</p>
                )}

                <button
                  type="button"
                  onClick={goNext}
                  disabled={!hasNextGlobal || isNavigating}
                  aria-label="Photo suivante"
                  className="absolute right-0 sm:right-2 z-10 inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 sm:w-12 sm:h-12 rounded-lg border border-white/20 bg-black/75 text-white hover:bg-[#C35100] hover:border-[#C35100] disabled:opacity-25 disabled:pointer-events-none transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronRight size={24} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default GalleryContent
