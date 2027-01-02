import { Link, usePage } from '@inertiajs/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationMeta {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
  firstPage?: number
}

interface PaginationLink {
  url: string | null
  label?: string | null
  active?: boolean
}

interface PaginationProps {
  meta?: PaginationMeta
  links?: PaginationLink[]
  onPageChange?: (page: number) => void
}

function getVisiblePages(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  if (start > 2) pages.push('ellipsis')
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < total - 1) pages.push('ellipsis')
  pages.push(total)
  return pages
}

function normalizeLabel(raw?: string | null): string {
  if (!raw) return ''
  return raw
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .replace(/&hellip;/g, '…')
    .replace(/<[^>]*>/g, '')
    .trim()
}

function buildPageUrl(currentUrl: string, page: number): string {
  const [pathname, search = ''] = currentUrl.split('?')
  const params = new URLSearchParams(search)
  params.set('page', String(page))
  return `${pathname}?${params.toString()}`
}

const NAV_BTN_ENABLED =
  'inline-flex items-center justify-center gap-1 min-h-[44px] lg:min-h-[36px] min-w-[44px] lg:min-w-[36px] px-2.5 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#C35100]/60 hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]'

const NAV_BTN_DISABLED =
  'inline-flex items-center justify-center gap-1 min-h-[44px] lg:min-h-[36px] min-w-[44px] lg:min-w-[36px] px-2.5 rounded-lg border border-[#222732] bg-[#161920]/60 text-[13px] font-medium text-[#71717A] opacity-50 cursor-not-allowed touch-manipulation'

const PAGE_BTN_BASE =
  'inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] px-2.5 rounded-lg text-[13px] font-semibold tabular-nums cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]'

export default function Pagination({ meta, links, onPageChange }: PaginationProps) {
  const { url: currentUrl } = usePage()

  if (!meta || meta.lastPage <= 1) return null

  const safeCurrent = Math.min(Math.max(1, meta.currentPage), meta.lastPage)
  const from = meta.total === 0 ? 0 : Math.min((safeCurrent - 1) * meta.perPage + 1, meta.total)
  const to = Math.min(safeCurrent * meta.perPage, meta.total)
  const canPrev = safeCurrent > 1
  const canNext = safeCurrent < meta.lastPage
  const safeLinks = Array.isArray(links) ? links : []

  // Mode 1 : Pagination pilotée par callback (onPageChange)
  if (onPageChange && safeLinks.length === 0) {
    const pages = getVisiblePages(safeCurrent, meta.lastPage)

    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#12151B] border-t border-[#222732]">
        <p className="text-[13px] text-[#A1A1AA] tabular-nums">
          Affichage de <span className="font-semibold text-[#F4F4F5]">{from}</span> à{' '}
          <span className="font-semibold text-[#F4F4F5]">{to}</span> sur{' '}
          <span className="font-semibold text-[#F4F4F5]">{meta.total}</span> résultat
          {meta.total > 1 ? 's' : ''}
        </p>

        <nav
          aria-label="Pagination"
          className="flex items-center justify-between sm:justify-end gap-1.5"
        >
          <button
            type="button"
            onClick={() => canPrev && onPageChange(safeCurrent - 1)}
            disabled={!canPrev}
            aria-label="Page précédente"
            className={canPrev ? NAV_BTN_ENABLED : NAV_BTN_DISABLED}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span className="sm:hidden">Précédent</span>
          </button>

          <span className="sm:hidden text-[13px] font-medium text-[#D4D4D8] tabular-nums">
            Page {safeCurrent} / {meta.lastPage}
          </span>

          <div className="hidden sm:flex items-center gap-1">
            {pages.map((entry, idx) =>
              entry === 'ellipsis' ? (
                <span
                  key={`ellipsis-${idx}`}
                  aria-hidden="true"
                  className="px-2 text-[13px] text-[#8B93A7]"
                >
                  …
                </span>
              ) : (
                <button
                  key={entry}
                  type="button"
                  onClick={() => onPageChange(entry)}
                  aria-label={`Page ${entry}`}
                  aria-current={safeCurrent === entry ? 'page' : undefined}
                  className={`${PAGE_BTN_BASE} ${
                    safeCurrent === entry
                      ? 'bg-[#C35100] text-white border border-[#C35100]'
                      : 'border border-[#2E3442] bg-[#161920] text-[#D4D4D8] hover:border-[#C35100]/60 hover:text-white'
                  }`}
                >
                  {entry}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={() => canNext && onPageChange(safeCurrent + 1)}
            disabled={!canNext}
            aria-label="Page suivante"
            className={canNext ? NAV_BTN_ENABLED : NAV_BTN_DISABLED}
          >
            <span className="sm:hidden">Suivant</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      </div>
    )
  }

  // Mode 2 : Pagination Inertia — liens serveur explicites OU synthèse automatique depuis l'URL active (Lucid meta-only)
  const hasPrevNextWrapper =
    safeLinks.length >= 2 &&
    /«|prev|préc/i.test(normalizeLabel(safeLinks[0]?.label)) &&
    /»|next|suiv/i.test(normalizeLabel(safeLinks[safeLinks.length - 1]?.label))

  const prevUrl = hasPrevNextWrapper
    ? safeLinks[0]?.url
    : canPrev
      ? buildPageUrl(currentUrl, safeCurrent - 1)
      : null

  const nextUrl = hasPrevNextWrapper
    ? safeLinks[safeLinks.length - 1]?.url
    : canNext
      ? buildPageUrl(currentUrl, safeCurrent + 1)
      : null

  const explicitPageLinks = hasPrevNextWrapper ? safeLinks.slice(1, -1) : safeLinks
  const synthesizedPages =
    explicitPageLinks.length === 0 ? getVisiblePages(safeCurrent, meta.lastPage) : []

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#12151B] border-t border-[#222732]">
      <p className="text-[13px] text-[#A1A1AA] tabular-nums">
        Affichage de <span className="font-semibold text-[#F4F4F5]">{from}</span> à{' '}
        <span className="font-semibold text-[#F4F4F5]">{to}</span> sur{' '}
        <span className="font-semibold text-[#F4F4F5]">{meta.total}</span> résultat
        {meta.total > 1 ? 's' : ''}
      </p>

      <nav
        aria-label="Pagination"
        className="flex items-center justify-between sm:justify-end gap-1.5"
      >
        {prevUrl ? (
          <Link
            href={prevUrl}
            preserveScroll
            aria-label="Page précédente"
            className={NAV_BTN_ENABLED}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            <span className="sm:hidden">Précédent</span>
          </Link>
        ) : (
          <button type="button" disabled aria-label="Page précédente" className={NAV_BTN_DISABLED}>
            <ChevronLeft size={16} aria-hidden="true" />
            <span className="sm:hidden">Précédent</span>
          </button>
        )}

        <span className="sm:hidden text-[13px] font-medium text-[#D4D4D8] tabular-nums">
          Page {safeCurrent} / {meta.lastPage}
        </span>

        <div className="hidden sm:flex items-center gap-1">
          {explicitPageLinks.length > 0
            ? explicitPageLinks.map((link, idx) => {
                const clean = normalizeLabel(link.label)
                if (!link.url) {
                  return (
                    <span
                      key={`disabled-${idx}`}
                      aria-hidden="true"
                      className="px-2 text-[13px] text-[#8B93A7]"
                    >
                      {clean || '…'}
                    </span>
                  )
                }
                return (
                  <Link
                    key={`${link.url}-${idx}`}
                    href={link.url}
                    preserveScroll
                    aria-label={clean ? `Page ${clean}` : undefined}
                    aria-current={link.active ? 'page' : undefined}
                    className={`${PAGE_BTN_BASE} ${
                      link.active
                        ? 'bg-[#C35100] border border-[#C35100] text-white'
                        : 'border border-[#2E3442] bg-[#161920] text-[#D4D4D8] hover:border-[#C35100]/60 hover:text-white'
                    }`}
                  >
                    {clean}
                  </Link>
                )
              })
            : synthesizedPages.map((entry, idx) =>
                entry === 'ellipsis' ? (
                  <span
                    key={`ellipsis-${idx}`}
                    aria-hidden="true"
                    className="px-2 text-[13px] text-[#8B93A7]"
                  >
                    …
                  </span>
                ) : (
                  <Link
                    key={entry}
                    href={buildPageUrl(currentUrl, entry)}
                    preserveScroll
                    aria-label={`Page ${entry}`}
                    aria-current={safeCurrent === entry ? 'page' : undefined}
                    className={`${PAGE_BTN_BASE} ${
                      safeCurrent === entry
                        ? 'bg-[#C35100] border border-[#C35100] text-white'
                        : 'border border-[#2E3442] bg-[#161920] text-[#D4D4D8] hover:border-[#C35100]/60 hover:text-white'
                    }`}
                  >
                    {entry}
                  </Link>
                )
              )}
        </div>

        {nextUrl ? (
          <Link
            href={nextUrl}
            preserveScroll
            aria-label="Page suivante"
            className={NAV_BTN_ENABLED}
          >
            <span className="sm:hidden">Suivant</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" disabled aria-label="Page suivante" className={NAV_BTN_DISABLED}>
            <span className="sm:hidden">Suivant</span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        )}
      </nav>
    </div>
  )
}
