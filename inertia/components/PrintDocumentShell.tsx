import { Head } from '@inertiajs/react'
import { Printer, X } from 'lucide-react'
import { useEffect } from 'react'

interface PrintDocumentShellProps {
  headTitle: string
  moduleLabel: string
  filterTitle: string
  printDate: string
  totalLabel: string
  autoPrint?: boolean
  children: React.ReactNode
}

export default function PrintDocumentShell({
  headTitle,
  moduleLabel,
  filterTitle,
  printDate,
  totalLabel,
  autoPrint = true,
  children,
}: PrintDocumentShellProps) {
  useEffect(() => {
    if (!autoPrint) return
    if (
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('preview') === '1'
    ) {
      return
    }
    const timer = setTimeout(() => {
      window.print()
    }, 450)
    return () => clearTimeout(timer)
  }, [autoPrint])

  const handleClose = () => {
    if (window.opener) {
      window.close()
    } else if (window.history.length > 1) {
      window.history.back()
    } else {
      window.location.assign('/admin')
    }
  }

  return (
    <>
      <Head title={`${headTitle} — Impression`} />

      {/* Barre d'aperçu écran uniquement (masquée à l'impression) */}
      <div className="print:hidden sticky top-0 z-20 bg-[#161920] border-b border-[#262B36] text-[#F4F4F5] px-4 sm:px-6 py-3">
        <div className="max-w-[29.7cm] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-[#F4F4F5] truncate">{filterTitle}</p>
            <p className="text-[12px] text-[#A1A1AA]">Aperçu d'impression · Format A4 paysage</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <X size={15} aria-hidden="true" />
              <span>Fermer</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
            >
              <Printer size={15} aria-hidden="true" />
              <span>Imprimer / PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Feuille documentaire */}
      <main className="min-h-screen bg-[#F3F1EC] py-6 px-4 print:bg-white print:p-0 print:min-h-0">
        <article className="bg-white text-[#1C1917] max-w-[29.7cm] mx-auto p-6 sm:p-8 rounded-xl border border-[#E6E0D6] print:max-w-none print:p-0 print:border-0 print:rounded-none">
          {/* En-tête officiel */}
          <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#C35100] pb-4 mb-6 print-avoid-break">
            <div className="flex items-center gap-3.5">
              <img
                src="/log-phila-mdt.webp"
                alt="Logo Phila MDT"
                width={52}
                height={52}
                fetchPriority="high"
                className="h-12 w-12 object-contain shrink-0"
              />
              <div>
                <h1 className="text-[1.125rem] font-bold text-[#1C1917] uppercase tracking-[0.04em] leading-tight">
                  Phila Maison de Témoignages
                </h1>
                <p className="text-[13px] font-semibold text-[#44403C] mt-0.5">{moduleLabel}</p>
                <p className="text-[11px] text-[#57534E]">
                  Av. Zoao n°25, Q/ Matonge, C/ Kalamu, Kinshasa — RD Congo
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-[12px] text-[#44403C]">
              <p className="font-medium text-[#57534E]">Date d'impression</p>
              <p className="font-bold text-[#1C1917] tabular-nums">{printDate}</p>
            </div>
          </header>

          {/* Titre du filtre actif & total */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5 pb-3 border-b border-[#E6E0D6] print-avoid-break">
            <h2 className="text-[1rem] font-bold text-[#1C1917] uppercase tracking-[0.02em]">
              {filterTitle}
            </h2>
            <p className="text-[13px] font-semibold text-[#44403C] tabular-nums">{totalLabel}</p>
          </div>

          {/* Contenu principal (tableau) */}
          <div className="overflow-x-auto print:overflow-visible">{children}</div>

          {/* Pied de page documentaire */}
          <footer className="mt-8 pt-3 border-t border-[#D6CEC2] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] print-avoid-break">
            <span>Document généré par l'administration Phila MDT</span>
            <span>Phila MDT — Document interne confidentiel</span>
          </footer>
        </article>
      </main>

      <style>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm 14mm;
          }

          html,
          body {
            background: #ffffff !important;
            color: #1c1917 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </>
  )
}
