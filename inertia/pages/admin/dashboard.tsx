import { useState } from 'react'
import { Head, Link } from '@inertiajs/react'
import AdminLayout from '../../layouts/admin'
import CloudinaryImage from '../../components/CloudinaryImage'
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Church,
  Coins,
  Plus,
  Ticket,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react'

const MONTHS = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc']

interface DashboardStat {
  label: string
  value: string
  delta: string
}

interface RecentMember {
  nom: string
  ministere: string
  date: string
  statut: string
  coverImg?: string | null
}

interface UpcomingEvent {
  titre: string
  date: string
  statut: string
}

interface AdminDashboardProps {
  stats?: DashboardStat[]
  recentMembers?: RecentMember[]
  upcomingEvents?: UpcomingEvent[]
  monthlyBars?: number[]
  annualGrowthStr?: string
  currentYear?: number
  allYearsData?: Record<number, number[]>
  availableYears?: number[]
}

const STAT_META: Record<
  string,
  {
    icon: typeof Users
    href: string
    group: 'Communauté' | 'Trésorerie'
    order: number
    isFinancial?: boolean
  }
> = {
  'Membres actifs': { icon: Users, href: '/admin/membres', group: 'Communauté', order: 1 },
  'Nouveaux venus': {
    icon: UserPlus,
    href: '/admin/nouveaux-venus',
    group: 'Communauté',
    order: 2,
  },
  'Événements à venir': { icon: Ticket, href: '/admin/evenements', group: 'Communauté', order: 3 },
  'Ministères actifs': { icon: Church, href: '/admin/ministeres', group: 'Communauté', order: 4 },
  'Solde Net (USD)': {
    icon: Coins,
    href: '/admin/finances',
    group: 'Trésorerie',
    order: 5,
    isFinancial: true,
  },
  'Solde Net (CDF)': {
    icon: Coins,
    href: '/admin/finances',
    group: 'Trésorerie',
    order: 6,
    isFinancial: true,
  },
}

const HIDDEN_STAT_LABELS = new Set(['Cultes ce mois', 'Médias publiés', 'Photos galerie'])

/** Sépare un montant formaté ("12 500 $" ou "1 250 000 FC") en nombre + unité pour éviter toute coupure */
function splitValueAndUnit(raw: string): { numberPart: string; unitPart: string | null } {
  const trimmed = raw.trim()
  const match = trimmed.match(/^(.*?)\s*(\$|FC|USD|CDF|EUR)$/i)
  if (!match) return { numberPart: trimmed, unitPart: null }
  return { numberPart: match[1].trim(), unitPart: match[2].toUpperCase() }
}

function isZeroValue(raw: string): boolean {
  const digitsOnly = raw.replace(/[^0-9]/g, '')
  return digitsOnly.length > 0 && Number(digitsOnly) === 0
}

function getKpiTrend(
  value: string,
  delta: string,
  isFinancial?: boolean
): {
  kind: 'up' | 'down' | 'neutral'
  text: string
} {
  const cleanDelta = delta.trim()
  if (cleanDelta.startsWith('+')) {
    return { kind: 'up', text: `${cleanDelta} ce mois` }
  }
  if (/^[-−]/.test(cleanDelta)) {
    return { kind: 'down', text: `${cleanDelta} ce mois` }
  }
  if (isFinancial) {
    return { kind: 'neutral', text: 'Solde net cumulé' }
  }
  if (isZeroValue(value)) {
    return { kind: 'neutral', text: 'Aucune activité ce mois' }
  }
  return { kind: 'neutral', text: 'Inchangé ce mois' }
}

export default function AdminDashboard({
  stats = [],
  recentMembers = [],
  upcomingEvents = [],
  monthlyBars = [],
  annualGrowthStr = 'stable annuel',
  currentYear = new Date().getFullYear(),
  allYearsData = {},
  availableYears = [],
}: AdminDashboardProps) {
  const years = availableYears.length > 0 ? availableYears : [currentYear]
  const [selectedYear, setSelectedYear] = useState<number>(currentYear)

  const barsForYear: number[] = allYearsData[selectedYear] ?? monthlyBars
  const normalizedBars = Array.from({ length: 12 }, (_, idx) => Number(barsForYear[idx] ?? 0))
  const yearTotal = normalizedBars.reduce((sum, val) => sum + val, 0)
  const rawMaxBar = Math.max(...normalizedBars, 0)
  // Plafond pair pour que l'axe médian (50 %) soit un entier exact sans distorsion d'échelle
  const axisMax = rawMaxBar <= 1 ? 1 : rawMaxBar % 2 === 0 ? rawMaxBar : rawMaxBar + 1
  const midScale = axisMax >= 2 ? axisMax / 2 : null

  // Tri explicite par groupe fonctionnel (Communauté puis Trésorerie)
  const visibleStats = stats
    .filter((s) => !HIDDEN_STAT_LABELS.has(s.label))
    .map((s) => {
      const meta = STAT_META[s.label] ?? {
        icon: Users,
        href: '/admin',
        group: 'Communauté' as const,
        order: 99,
      }
      return { ...s, ...meta }
    })
    .sort((a, b) => a.order - b.order)

  // Badge croissance annuelle cohérent avec l'année sélectionnée
  const computeGrowthBadge = (): string | null => {
    if (yearTotal === 0) return null
    if (selectedYear === currentYear) {
      return annualGrowthStr.trim()
    }
    const prevYearBars = allYearsData[selectedYear - 1]
    if (!prevYearBars) return null
    const prevTotal = prevYearBars.reduce((sum, v) => sum + Number(v ?? 0), 0)
    if (prevTotal <= 0) return null
    const pct = Math.round(((yearTotal - prevTotal) / prevTotal) * 100)
    if (pct > 0) return `+${pct}% vs ${selectedYear - 1}`
    if (pct < 0) return `${pct}% vs ${selectedYear - 1}`
    return `stable vs ${selectedYear - 1}`
  }

  const growthBadge = computeGrowthBadge()
  const isPositiveAnnual = Boolean(growthBadge?.startsWith('+'))
  const isNegativeAnnual = Boolean(growthBadge && /^[-−]/.test(growthBadge))

  return (
    <>
      <Head title="Dashboard — Admin Phila MDT" />
      <AdminLayout title="Dashboard">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* ── 1. Grille KPI (3 colonnes desktop, 2 tablette, 1 mobile — zéro troncature) ── */}
          <section aria-label="Indicateurs clés">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleStats.map(({ label, value, delta, icon: Icon, href, group, isFinancial }) => {
                const { numberPart, unitPart } = splitValueAndUnit(value)
                const trend = getKpiTrend(value, delta, isFinancial)
                const isNegativeBalance = isFinancial && /^[-−]/.test(numberPart)

                return (
                  <Link
                    key={label}
                    href={href}
                    className="group flex flex-col justify-between gap-4 rounded-xl border border-[#262B36] bg-[#161920] p-5 hover:border-[#C35100]/60 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1115]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1115] text-[#A1A1AA] group-hover:border-[#C35100]/40 group-hover:text-[#FDBA74] transition-colors"
                        >
                          <Icon size={16} />
                        </span>
                        <span className="text-[13px] font-medium text-[#B5BCCB] truncate">
                          {label}
                        </span>
                      </div>
                      <ArrowUpRight
                        size={15}
                        aria-hidden="true"
                        className="shrink-0 text-[#71717A] group-hover:text-[#FDBA74] transition-colors"
                      />
                    </div>

                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span
                        className={`text-[1.625rem] sm:text-[1.75rem] font-bold leading-none tracking-[-0.02em] tabular-nums ${
                          isNegativeBalance ? 'text-[#FCA5A5]' : 'text-[#F4F4F5]'
                        }`}
                      >
                        {numberPart}
                      </span>
                      {unitPart && (
                        <span className="text-[14px] font-semibold text-[#A1A1AA] tabular-nums shrink-0">
                          {unitPart}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#222732] text-[12px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {trend.kind === 'up' && (
                          <>
                            <TrendingUp
                              size={13}
                              aria-hidden="true"
                              className="text-[#4ADE80] shrink-0"
                            />
                            <span className="font-medium text-[#4ADE80] tabular-nums truncate">
                              {trend.text}
                            </span>
                          </>
                        )}
                        {trend.kind === 'down' && (
                          <>
                            <TrendingDown
                              size={13}
                              aria-hidden="true"
                              className="text-[#F87171] shrink-0"
                            />
                            <span className="font-medium text-[#F87171] tabular-nums truncate">
                              {trend.text}
                            </span>
                          </>
                        )}
                        {trend.kind === 'neutral' && (
                          <span className="text-[#A1A1AA] truncate">{trend.text}</span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-[#8B93A7] shrink-0">
                        {group}
                      </span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>

          {/* ── 2. Croissance annuelle & Prochains événements ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Graphique mensuel des nouveaux venus */}
            <section className="lg:col-span-8 flex flex-col rounded-xl border border-[#262B36] bg-[#161920] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-[#222732]">
                <div className="space-y-1">
                  <h2 className="text-[1rem] font-semibold text-[#F4F4F5]">
                    Croissance des nouveaux venus
                  </h2>
                  <p className="text-[13px] text-[#A1A1AA] tabular-nums">
                    Répartition mensuelle · {selectedYear}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <label htmlFor="dashboard-year-select" className="sr-only">
                      Filtrer par année
                    </label>
                    <select
                      id="dashboard-year-select"
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(Number(e.target.value))}
                      className="appearance-none min-h-[44px] sm:min-h-[38px] pl-3.5 pr-9 rounded-lg border border-[#4B5563] bg-[#0F1115] text-[13px] font-semibold text-[#F4F4F5] tabular-nums cursor-pointer touch-manipulation [color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                    >
                      {years.map((y) => (
                        <option key={y} value={y} className="bg-[#0F1115] text-[#F4F4F5]">
                          {y}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]"
                    />
                  </div>

                  {growthBadge && (
                    <span
                      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[12px] font-medium tabular-nums whitespace-nowrap ${
                        isPositiveAnnual
                          ? 'border-[#166534] bg-[#052E16]/70 text-[#4ADE80]'
                          : isNegativeAnnual
                            ? 'border-[#991B1B] bg-[#450A0A]/70 text-[#FCA5A5]'
                            : 'border-[#2E3442] bg-[#0F1115] text-[#D4D4D8]'
                      }`}
                    >
                      {growthBadge}
                    </span>
                  )}
                </div>
              </div>

              {yearTotal === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1115] text-[#A1A1AA]">
                    <UserPlus size={18} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-[#F4F4F5]">
                      Aucun nouveau venu enregistré en {selectedYear}
                    </p>
                    <p className="text-[13px] text-[#A1A1AA] max-w-sm">
                      Les barres mensuelles apparaîtront automatiquement dès le premier
                      enregistrement.
                    </p>
                  </div>
                  <Link
                    href="/admin/nouveaux-venus"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Enregistrer un nouveau venu</span>
                  </Link>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-end pt-8">
                  {/* Accessible summary list for screen readers */}
                  <ul className="sr-only">
                    {normalizedBars.map((val, idx) => (
                      <li key={MONTHS[idx]}>
                        {MONTHS[idx]} {selectedYear} : {val} nouveau{val > 1 ? 'x' : ''} venu
                        {val > 1 ? 's' : ''}
                      </li>
                    ))}
                  </ul>

                  {/* Visual bar graph: exact 0-based scale, labels positioned outside bar height */}
                  <div aria-hidden="true" className="flex gap-3">
                    {/* Y-axis scale ticks (exact 0 / 50% / 100%) */}
                    <div className="flex flex-col justify-between h-40 text-right text-[11px] text-[#8B93A7] tabular-nums select-none w-7 shrink-0 leading-none">
                      <span>{axisMax}</span>
                      <span>{midScale ?? ''}</span>
                      <span>0</span>
                    </div>

                    {/* Plot area */}
                    <div className="relative flex-1 min-w-0">
                      {/* Muted horizontal reference lines */}
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 flex flex-col justify-between">
                        <div className="border-t border-[#222732]" />
                        <div className="border-t border-dashed border-[#222732]" />
                        <div className="border-t border-[#2E3442]" />
                      </div>

                      <div className="relative flex items-end gap-1.5 sm:gap-2 h-40">
                        {normalizedBars.map((val, idx) => {
                          const heightPct = val > 0 ? (val / axisMax) * 100 : 0
                          return (
                            <div
                              key={MONTHS[idx]}
                              title={`${MONTHS[idx]} ${selectedYear} : ${val} nouveau${val > 1 ? 'x' : ''} venu${val > 1 ? 's' : ''}`}
                              className="relative flex-1 flex items-end justify-center h-full group"
                            >
                              {val > 0 && (
                                <span
                                  className="absolute left-1/2 -translate-x-1/2 text-[11px] font-semibold text-[#D4D4D8] tabular-nums leading-none pointer-events-none"
                                  style={{ bottom: `calc(${heightPct}% + 5px)` }}
                                >
                                  {val}
                                </span>
                              )}
                              <div
                                className={`w-full max-w-[32px] rounded-t-sm transition-colors ${
                                  val > 0
                                    ? 'min-h-[2px] bg-[#C35100] group-hover:bg-[#E06514]'
                                    : 'bg-transparent'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                          )
                        })}
                      </div>

                      {/* Month labels */}
                      <div className="flex gap-1.5 sm:gap-2 mt-2">
                        {MONTHS.map((m) => (
                          <span
                            key={m}
                            className="flex-1 text-center text-[11px] sm:text-[12px] text-[#A1A1AA]"
                          >
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-[#222732] flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <span className="text-[#A1A1AA]">
                  Total {selectedYear} :{' '}
                  <strong className="font-semibold text-[#F4F4F5] tabular-nums">
                    {yearTotal.toLocaleString('fr-FR')} nouveau{yearTotal > 1 ? 'x' : ''} venu
                    {yearTotal > 1 ? 's' : ''}
                  </strong>
                </span>
                <Link
                  href="/admin/nouveaux-venus"
                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] text-[13px] font-medium text-[#FDBA74] hover:text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] rounded-sm"
                >
                  <span>Voir la liste</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* Prochains événements */}
            <section className="lg:col-span-4 flex flex-col rounded-xl border border-[#262B36] bg-[#161920] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#222732]">
                <h2 className="text-[1rem] font-semibold text-[#F4F4F5]">Prochains événements</h2>
                <Link
                  href="/admin/evenements"
                  className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] text-[13px] font-medium text-[#FDBA74] hover:text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] rounded-sm"
                >
                  <span>Gérer</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {upcomingEvents.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-8 px-3 text-center space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1115] text-[#A1A1AA]">
                    <CalendarDays size={18} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[14px] font-semibold text-[#F4F4F5]">
                      Aucun événement planifié
                    </p>
                    <p className="text-[13px] text-[#A1A1AA]">
                      Les prochains temps forts de l'église apparaîtront ici.
                    </p>
                  </div>
                  <Link
                    href="/admin/evenements"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Planifier un événement</span>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#222732] mt-2">
                  {upcomingEvents.map((ev, idx) => (
                    <li
                      key={`${ev.titre}-${ev.date}-${idx}`}
                      className="py-3 first:pt-2 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#262B36] bg-[#0F1115] text-[#FDBA74]"
                        >
                          <CalendarDays size={15} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[14px] font-medium text-[#F4F4F5] truncate">
                            {ev.titre}
                          </p>
                          <p className="text-[12px] text-[#A1A1AA] tabular-nums">{ev.date}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* ── 3. Derniers membres inscrits ── */}
          <section className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3 border-b border-[#222732]">
              <h2 className="text-[1rem] font-semibold text-[#F4F4F5]">
                Derniers membres inscrits
              </h2>
              <Link
                href="/admin/membres"
                className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] text-[13px] font-medium text-[#FDBA74] hover:text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] rounded-sm"
              >
                <span>Voir tout</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {recentMembers.length === 0 ? (
              <div className="py-10 px-6 text-center space-y-3">
                <p className="text-[14px] font-semibold text-[#F4F4F5]">
                  Aucun membre enregistré pour le moment
                </p>
                <p className="text-[13px] text-[#A1A1AA]">
                  Ajoutez un premier membre pour alimenter l'annuaire de la communauté.
                </p>
                <Link
                  href="/admin/membres"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-[#4B5563] bg-[#0F1115] text-[13px] font-semibold text-[#F4F4F5] hover:border-[#C35100]/60 hover:text-[#FDBA74] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>Ajouter un membre</span>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[14px]">
                  <thead>
                    <tr className="border-b border-[#222732] bg-[#12151B]">
                      <th
                        scope="col"
                        className="text-left text-[#A1A1AA] font-semibold px-5 sm:px-6 py-3 text-[12px] uppercase tracking-[0.06em]"
                      >
                        Nom
                      </th>
                      <th
                        scope="col"
                        className="text-left text-[#A1A1AA] font-semibold px-5 sm:px-6 py-3 text-[12px] uppercase tracking-[0.06em]"
                      >
                        Ministère
                      </th>
                      <th
                        scope="col"
                        className="text-left text-[#A1A1AA] font-semibold px-5 sm:px-6 py-3 text-[12px] uppercase tracking-[0.06em]"
                      >
                        Date d'inscription
                      </th>
                      <th
                        scope="col"
                        className="text-left text-[#A1A1AA] font-semibold px-5 sm:px-6 py-3 text-[12px] uppercase tracking-[0.06em]"
                      >
                        Statut
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#222732]">
                    {recentMembers.map((m, idx) => (
                      <tr
                        key={`${m.nom}-${m.date}-${idx}`}
                        className="hover:bg-[#1B1F29] transition-colors"
                      >
                        <td className="px-5 sm:px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            {m.coverImg ? (
                              <CloudinaryImage
                                src={m.coverImg}
                                width={64}
                                height={64}
                                alt={m.nom}
                                className="w-8 h-8 rounded-full object-cover border border-[#2E3442] shrink-0"
                              />
                            ) : (
                              <div
                                aria-hidden="true"
                                className="w-8 h-8 rounded-full bg-[#C35100]/20 border border-[#C35100]/35 flex items-center justify-center text-[#FDBA74] text-[12px] font-bold shrink-0"
                              >
                                {m.nom ? m.nom.trim().charAt(0).toUpperCase() : '?'}
                              </div>
                            )}
                            <span className="font-medium text-[#F4F4F5] whitespace-nowrap">
                              {m.nom}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 sm:px-6 py-3.5 text-[#B5BCCB] whitespace-nowrap">
                          {m.ministere}
                        </td>
                        <td className="px-5 sm:px-6 py-3.5 text-[#A1A1AA] tabular-nums whitespace-nowrap">
                          {m.date}
                        </td>
                        <td className="px-5 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[12px] font-medium ${
                              m.statut === 'Actif'
                                ? 'border-[#166534] bg-[#052E16]/70 text-[#4ADE80]'
                                : 'border-[#2E3442] bg-[#0F1115] text-[#A1A1AA]'
                            }`}
                          >
                            {m.statut}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </AdminLayout>
    </>
  )
}
