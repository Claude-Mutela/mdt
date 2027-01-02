import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

interface AdminModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  subtitle?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  returnFocusRef?: React.RefObject<HTMLElement | null>
  children: React.ReactNode
  footer?: React.ReactNode
}

const SIZE_CLASSES: Record<NonNullable<AdminModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function AdminModal({
  isOpen,
  onClose,
  title,
  subtitle,
  size = 'md',
  returnFocusRef,
  children,
  footer,
}: AdminModalProps) {
  const titleId = useId()
  const subtitleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!isOpen) return

    previousFocusRef.current = document.activeElement as HTMLElement | null
    closeBtnRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null)

        if (focusables.length === 0) {
          e.preventDefault()
          return
        }

        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement as HTMLElement | null

        if (e.shiftKey) {
          if (active === first || !active || !panelRef.current.contains(active)) {
            e.preventDefault()
            last.focus()
          }
        } else if (active === last || !active || !panelRef.current.contains(active)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      const target = returnFocusRef?.current ?? previousFocusRef.current
      if (target?.isConnected) {
        target.focus()
      }
    }
  }, [isOpen, returnFocusRef])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 bg-black/75 overscroll-contain [color-scheme:dark]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onCloseRef.current()
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        className={`w-full ${SIZE_CLASSES[size]} max-h-[90dvh] flex flex-col rounded-xl border border-[#2E3442] bg-[#161920] text-[#F4F4F5] overflow-hidden`}
      >
        {/* Header fixe */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732] shrink-0">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[1rem] sm:text-[1.0625rem] font-semibold text-[#F4F4F5] leading-snug text-balance"
            >
              {title}
            </h2>
            {subtitle && (
              <p id={subtitleId} className="mt-0.5 text-[13px] text-[#A1A1AA] leading-snug">
                {subtitle}
              </p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -my-2 -mr-2 rounded-lg text-[#B5BCCB] hover:bg-[#1E232E] hover:text-white cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Corps scrollable */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5">
          {children}
        </div>

        {/* Pied de page optionnel fixe */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-[#222732] bg-[#12151B] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
