import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PublicPaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  perPage: number
  onPageChange: (page: number) => void
  itemLabel?: string
}

function getVisiblePages(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const pages: (number | 'ellipsis')[] = [1]

  if (current > 3) {
    pages.push('ellipsis')
  }

  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)

  for (let p = start; p <= end; p++) {
    pages.push(p)
  }

  if (current < total - 2) {
    pages.push('ellipsis')
  }

  pages.push(total)
  return pages
}

const PublicPagination: React.FC<PublicPaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  perPage,
  onPageChange,
  itemLabel = 'ressources',
}) => {
  if (totalPages <= 1 || totalItems <= 0) return null

  const safeCurrent = Math.max(1, Math.min(currentPage, totalPages))
  const startItem = (safeCurrent - 1) * perPage + 1
  const endItem = Math.min(safeCurrent * perPage, totalItems)
  const visiblePages = getVisiblePages(safeCurrent, totalPages)

  return (
    <div className="mt-10 pt-6 border-t border-[#E3DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <p className="text-[14px] text-[#57534E] tabular-nums">
        Affichage{' '}
        <span className="font-semibold text-[#1C1917]">
          {startItem}–{endItem}
        </span>{' '}
        sur <span className="font-semibold text-[#1C1917]">{totalItems}</span> {itemLabel}
      </p>

      <nav
        aria-label={`Pagination des ${itemLabel}`}
        className="flex items-center gap-1.5 flex-wrap"
      >
        <button
          type="button"
          onClick={() => onPageChange(safeCurrent - 1)}
          disabled={safeCurrent <= 1}
          aria-label="Page précédente"
          className="inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-3 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] disabled:opacity-40 disabled:pointer-events-none transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
        >
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
          <span className="hidden sm:inline">Précédent</span>
        </button>

        <div className="flex items-center gap-1">
          {visiblePages.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="inline-flex items-center justify-center min-w-[36px] min-h-[44px] text-[14px] text-[#57534E]"
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => {
                  if (entry !== safeCurrent) onPageChange(entry)
                }}
                aria-current={entry === safeCurrent ? 'page' : undefined}
                aria-label={`Page ${entry}`}
                className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-lg border text-[14px] font-semibold tabular-nums transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                  entry === safeCurrent
                    ? 'border-[#C35100] bg-[#C35100] text-white'
                    : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                }`}
              >
                {entry}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(safeCurrent + 1)}
          disabled={safeCurrent >= totalPages}
          aria-label="Page suivante"
          className="inline-flex items-center justify-center gap-1 min-w-[44px] min-h-[44px] px-3 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] disabled:opacity-40 disabled:pointer-events-none transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
        >
          <span className="hidden sm:inline">Suivant</span>
          <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </nav>
    </div>
  )
}

export default PublicPagination
