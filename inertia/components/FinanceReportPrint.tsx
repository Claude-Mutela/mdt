import { formatFrenchDate } from '~/utils/media'

/**
 * FinanceReportPrint.tsx
 * Composant dédié à l'impression du rapport financier (A4 paysage).
 * Déclenché via window.print() depuis finances.tsx.
 */

interface Operation {
  id: number
  date: string
  montant: number
  devise: 'USD' | 'CDF' | 'EUR'
  type: 'entrée' | 'sortie'
  categorie: string
  description: string
  moyen_paiement: string
}

interface PrintStats {
  entrees: { USD: number; CDF: number; EUR: number; equivalent: number }
  sorties: { USD: number; CDF: number; EUR: number; equivalent: number }
  solde: { USD: number; CDF: number; EUR: number; equivalent: number }
}

interface FinanceReportPrintProps {
  operations?: Operation[]
  stats: PrintStats
  periodLabel: string
  rates: { CDF: number; EUR: number }
  activeFiltersLabel?: string
}

function fmtAmt(val: number, devise: 'USD' | 'CDF' | 'EUR', signed: boolean = false): string {
  const abs = Math.abs(val).toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const prefix = signed
    ? val < 0
      ? '−\u00A0'
      : val > 0
        ? '+\u00A0'
        : ''
    : val < 0
      ? '−\u00A0'
      : ''
  if (devise === 'USD') return `${prefix}$\u00A0${abs}`
  if (devise === 'EUR') return `${prefix}${abs}\u00A0€`
  return `${prefix}${abs}\u00A0FC`
}

function formatPaymentMethod(raw: string): string {
  if (!raw) return '—'
  const cleaned = raw.replace(/_/g, ' ').trim()
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export default function FinanceReportPrint({
  operations = [],
  stats,
  periodLabel,
  rates,
  activeFiltersLabel,
}: FinanceReportPrintProps) {
  const now = new Date()
  const genDate = formatFrenchDate(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    'long'
  )
  const genAt = `${genDate} à ${String(now.getHours()).padStart(2, '0')}h${String(now.getMinutes()).padStart(2, '0')}`

  return (
    <>
      <style>{`
        #finance-print-root {
          display: none;
        }

        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm 14mm;
          }

          html,
          body {
            height: auto !important;
            overflow: visible !important;
            background: #ffffff !important;
            color: #1c1917 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Masque tout hors du rapport sans conserver la hauteur d'écran (zéro page blanche) */
          body *:not(#finance-print-root):not(#finance-print-root *):not(:has(#finance-print-root)) {
            display: none !important;
          }

          body *:has(#finance-print-root) {
            display: block !important;
            position: static !important;
            width: auto !important;
            height: auto !important;
            min-height: 0 !important;
            max-height: none !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
            border: 0 !important;
          }

          /* Neutralise tout éventuel body * { visibility: hidden } hérité de la page parente */
          #finance-print-root,
          #finance-print-root * {
            visibility: visible !important;
          }

          #finance-print-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            background: #ffffff !important;
            font-family: 'Montserrat', 'Segoe UI', Arial, sans-serif;
            font-size: 9pt;
            color: #1c1917 !important;
            font-variant-numeric: tabular-nums;
          }

          .rpt-header {
            display: flex !important;
            align-items: center;
            justify-content: space-between;
            border-bottom: 2pt solid #c35100;
            padding-bottom: 8pt;
            margin-bottom: 10pt;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .rpt-brand {
            display: flex !important;
            align-items: center;
            gap: 8pt;
          }

          .rpt-logo {
            width: 38pt;
            height: 38pt;
            object-fit: contain;
          }

          .rpt-title {
            font-size: 13pt;
            font-weight: 700;
            color: #1c1917;
            margin: 0;
          }

          .rpt-subtitle {
            font-size: 8pt;
            color: #44403c;
            margin: 2pt 0 0;
          }

          .rpt-period-row {
            margin-top: 4pt;
            display: flex !important;
            flex-wrap: wrap;
            gap: 6pt;
            align-items: center;
          }

          .rpt-period-badge {
            display: inline-block;
            border: 1pt solid #c35100;
            color: #9a3412;
            background: #fdf3ec;
            font-size: 7.5pt;
            font-weight: 700;
            padding: 1.5pt 6pt;
            border-radius: 3pt;
          }

          .rpt-filter-note {
            font-size: 7.5pt;
            color: #44403c;
          }

          .rpt-meta {
            text-align: right;
            font-size: 7.5pt;
            color: #44403c;
            line-height: 1.5;
          }

          .rpt-stats {
            display: flex !important;
            gap: 8pt;
            margin-bottom: 12pt;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .rpt-stat-card {
            flex: 1;
            border: 1pt solid #cbd5e1;
            border-radius: 4pt;
            padding: 7pt 9pt;
            background: #ffffff;
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .rpt-stat-label {
            font-size: 7pt;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.4pt;
            color: #44403c;
            margin-bottom: 3pt;
          }

          .rpt-stat-main {
            font-size: 11.5pt;
            font-weight: 800;
            color: #1c1917;
            margin-bottom: 3pt;
          }

          .rpt-stat-detail {
            font-size: 7pt;
            color: #44403c;
            line-height: 1.55;
          }

          .s-entree { border-left: 3pt solid #15803d; }
          .s-entree .rpt-stat-main { color: #166534; }
          .s-sortie { border-left: 3pt solid #b91c1c; }
          .s-sortie .rpt-stat-main { color: #991b1b; }
          .s-solde { border-left: 3pt solid #1c1917; }
          .s-solde-neg { border-left: 3pt solid #b91c1c; }
          .s-solde-neg .rpt-stat-main { color: #991b1b; }

          .rpt-tbl-title {
            font-size: 9pt;
            font-weight: 700;
            color: #1c1917;
            margin: 0 0 5pt;
            border-left: 3pt solid #c35100;
            padding-left: 6pt;
            break-after: avoid;
            page-break-after: avoid;
          }

          .rpt-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 8pt;
          }

          .rpt-table thead {
            display: table-header-group;
          }

          .rpt-table tbody tr {
            break-inside: avoid;
            page-break-inside: avoid;
          }

          .rpt-table thead tr {
            background: #f5f3ef !important;
          }

          .rpt-table th {
            padding: 5pt 6pt;
            text-align: left;
            font-weight: 700;
            font-size: 7.5pt;
            white-space: nowrap;
            color: #1c1917 !important;
            border: 0.75pt solid #cbd5e1;
          }

          .rpt-table th.r,
          .rpt-table td.r {
            text-align: right;
            white-space: nowrap;
          }

          .rpt-table td {
            padding: 4.5pt 6pt;
            border: 0.5pt solid #cbd5e1;
            color: #1c1917;
            overflow-wrap: break-word;
          }

          .rpt-table tbody tr:nth-child(even) {
            background: #faf8f5 !important;
          }

          .b-e {
            border: 0.75pt solid #15803d;
            background: #f0fdf4;
            color: #166534;
            font-weight: 700;
            padding: 1pt 5pt;
            border-radius: 3pt;
            font-size: 7pt;
          }

          .b-s {
            border: 0.75pt solid #b91c1c;
            background: #fef2f2;
            color: #991b1b;
            font-weight: 700;
            padding: 1pt 5pt;
            border-radius: 3pt;
            font-size: 7pt;
          }

          .m-e { color: #166534; font-weight: 700; }
          .m-s { color: #991b1b; font-weight: 700; }

          .rpt-footer {
            margin-top: 12pt;
            padding-top: 5pt;
            border-top: 0.75pt solid #cbd5e1;
            display: flex !important;
            justify-content: space-between;
            font-size: 7.5pt;
            color: #44403c;
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      <div id="finance-print-root">
        {/* En-tête */}
        <header className="rpt-header">
          <div className="rpt-brand">
            <img
              src="/log-phila-mdt.webp"
              alt="Logo Phila MDT"
              width={50}
              height={50}
              className="rpt-logo"
            />
            <div>
              <h1 className="rpt-title">Rapport financier — Phila MDT</h1>
              <p className="rpt-subtitle">
                Av. Zoao n°25, Q/ Matonge, Kinshasa · Administration financière
              </p>
              <div className="rpt-period-row">
                <span className="rpt-period-badge">Période : {periodLabel}</span>
                {activeFiltersLabel && (
                  <span className="rpt-filter-note">Filtres : {activeFiltersLabel}</span>
                )}
              </div>
            </div>
          </div>

          <div className="rpt-meta">
            <p>Généré le {genAt}</p>
            <p>
              1 $ = {rates.CDF.toLocaleString('fr-FR')} FC · 1 € ={' '}
              {rates.EUR.toLocaleString('fr-FR')} $
            </p>
            <p style={{ fontWeight: 700, color: '#1c1917', marginTop: '2pt' }}>
              {operations.length} opération{operations.length > 1 ? 's' : ''}
            </p>
          </div>
        </header>

        {/* Synthèse KPI */}
        <div className="rpt-stats">
          <div className="rpt-stat-card s-entree">
            <div className="rpt-stat-label">Total entrées (équivalent USD)</div>
            <div className="rpt-stat-main">
              {fmtAmt(Math.abs(stats.entrees.equivalent), 'USD', true)}
            </div>
            <div className="rpt-stat-detail">
              USD : {fmtAmt(stats.entrees.USD, 'USD')} · CDF : {fmtAmt(stats.entrees.CDF, 'CDF')} ·
              EUR : {fmtAmt(stats.entrees.EUR, 'EUR')}
            </div>
          </div>
          <div className="rpt-stat-card s-sortie">
            <div className="rpt-stat-label">Total sorties (équivalent USD)</div>
            <div className="rpt-stat-main">
              {fmtAmt(-Math.abs(stats.sorties.equivalent), 'USD', true)}
            </div>
            <div className="rpt-stat-detail">
              USD : {fmtAmt(stats.sorties.USD, 'USD')} · CDF : {fmtAmt(stats.sorties.CDF, 'CDF')} ·
              EUR : {fmtAmt(stats.sorties.EUR, 'EUR')}
            </div>
          </div>
          <div
            className={`rpt-stat-card ${stats.solde.equivalent >= 0 ? 's-solde' : 's-solde-neg'}`}
          >
            <div className="rpt-stat-label">Solde net (équivalent USD)</div>
            <div className="rpt-stat-main">{fmtAmt(stats.solde.equivalent, 'USD', true)}</div>
            <div className="rpt-stat-detail">
              USD : {fmtAmt(stats.solde.USD, 'USD')} · CDF : {fmtAmt(stats.solde.CDF, 'CDF')} · EUR
              : {fmtAmt(stats.solde.EUR, 'EUR')}
            </div>
          </div>
        </div>

        {/* Tableau détaillé (colonnes = 100%) */}
        <h2 className="rpt-tbl-title">Détail des opérations</h2>
        <table className="rpt-table">
          <thead>
            <tr>
              <th scope="col" style={{ width: '4%' }}>
                #
              </th>
              <th scope="col" style={{ width: '10%' }}>
                Date
              </th>
              <th scope="col" style={{ width: '28%' }}>
                Description
              </th>
              <th scope="col" style={{ width: '15%' }}>
                Catégorie
              </th>
              <th scope="col" style={{ width: '13%' }}>
                Moyen de paiement
              </th>
              <th scope="col" className="r" style={{ width: '15%' }}>
                Montant
              </th>
              <th scope="col" style={{ width: '6%' }}>
                Devise
              </th>
              <th scope="col" style={{ width: '9%' }}>
                Type
              </th>
            </tr>
          </thead>
          <tbody>
            {operations.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  style={{
                    textAlign: 'center',
                    padding: '14pt',
                    color: '#44403c',
                    fontStyle: 'italic',
                  }}
                >
                  Aucune opération enregistrée pour cette période.
                </td>
              </tr>
            ) : (
              operations.map((op, idx) => {
                const signedVal =
                  op.type === 'entrée' ? Math.abs(op.montant) : -Math.abs(op.montant)
                return (
                  <tr key={op.id}>
                    <td style={{ color: '#44403c' }}>{idx + 1}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatFrenchDate(op.date) || op.date || '—'}
                    </td>
                    <td>{op.description || '—'}</td>
                    <td>{op.categorie || '—'}</td>
                    <td>{formatPaymentMethod(op.moyen_paiement)}</td>
                    <td className={`r ${op.type === 'entrée' ? 'm-e' : 'm-s'}`}>
                      {fmtAmt(signedVal, op.devise, true)}
                    </td>
                    <td style={{ fontWeight: 700 }}>{op.devise}</td>
                    <td>
                      <span className={op.type === 'entrée' ? 'b-e' : 'b-s'}>
                        {op.type === 'entrée' ? 'Entrée' : 'Sortie'}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>

        {/* Pied de page documentaire */}
        <footer className="rpt-footer">
          <span>Phila MDT — Document financier confidentiel</span>
          <span>Rapport généré le {genAt}</span>
        </footer>
      </div>
    </>
  )
}
