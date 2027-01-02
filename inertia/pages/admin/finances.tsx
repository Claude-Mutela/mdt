import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import FinanceReportPrint from '../../components/FinanceReportPrint'
import Pagination from '../../components/Pagination'
import { formatFrenchDate } from '~/utils/media'
import {
  AlertCircle,
  Calendar,
  Check,
  Coins,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Printer,
  Scale,
  Search,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'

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

interface FinanceCategory {
  id: number
  name: string
  type: 'entrée' | 'sortie'
}

interface AdminFinancesProps {
  operations: Operation[]
  categories: FinanceCategory[]
  exchangeRates: { CDF: number; EUR: number }
}

type PeriodFilter = 'today' | 'week' | 'month' | 'year' | 'all'
type RptFilter = 'today' | 'week' | 'month-year' | 'year'

const MOIS_FR_LONG = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
]

const DEVISES = ['USD', 'CDF', 'EUR'] as const

const MOYENS_PAIEMENT = [
  { value: 'espèce', label: 'Espèces' },
  { value: 'chèque', label: 'Chèque' },
  { value: 'virement bancaire', label: 'Virement bancaire' },
  { value: 'mobile money', label: 'Mobile Money' },
  { value: 'terminal', label: 'Terminal (TPE)' },
  { value: 'FlexPay', label: 'FlexPay' },
] as const

const MOYEN_LABELS: Record<string, string> = Object.fromEntries(
  MOYENS_PAIEMENT.map((mp) => [mp.value, mp.label])
)

function getLocalIsoToday(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function formatCurrency(val: number, devise: 'USD' | 'CDF' | 'EUR'): string {
  const sign = val < 0 ? '−\u00A0' : ''
  const formatted = Math.abs(val).toLocaleString('fr-FR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })
  if (devise === 'USD') return `${sign}$\u00A0${formatted}`
  if (devise === 'EUR') return `${sign}${formatted}\u00A0€`
  return `${sign}${formatted}\u00A0FC`
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminFinances({
  operations = [],
  categories = [],
  exchangeRates: initialRates = { CDF: 2800, EUR: 1.08 },
}: AdminFinancesProps) {
  const uid = useId()
  const opFormId = `${uid}-operation-form`

  const [search, setSearch] = useState('')
  const [period, setPeriod] = useState<PeriodFilter>('month')
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'tous' | 'entrée' | 'sortie'>('tous')
  const [selectedMoyenFilter, setSelectedMoyenFilter] = useState<string>('tous')
  const [modal, setModal] = useState<
    'encaisser' | 'decaisser' | 'edit' | 'delete' | 'categories' | 'rapport' | null
  >(null)
  const [selectedOp, setSelectedOp] = useState<Operation | null>(null)
  const [isDeletingOp, setIsDeletingOp] = useState(false)

  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 8
  const printTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current)
      }
    }
  }, [])

  // Taux de change journalier (chaînes brutes pendant la saisie décimale)
  const [rateInputs, setRateInputs] = useState({
    CDF: String(initialRates.CDF),
    EUR: String(initialRates.EUR),
  })
  useEffect(() => {
    setRateInputs({
      CDF: String(initialRates.CDF),
      EUR: String(initialRates.EUR),
    })
  }, [initialRates.CDF, initialRates.EUR])

  const rates = useMemo(() => {
    const parsedCdf = Number(rateInputs.CDF.replace(',', '.'))
    const parsedEur = Number(rateInputs.EUR.replace(',', '.'))
    return {
      CDF: Number.isFinite(parsedCdf) && parsedCdf > 0 ? parsedCdf : initialRates.CDF,
      EUR: Number.isFinite(parsedEur) && parsedEur > 0 ? parsedEur : initialRates.EUR,
    }
  }, [rateInputs.CDF, rateInputs.EUR, initialRates.CDF, initialRates.EUR])

  // Rapport PDF
  const [rptFilter, setRptFilter] = useState<RptFilter>('month-year')
  const [rptApplyActiveFilters, setRptApplyActiveFilters] = useState(false)

  const availableYears = useMemo(() => {
    const years = new Set(
      operations
        .map((op) => Number(op.date.split('-')[0]))
        .filter((y) => Number.isFinite(y) && y > 1999)
    )
    return Array.from(years).sort((a, b) => b - a)
  }, [operations])

  const availableYearsKey = availableYears.join(',')
  const currentYear = new Date().getFullYear()
  const [rptYear, setRptYear] = useState<number>(availableYears[0] ?? currentYear)

  const availableMonths = useMemo(() => {
    const months = new Set(
      operations
        .filter((op) => Number(op.date.split('-')[0]) === rptYear)
        .map((op) => Number(op.date.split('-')[1]))
        .filter((m) => m >= 1 && m <= 12)
    )
    return Array.from(months).sort((a, b) => a - b)
  }, [operations, rptYear])

  const [rptMonth, setRptMonth] = useState<number | null>(null)

  useEffect(() => {
    setRptMonth(null)
  }, [rptYear])

  useEffect(() => {
    if (availableYears.length > 0 && !availableYears.includes(rptYear)) {
      setRptYear(availableYears[0])
    }
  }, [availableYearsKey, availableYears, rptYear])

  const operationForm = useForm({
    date: '',
    montant: '',
    devise: 'USD' as 'USD' | 'CDF' | 'EUR',
    type: 'entrée' as 'entrée' | 'sortie',
    financeCategoryId: '' as string | number,
    description: '',
    moyenPaiement: 'espèce' as string,
  })

  const categoryForm = useForm({
    name: '',
    type: 'entrée' as 'entrée' | 'sortie',
  })

  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [editingCategoryName, setEditingCategoryName] = useState('')
  const [editingCategoryError, setEditingCategoryError] = useState<string | null>(null)
  const [updatingCatId, setUpdatingCatId] = useState<number | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null)

  const categoriesEntree = useMemo(
    () => categories.filter((c) => c.type === 'entrée'),
    [categories]
  )
  const categoriesSortie = useMemo(
    () => categories.filter((c) => c.type === 'sortie'),
    [categories]
  )

  const filteredOperations = useMemo(() => {
    const now = new Date()
    const yyyy = now.getFullYear()
    const todayISO = getLocalIsoToday()
    const currentMonth = now.getMonth()
    const q = search.trim().toLowerCase()

    return operations.filter((op) => {
      let matchPeriod = true

      if (period === 'today') {
        matchPeriod = op.date === todayISO
      } else if (period === 'week') {
        const [opY, opM, opD] = op.date.split('-').map(Number)
        const opMidnight = new Date(opY, opM - 1, opD)
        const todayMidnight = new Date(yyyy, now.getMonth(), now.getDate())
        const diffDays = Math.round((todayMidnight.getTime() - opMidnight.getTime()) / 86400000)
        matchPeriod = diffDays >= 0 && diffDays <= 6
      } else if (period === 'month') {
        const [opY, opM] = op.date.split('-').map(Number)
        matchPeriod = opY === yyyy && opM - 1 === currentMonth
      } else if (period === 'year') {
        const [opY] = op.date.split('-').map(Number)
        matchPeriod = opY === yyyy
      }

      const matchSearch =
        !q ||
        (op.description || '').toLowerCase().includes(q) ||
        (op.categorie || '').toLowerCase().includes(q) ||
        String(op.montant).includes(search.trim())

      const matchType = selectedTypeFilter === 'tous' || op.type === selectedTypeFilter
      const matchMoyen = selectedMoyenFilter === 'tous' || op.moyen_paiement === selectedMoyenFilter

      return matchPeriod && matchSearch && matchType && matchMoyen
    })
  }, [operations, period, search, selectedTypeFilter, selectedMoyenFilter])

  const stats = useMemo(() => {
    let entreesUSD = 0
    let entreesCDF = 0
    let entreesEUR = 0
    let sortiesUSD = 0
    let sortiesCDF = 0
    let sortiesEUR = 0

    filteredOperations.forEach((op) => {
      if (op.type === 'entrée') {
        if (op.devise === 'USD') entreesUSD += op.montant
        else if (op.devise === 'CDF') entreesCDF += op.montant
        else if (op.devise === 'EUR') entreesEUR += op.montant
      } else {
        if (op.devise === 'USD') sortiesUSD += op.montant
        else if (op.devise === 'CDF') sortiesCDF += op.montant
        else if (op.devise === 'EUR') sortiesEUR += op.montant
      }
    })

    const totalEntreesEquivalent =
      entreesUSD + (rates.CDF > 0 ? entreesCDF / rates.CDF : 0) + entreesEUR * rates.EUR
    const totalSortiesEquivalent =
      sortiesUSD + (rates.CDF > 0 ? sortiesCDF / rates.CDF : 0) + sortiesEUR * rates.EUR

    return {
      entrees: {
        equivalent: totalEntreesEquivalent,
        USD: entreesUSD,
        CDF: entreesCDF,
        EUR: entreesEUR,
      },
      sorties: {
        equivalent: totalSortiesEquivalent,
        USD: sortiesUSD,
        CDF: sortiesCDF,
        EUR: sortiesEUR,
      },
      solde: {
        equivalent: totalEntreesEquivalent - totalSortiesEquivalent,
        USD: entreesUSD - sortiesUSD,
        CDF: entreesCDF - sortiesCDF,
        EUR: entreesEUR - sortiesEUR,
      },
    }
  }, [filteredOperations, rates])

  const total = filteredOperations.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginatedData = useMemo(() => {
    const start = (safeCurrentPage - 1) * perPage
    return filteredOperations.slice(start, start + perPage)
  }, [filteredOperations, safeCurrentPage])

  const paginationMeta = {
    total,
    perPage,
    currentPage: safeCurrentPage,
    lastPage,
    firstPage: 1,
  }

  function closeModal() {
    setModal(null)
    setSelectedOp(null)
    setEditingCategoryId(null)
    setEditingCategoryName('')
    setEditingCategoryError(null)
    setConfirmDeleteCatId(null)
    operationForm.clearErrors()
    categoryForm.clearErrors()
  }

  function openEncaisser() {
    const defaultCat = categoriesEntree[0]
    operationForm.clearErrors()
    operationForm.setData({
      date: getLocalIsoToday(),
      montant: '',
      devise: 'USD',
      type: 'entrée',
      financeCategoryId: defaultCat ? defaultCat.id : '',
      description: '',
      moyenPaiement: 'espèce',
    })
    setSelectedOp(null)
    setModal('encaisser')
  }

  function openDecaisser() {
    const defaultCat = categoriesSortie[0]
    operationForm.clearErrors()
    operationForm.setData({
      date: getLocalIsoToday(),
      montant: '',
      devise: 'USD',
      type: 'sortie',
      financeCategoryId: defaultCat ? defaultCat.id : '',
      description: '',
      moyenPaiement: 'espèce',
    })
    setSelectedOp(null)
    setModal('decaisser')
  }

  function openEdit(op: Operation) {
    const category = categories.find((c) => c.name === op.categorie && c.type === op.type)
    operationForm.clearErrors()
    operationForm.setData({
      date: op.date ? op.date.split('T')[0] : getLocalIsoToday(),
      montant: String(op.montant),
      devise: op.devise,
      type: op.type,
      financeCategoryId: category ? category.id : '',
      description: op.description,
      moyenPaiement: op.moyen_paiement,
    })
    setSelectedOp(op)
    setModal('edit')
  }

  function openDelete(op: Operation) {
    setSelectedOp(op)
    setModal('delete')
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (operationForm.processing) return
    operationForm.clearErrors()

    const parsedMontant = Number(String(operationForm.data.montant).replace(',', '.'))
    let hasClientError = false
    if (!Number.isFinite(parsedMontant) || parsedMontant <= 0) {
      operationForm.setError('montant', 'Veuillez saisir un montant supérieur à 0.')
      hasClientError = true
    }
    if (!operationForm.data.financeCategoryId) {
      operationForm.setError('financeCategoryId', 'Veuillez sélectionner une nature.')
      hasClientError = true
    }
    if (operationForm.data.description.trim().length < 3) {
      operationForm.setError('description', 'La description doit contenir au moins 3 caractères.')
      hasClientError = true
    }
    if (hasClientError) return

    operationForm.transform((data) => ({
      ...data,
      montant: parsedMontant,
    }))

    if (modal === 'encaisser' || modal === 'decaisser') {
      operationForm.post('/admin/finances/operations', {
        onSuccess: () => {
          closeModal()
          setCurrentPage(1)
        },
      })
    } else if (modal === 'edit' && selectedOp) {
      operationForm.put(`/admin/finances/operations/${selectedOp.id}`, {
        onSuccess: () => closeModal(),
      })
    }
  }

  function handleDelete() {
    if (!selectedOp || isDeletingOp) return
    setIsDeletingOp(true)
    router.delete(`/admin/finances/operations/${selectedOp.id}`, {
      onSuccess: () => {
        closeModal()
        setCurrentPage(1)
      },
      onFinish: () => setIsDeletingOp(false),
    })
  }

  const hasNonDefaultJournalFilters =
    selectedTypeFilter !== 'tous' || selectedMoyenFilter !== 'tous'

  const reportActiveFiltersLabel = useMemo(() => {
    if (!rptApplyActiveFilters || !hasNonDefaultJournalFilters) return undefined
    const parts: string[] = []
    if (selectedTypeFilter !== 'tous') {
      parts.push(selectedTypeFilter === 'entrée' ? 'Entrées uniquement' : 'Sorties uniquement')
    }
    if (selectedMoyenFilter !== 'tous') {
      parts.push(`Moyen : ${MOYEN_LABELS[selectedMoyenFilter] ?? selectedMoyenFilter}`)
    }
    return parts.join(' · ')
  }, [rptApplyActiveFilters, hasNonDefaultJournalFilters, selectedTypeFilter, selectedMoyenFilter])

  const reportOperations = useMemo(() => {
    const now = new Date()
    const yyyy = now.getFullYear()
    const todayStr = getLocalIsoToday()

    return operations.filter((op) => {
      const [opY, opM, opD] = op.date.split('-').map(Number)

      let matchPeriod = true
      if (rptFilter === 'today') {
        matchPeriod = op.date === todayStr
      } else if (rptFilter === 'week') {
        const opMidnight = new Date(opY, opM - 1, opD)
        const todayMidnight = new Date(yyyy, now.getMonth(), now.getDate())
        const diffDays = Math.round((todayMidnight.getTime() - opMidnight.getTime()) / 86400000)
        matchPeriod = diffDays >= 0 && diffDays <= 6
      } else if (rptFilter === 'month-year') {
        matchPeriod = rptMonth === null ? opY === rptYear : opY === rptYear && opM === rptMonth
      } else if (rptFilter === 'year') {
        matchPeriod = opY === rptYear
      }

      if (!matchPeriod) return false

      if (rptApplyActiveFilters) {
        if (selectedTypeFilter !== 'tous' && op.type !== selectedTypeFilter) return false
        if (selectedMoyenFilter !== 'tous' && op.moyen_paiement !== selectedMoyenFilter) {
          return false
        }
      }

      return true
    })
  }, [
    operations,
    rptFilter,
    rptYear,
    rptMonth,
    rptApplyActiveFilters,
    selectedTypeFilter,
    selectedMoyenFilter,
  ])

  const reportStats = useMemo(() => {
    let entreesUSD = 0
    let entreesCDF = 0
    let entreesEUR = 0
    let sortiesUSD = 0
    let sortiesCDF = 0
    let sortiesEUR = 0

    reportOperations.forEach((op) => {
      if (op.type === 'entrée') {
        if (op.devise === 'USD') entreesUSD += op.montant
        else if (op.devise === 'CDF') entreesCDF += op.montant
        else entreesEUR += op.montant
      } else {
        if (op.devise === 'USD') sortiesUSD += op.montant
        else if (op.devise === 'CDF') sortiesCDF += op.montant
        else sortiesEUR += op.montant
      }
    })

    const totE = entreesUSD + (rates.CDF > 0 ? entreesCDF / rates.CDF : 0) + entreesEUR * rates.EUR
    const totS = sortiesUSD + (rates.CDF > 0 ? sortiesCDF / rates.CDF : 0) + sortiesEUR * rates.EUR
    return {
      entrees: { USD: entreesUSD, CDF: entreesCDF, EUR: entreesEUR, equivalent: totE },
      sorties: { USD: sortiesUSD, CDF: sortiesCDF, EUR: sortiesEUR, equivalent: totS },
      solde: {
        USD: entreesUSD - sortiesUSD,
        CDF: entreesCDF - sortiesCDF,
        EUR: entreesEUR - sortiesEUR,
        equivalent: totE - totS,
      },
    }
  }, [reportOperations, rates])

  const reportPeriodLabel = useMemo(() => {
    const now = new Date()
    if (rptFilter === 'today') {
      return `${String(now.getDate()).padStart(2, '0')} ${MOIS_FR_LONG[now.getMonth()]} ${now.getFullYear()}`
    }
    if (rptFilter === 'week') return '7 derniers jours'
    if (rptFilter === 'month-year') {
      if (rptMonth === null) return `Toute l'année ${rptYear}`
      return `${MOIS_FR_LONG[rptMonth - 1]} ${rptYear}`
    }
    return `Année ${rptYear}`
  }, [rptFilter, rptYear, rptMonth])

  function launchPrint() {
    setModal(null)
    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current)
    }
    printTimerRef.current = window.setTimeout(() => {
      printTimerRef.current = null
      window.print()
    }, 150)
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault()
    if (categoryForm.processing || categoryForm.data.name.trim().length < 2) return
    categoryForm.post('/admin/finances/categories', {
      preserveScroll: true,
      onSuccess: () => {
        categoryForm.reset('name')
        categoryForm.clearErrors()
      },
    })
  }

  function startEditingCategory(id: number, currentName: string) {
    setConfirmDeleteCatId(null)
    setEditingCategoryError(null)
    setEditingCategoryId(id)
    setEditingCategoryName(currentName)
  }

  function cancelEditingCategory() {
    setEditingCategoryId(null)
    setEditingCategoryName('')
    setEditingCategoryError(null)
  }

  function handleUpdateCategory(id: number, type: 'entrée' | 'sortie') {
    if (updatingCatId !== null) return
    const nameTrimmed = editingCategoryName.trim()
    if (nameTrimmed.length < 2) {
      setEditingCategoryError('Le nom doit contenir au moins 2 caractères.')
      return
    }
    setEditingCategoryError(null)
    setUpdatingCatId(id)
    router.put(
      `/admin/finances/categories/${id}`,
      { name: nameTrimmed, type },
      {
        preserveScroll: true,
        onSuccess: () => cancelEditingCategory(),
        onError: (errs) =>
          setEditingCategoryError(errs.name || 'Impossible de renommer cette nature.'),
        onFinish: () => setUpdatingCatId(null),
      }
    )
  }

  function confirmDeleteCategory(id: number) {
    if (deletingCatId !== null) return
    setDeletingCatId(id)
    router.delete(`/admin/finances/categories/${id}`, {
      preserveScroll: true,
      onFinish: () => {
        setDeletingCatId(null)
        setConfirmDeleteCatId(null)
      },
    })
  }

  function commitExchangeRates() {
    const cdf = Number(rateInputs.CDF.replace(',', '.'))
    const eur = Number(rateInputs.EUR.replace(',', '.'))
    if (!Number.isFinite(cdf) || !Number.isFinite(eur) || cdf <= 0 || eur <= 0) {
      setRateInputs({
        CDF: String(initialRates.CDF),
        EUR: String(initialRates.EUR),
      })
      return
    }
    setRateInputs({ CDF: String(cdf), EUR: String(eur) })
    if (cdf === initialRates.CDF && eur === initialRates.EUR) return
    router.post('/admin/finances/rates', { CDF: cdf, EUR: eur }, { preserveScroll: true })
  }

  const hasActiveFilters = Boolean(
    search || selectedTypeFilter !== 'tous' || selectedMoyenFilter !== 'tous'
  )

  return (
    <>
      <Head title="Finances — Admin Phila MDT" />
      <style>{`
        .rate-input::-webkit-outer-spin-button,
        .rate-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .rate-input {
          -moz-appearance: textfield;
        }
      `}</style>

      <AdminLayout title="Gestion des finances">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre de pilotage : période, taux & rapport PDF ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Période d'analyse"
                className="inline-flex flex-wrap items-center rounded-lg border border-[#2E3442] bg-[#0F1115] p-1 gap-1"
              >
                {(
                  [
                    { id: 'today', label: "Aujourd'hui" },
                    { id: 'week', label: 'Semaine' },
                    { id: 'month', label: 'Mois' },
                    { id: 'year', label: 'Année' },
                    { id: 'all', label: 'Tout' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={period === p.id}
                    onClick={() => {
                      setPeriod(p.id)
                      setCurrentPage(1)
                    }}
                    className={`min-h-[36px] px-3 rounded-md text-[13px] font-medium cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                      period === p.id
                        ? 'bg-[#C35100] text-white font-semibold'
                        : 'text-[#B5BCCB] hover:text-white hover:bg-[#1E232E]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Taux journalier */}
              <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[#2E3442] bg-[#0F1115] px-3 py-1.5 text-[12px] text-[#D4D4D8]">
                <span className="inline-flex items-center gap-1.5 text-[#A1A1AA] font-medium">
                  <Coins size={13} aria-hidden="true" className="text-[#FDBA74]" />
                  <span>Taux du jour</span>
                </span>

                <label htmlFor={`${uid}-rate-cdf`} className="inline-flex items-center gap-1.5">
                  <span className="text-[#A1A1AA]">1 $ =</span>
                  <input
                    id={`${uid}-rate-cdf`}
                    name="rateCDF"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="any"
                    value={rateInputs.CDF}
                    onChange={(e) => setRateInputs((prev) => ({ ...prev, CDF: e.target.value }))}
                    onBlur={commitExchangeRates}
                    className="rate-input w-20 min-h-[32px] rounded-md border border-[#2E3442] bg-[#161920] px-2 text-center text-[13px] font-semibold text-[#F4F4F5] tabular-nums focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                  />
                  <span className="text-[#A1A1AA]">FC</span>
                </label>

                <label htmlFor={`${uid}-rate-eur`} className="inline-flex items-center gap-1.5">
                  <span className="text-[#A1A1AA]">1 € =</span>
                  <input
                    id={`${uid}-rate-eur`}
                    name="rateEUR"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    step="any"
                    value={rateInputs.EUR}
                    onChange={(e) => setRateInputs((prev) => ({ ...prev, EUR: e.target.value }))}
                    onBlur={commitExchangeRates}
                    className="rate-input w-16 min-h-[32px] rounded-md border border-[#2E3442] bg-[#161920] px-2 text-center text-[13px] font-semibold text-[#F4F4F5] tabular-nums focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                  />
                  <span className="text-[#A1A1AA]">$</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => setModal('rapport')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Rapport PDF</span>
              </button>
            </div>
          </div>

          {/* ── Synthèse KPI (sobre, tabular-nums, sans halos flous) ── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Entrées */}
            <div className="rounded-xl border border-[#262B36] border-l-2 border-l-[#16A34A] bg-[#161920] p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#A1A1AA]">Total entrées</span>
                <TrendingUp size={16} aria-hidden="true" className="text-[#86EFAC]" />
              </div>
              <div>
                <p className="text-[26px] font-semibold text-[#86EFAC] tabular-nums leading-tight">
                  + {formatCurrency(Math.round(stats.entrees.equivalent), 'USD')}
                </p>
                <p className="text-[12px] text-[#A1A1AA] mt-0.5">Équivalent converti en USD</p>
              </div>
              <div className="pt-3 border-t border-[#222732] flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-[#A1A1AA] tabular-nums">
                <span>
                  USD :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.entrees.USD, 'USD')}
                  </strong>
                </span>
                <span>
                  CDF :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.entrees.CDF, 'CDF')}
                  </strong>
                </span>
                <span>
                  EUR :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.entrees.EUR, 'EUR')}
                  </strong>
                </span>
              </div>
            </div>

            {/* Sorties */}
            <div className="rounded-xl border border-[#262B36] border-l-2 border-l-[#DC2626] bg-[#161920] p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#A1A1AA]">Total sorties</span>
                <TrendingDown size={16} aria-hidden="true" className="text-[#FCA5A5]" />
              </div>
              <div>
                <p className="text-[26px] font-semibold text-[#FCA5A5] tabular-nums leading-tight">
                  − {formatCurrency(Math.round(stats.sorties.equivalent), 'USD')}
                </p>
                <p className="text-[12px] text-[#A1A1AA] mt-0.5">Équivalent converti en USD</p>
              </div>
              <div className="pt-3 border-t border-[#222732] flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-[#A1A1AA] tabular-nums">
                <span>
                  USD :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.sorties.USD, 'USD')}
                  </strong>
                </span>
                <span>
                  CDF :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.sorties.CDF, 'CDF')}
                  </strong>
                </span>
                <span>
                  EUR :{' '}
                  <strong className="font-medium text-[#F4F4F5]">
                    {formatCurrency(stats.sorties.EUR, 'EUR')}
                  </strong>
                </span>
              </div>
            </div>

            {/* Solde net */}
            <div
              className={`rounded-xl border border-[#262B36] border-l-2 bg-[#161920] p-5 flex flex-col justify-between gap-3 ${
                stats.solde.equivalent >= 0 ? 'border-l-[#C35100]' : 'border-l-[#DC2626]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium text-[#A1A1AA]">Solde net</span>
                <Scale
                  size={16}
                  aria-hidden="true"
                  className={stats.solde.equivalent >= 0 ? 'text-[#FDBA74]' : 'text-[#FCA5A5]'}
                />
              </div>
              <div>
                <p
                  className={`text-[26px] font-semibold tabular-nums leading-tight ${
                    stats.solde.equivalent >= 0 ? 'text-[#F4F4F5]' : 'text-[#FCA5A5]'
                  }`}
                >
                  {formatCurrency(Math.round(stats.solde.equivalent), 'USD')}
                </p>
                <p className="text-[12px] text-[#A1A1AA] mt-0.5">Solde équivalent en USD</p>
              </div>
              <div className="pt-3 border-t border-[#222732] flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-[#A1A1AA] tabular-nums">
                <span>
                  USD :{' '}
                  <strong
                    className={`font-medium ${stats.solde.USD >= 0 ? 'text-[#F4F4F5]' : 'text-[#FCA5A5]'}`}
                  >
                    {formatCurrency(stats.solde.USD, 'USD')}
                  </strong>
                </span>
                <span>
                  CDF :{' '}
                  <strong
                    className={`font-medium ${stats.solde.CDF >= 0 ? 'text-[#F4F4F5]' : 'text-[#FCA5A5]'}`}
                  >
                    {formatCurrency(stats.solde.CDF, 'CDF')}
                  </strong>
                </span>
                <span>
                  EUR :{' '}
                  <strong
                    className={`font-medium ${stats.solde.EUR >= 0 ? 'text-[#F4F4F5]' : 'text-[#FCA5A5]'}`}
                  >
                    {formatCurrency(stats.solde.EUR, 'EUR')}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          {/* ── Barre filtres journal & actions Encaisser / Décaisser ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B93A7] pointer-events-none"
                />
                <input
                  id={`${uid}-search`}
                  type="search"
                  name="finance-search"
                  autoComplete="off"
                  aria-label="Rechercher une opération par description, catégorie ou montant"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Rechercher par motif, nature ou montant…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <div
                role="group"
                aria-label="Filtrer par flux"
                className="inline-flex items-center rounded-lg border border-[#2E3442] bg-[#0F1115] p-1 gap-1"
              >
                {(
                  [
                    { id: 'tous', label: 'Tous' },
                    { id: 'entrée', label: 'Entrées' },
                    { id: 'sortie', label: 'Sorties' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selectedTypeFilter === t.id}
                    onClick={() => {
                      setSelectedTypeFilter(t.id)
                      setCurrentPage(1)
                    }}
                    className={`min-h-[36px] px-3 rounded-md text-[13px] font-medium cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                      selectedTypeFilter === t.id
                        ? 'bg-[#1E232E] text-white font-semibold'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <select
                id={`${uid}-moyen-filter`}
                name="moyenFilter"
                aria-label="Filtrer par moyen de paiement"
                value={selectedMoyenFilter}
                onChange={(e) => {
                  setSelectedMoyenFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les moyens de paiement
                </option>
                {MOYENS_PAIEMENT.map((mp) => (
                  <option key={mp.value} value={mp.value} className="bg-[#0F1115] text-[#F4F4F5]">
                    {mp.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setSelectedTypeFilter('tous')
                    setSelectedMoyenFilter('tous')
                    setCurrentPage(1)
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Réinitialiser</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  categoryForm.reset()
                  categoryForm.clearErrors()
                  cancelEditingCategory()
                  setConfirmDeleteCatId(null)
                  setModal('categories')
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Tag size={15} aria-hidden="true" />
                <span>Natures</span>
              </button>

              <button
                type="button"
                onClick={openDecaisser}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-[#DC2626]/40 bg-[#DC2626]/12 text-[13px] font-semibold text-[#FCA5A5] hover:bg-[#DC2626] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                <Minus size={15} aria-hidden="true" />
                <span>Décaisser</span>
              </button>

              <button
                type="button"
                onClick={openEncaisser}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Encaisser</span>
              </button>
            </div>
          </div>

          {/* ── Tableau : Journal des opérations ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <Coins size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Journal des opérations</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({total} opération{total > 1 ? 's' : ''})
                </span>
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222732] bg-[#12151B]">
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Date
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Désignation / Motif
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Flux
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Nature
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Moyen
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-right text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Montant
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-right text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222732]">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-[14px] text-[#A1A1AA]">
                        Aucune opération enregistrée pour cette sélection.
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((op) => (
                      <tr key={op.id} className="hover:bg-[#1E232E]/60 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5 text-[13px] text-[#D4D4D8] tabular-nums whitespace-nowrap">
                          {formatFrenchDate(op.date) || op.date}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 max-w-[260px]">
                          <span
                            title={op.description}
                            className="text-[14px] font-medium text-[#F4F4F5] block truncate"
                          >
                            {op.description || '—'}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[12px] font-medium ${
                              op.type === 'entrée'
                                ? 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]'
                                : 'border-[#DC2626]/35 bg-[#DC2626]/12 text-[#FCA5A5]'
                            }`}
                          >
                            {op.type === 'entrée' ? 'Entrée' : 'Sortie'}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-[13px] text-[#D4D4D8] whitespace-nowrap">
                          {op.categorie}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md border border-[#2E3442] bg-[#1E232E] text-[12px] font-medium text-[#D4D4D8]">
                            {MOYEN_LABELS[op.moyen_paiement] ?? op.moyen_paiement}
                          </span>
                        </td>
                        <td
                          className={`px-4 sm:px-6 py-3.5 text-right text-[14px] font-semibold tabular-nums whitespace-nowrap ${
                            op.type === 'entrée' ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                          }`}
                        >
                          {op.type === 'entrée' ? '+' : '−'} {formatCurrency(op.montant, op.devise)}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(op)}
                              aria-label={`Modifier l'opération ${op.description}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(op)}
                              aria-label={`Supprimer l'opération ${op.description}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {lastPage > 1 && <Pagination meta={paginationMeta} onPageChange={setCurrentPage} />}
          </div>
        </div>

        {/* ── Modale : Encaisser / Décaisser / Modifier ── */}
        <AdminModal
          isOpen={modal === 'encaisser' || modal === 'decaisser' || modal === 'edit'}
          onClose={() => !operationForm.processing && closeModal()}
          title={
            modal === 'encaisser'
              ? "Encaisser un flux d'entrée"
              : modal === 'decaisser'
                ? 'Décaisser un flux de sortie'
                : "Modifier l'opération"
          }
          subtitle="Renseignez la date, le montant, la devise et la nature comptable."
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="submit"
                form={opFormId}
                disabled={operationForm.processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {operationForm.processing ? (
                  <>
                    <Loader2
                      size={15}
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                    />
                    <span>Enregistrement…</span>
                  </>
                ) : (
                  <>
                    <Check size={15} aria-hidden="true" />
                    <span>{modal === 'edit' ? 'Enregistrer' : "Confirmer l'opération"}</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <form id={opFormId} onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-op-date`}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  <Calendar size={13} aria-hidden="true" className="text-[#A1A1AA]" />
                  <span>
                    Date{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </span>
                </label>
                <input
                  id={`${uid}-op-date`}
                  name="date"
                  type="date"
                  required
                  value={operationForm.data.date}
                  onChange={(e) => operationForm.setData('date', e.target.value)}
                  aria-invalid={Boolean(operationForm.errors.date)}
                  aria-describedby={operationForm.errors.date ? `${uid}-op-date-err` : undefined}
                  className={`${getFieldClass(operationForm.errors.date)} cursor-pointer`}
                />
                {operationForm.errors.date && (
                  <p
                    id={`${uid}-op-date-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{operationForm.errors.date}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-op-montant`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Montant{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-op-montant`}
                  name="montant"
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  required
                  placeholder="Ex. 500…"
                  value={operationForm.data.montant}
                  onChange={(e) => {
                    operationForm.setData('montant', e.target.value)
                    if (operationForm.errors.montant) operationForm.clearErrors('montant')
                  }}
                  aria-invalid={Boolean(operationForm.errors.montant)}
                  aria-describedby={
                    operationForm.errors.montant ? `${uid}-op-montant-err` : undefined
                  }
                  className={`${getFieldClass(operationForm.errors.montant)} font-semibold tabular-nums`}
                />
                {operationForm.errors.montant && (
                  <p
                    id={`${uid}-op-montant-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{operationForm.errors.montant}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-op-devise`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Devise
                </label>
                <select
                  id={`${uid}-op-devise`}
                  name="devise"
                  value={operationForm.data.devise}
                  onChange={(e) =>
                    operationForm.setData('devise', e.target.value as 'USD' | 'CDF' | 'EUR')
                  }
                  aria-invalid={Boolean(operationForm.errors.devise)}
                  aria-describedby={
                    operationForm.errors.devise ? `${uid}-op-devise-err` : undefined
                  }
                  className={`${getFieldClass(operationForm.errors.devise)} cursor-pointer`}
                >
                  {DEVISES.map((dev) => (
                    <option key={dev} value={dev} className="bg-[#0F1115] text-[#F4F4F5]">
                      {dev}
                    </option>
                  ))}
                </select>
                {operationForm.errors.devise && (
                  <p
                    id={`${uid}-op-devise-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {operationForm.errors.devise}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-op-moyen`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Moyen
                </label>
                <select
                  id={`${uid}-op-moyen`}
                  name="moyenPaiement"
                  value={operationForm.data.moyenPaiement}
                  onChange={(e) => operationForm.setData('moyenPaiement', e.target.value)}
                  aria-invalid={Boolean(operationForm.errors.moyenPaiement)}
                  aria-describedby={
                    operationForm.errors.moyenPaiement ? `${uid}-op-moyen-err` : undefined
                  }
                  className={`${getFieldClass(operationForm.errors.moyenPaiement)} cursor-pointer`}
                >
                  {MOYENS_PAIEMENT.map((mp) => (
                    <option key={mp.value} value={mp.value} className="bg-[#0F1115] text-[#F4F4F5]">
                      {mp.label}
                    </option>
                  ))}
                </select>
                {operationForm.errors.moyenPaiement && (
                  <p
                    id={`${uid}-op-moyen-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {operationForm.errors.moyenPaiement}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-op-cat`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Nature{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-op-cat`}
                  name="financeCategoryId"
                  value={operationForm.data.financeCategoryId}
                  onChange={(e) => {
                    operationForm.setData(
                      'financeCategoryId',
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                    if (operationForm.errors.financeCategoryId) {
                      operationForm.clearErrors('financeCategoryId')
                    }
                  }}
                  aria-invalid={Boolean(operationForm.errors.financeCategoryId)}
                  aria-describedby={
                    operationForm.errors.financeCategoryId ? `${uid}-op-cat-err` : undefined
                  }
                  className={`${getFieldClass(operationForm.errors.financeCategoryId)} cursor-pointer`}
                >
                  <option value="" className="bg-[#0F1115] text-[#A1A1AA]">
                    Sélectionner
                  </option>
                  {(operationForm.data.type === 'entrée' ? categoriesEntree : categoriesSortie).map(
                    (cat) => (
                      <option key={cat.id} value={cat.id} className="bg-[#0F1115] text-[#F4F4F5]">
                        {cat.name}
                      </option>
                    )
                  )}
                </select>
                {operationForm.errors.financeCategoryId && (
                  <p
                    id={`${uid}-op-cat-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {operationForm.errors.financeCategoryId}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-op-desc`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Description / Motif{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <textarea
                id={`${uid}-op-desc`}
                name="description"
                rows={3}
                required
                minLength={3}
                maxLength={1000}
                placeholder="Indiquez le motif précis de l'opération (3 caractères minimum)…"
                value={operationForm.data.description}
                onChange={(e) => {
                  operationForm.setData('description', e.target.value)
                  if (operationForm.errors.description) operationForm.clearErrors('description')
                }}
                aria-invalid={Boolean(operationForm.errors.description)}
                aria-describedby={
                  operationForm.errors.description ? `${uid}-op-desc-err` : undefined
                }
                className={`w-full rounded-lg border bg-[#0F1115] px-3.5 py-2.5 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] resize-none transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                  operationForm.errors.description
                    ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
                    : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
                }`}
              />
              {operationForm.errors.description && (
                <p
                  id={`${uid}-op-desc-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{operationForm.errors.description}</span>
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Suppression opération ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selectedOp)}
          onClose={() => !isDeletingOp && closeModal()}
          title="Supprimer l'opération"
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={closeModal}
                disabled={isDeletingOp}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeletingOp}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeletingOp ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selectedOp && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment supprimer cette opération de{' '}
              <strong className="font-semibold text-[#F4F4F5] tabular-nums">
                {formatCurrency(selectedOp.montant, selectedOp.devise)}
              </strong>{' '}
              ({selectedOp.categorie}) ? Cette action est irréversible.
            </p>
          )}
        </AdminModal>

        {/* ── Modale : Natures d'opérations (Catégories) ── */}
        <AdminModal
          isOpen={modal === 'categories'}
          onClose={() =>
            !categoryForm.processing &&
            deletingCatId === null &&
            updatingCatId === null &&
            closeModal()
          }
          title="Natures d'opérations"
          subtitle="Gérez les catégories d'entrées et de sorties comptables."
          size="lg"
        >
          <div className="space-y-6">
            {editingCategoryError && (
              <p
                id={`${uid}-edit-fcat-err`}
                role="alert"
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{editingCategoryError}</span>
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(
                [
                  {
                    type: 'entrée' as const,
                    heading: "Natures d'entrées",
                    items: categoriesEntree,
                    accent: 'text-[#86EFAC]',
                  },
                  {
                    type: 'sortie' as const,
                    heading: 'Natures de sorties',
                    items: categoriesSortie,
                    accent: 'text-[#FCA5A5]',
                  },
                ] as const
              ).map((group) => (
                <div key={group.type} className="space-y-2.5">
                  <h3
                    className={`text-[13px] font-semibold flex items-center gap-1.5 pb-2 border-b border-[#222732] ${group.accent}`}
                  >
                    {group.type === 'entrée' ? (
                      <TrendingUp size={14} aria-hidden="true" />
                    ) : (
                      <TrendingDown size={14} aria-hidden="true" />
                    )}
                    <span>{group.heading}</span>
                  </h3>

                  <div className="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
                    {group.items.length === 0 ? (
                      <p className="text-[13px] text-[#A1A1AA] italic py-2">
                        Aucune nature configurée.
                      </p>
                    ) : (
                      group.items.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#262B36] bg-[#0F1115] px-3 py-2 min-h-[44px]"
                        >
                          {editingCategoryId === cat.id ? (
                            <div className="flex items-center gap-1.5 flex-1">
                              <label htmlFor={`${uid}-edit-fcat-${cat.id}`} className="sr-only">
                                Renommer {cat.name}
                              </label>
                              <input
                                id={`${uid}-edit-fcat-${cat.id}`}
                                ref={(el) => {
                                  if (el && document.activeElement !== el) el.focus()
                                }}
                                type="text"
                                autoComplete="off"
                                disabled={updatingCatId === cat.id}
                                minLength={2}
                                maxLength={100}
                                value={editingCategoryName}
                                onChange={(e) => {
                                  setEditingCategoryName(e.target.value)
                                  if (editingCategoryError) setEditingCategoryError(null)
                                }}
                                aria-invalid={Boolean(editingCategoryError)}
                                aria-describedby={
                                  editingCategoryError ? `${uid}-edit-fcat-err` : undefined
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault()
                                    handleUpdateCategory(cat.id, group.type)
                                  }
                                  if (e.key === 'Escape') {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    if (updatingCatId === null) cancelEditingCategory()
                                  }
                                }}
                                className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-md border border-[#E06514] bg-[#161920] text-[13px] text-[#F4F4F5] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateCategory(cat.id, group.type)}
                                disabled={updatingCatId === cat.id}
                                aria-label="Enregistrer le nouveau nom"
                                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[34px] lg:min-h-[34px] rounded-lg text-[#86EFAC] hover:bg-[#16A34A]/12 disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
                              >
                                {updatingCatId === cat.id ? (
                                  <Loader2
                                    size={14}
                                    aria-hidden="true"
                                    className="animate-spin motion-reduce:animate-none"
                                  />
                                ) : (
                                  <Check size={14} aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingCategory}
                                disabled={updatingCatId === cat.id}
                                aria-label="Annuler la modification"
                                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[34px] lg:min-h-[34px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                              >
                                <X size={14} aria-hidden="true" />
                              </button>
                            </div>
                          ) : confirmDeleteCatId === cat.id ? (
                            <div className="flex items-center justify-between gap-2 flex-1">
                              <span className="text-[12px] text-[#FCA5A5] truncate">
                                Supprimer « {cat.name} » ?
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => confirmDeleteCategory(cat.id)}
                                  disabled={deletingCatId === cat.id}
                                  className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md bg-[#DC2626] text-white text-[12px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                                >
                                  {deletingCatId === cat.id ? '…' : 'Oui'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(null)}
                                  disabled={deletingCatId === cat.id}
                                  className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md border border-[#2E3442] text-[#D4D4D8] text-[12px] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                                >
                                  Non
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <span className="text-[13px] font-medium text-[#F4F4F5] truncate">
                                {cat.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditingCategory(cat.id, cat.name)}
                                  aria-label={`Renommer ${cat.name}`}
                                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[34px] lg:min-h-[34px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                                >
                                  <Pencil size={13} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCatId(cat.id)}
                                  aria-label={`Supprimer ${cat.name}`}
                                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[34px] lg:min-h-[34px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Création d'une nouvelle nature */}
            <form
              onSubmit={handleAddCategory}
              className="rounded-xl border border-[#262B36] bg-[#0F1115] p-4 space-y-3"
            >
              <h4 className="text-[13px] font-semibold text-[#F4F4F5]">
                Créer une nouvelle nature
              </h4>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1 min-w-0">
                  <label htmlFor={`${uid}-new-fcat`} className="sr-only">
                    Nom de la nouvelle nature
                  </label>
                  <input
                    id={`${uid}-new-fcat`}
                    name="categoryName"
                    type="text"
                    autoComplete="off"
                    required
                    minLength={2}
                    maxLength={100}
                    placeholder="Ex. Offrandes spéciales, Fournitures…"
                    value={categoryForm.data.name}
                    onChange={(e) => categoryForm.setData('name', e.target.value)}
                    aria-invalid={Boolean(categoryForm.errors.name)}
                    aria-describedby={categoryForm.errors.name ? `${uid}-new-fcat-err` : undefined}
                    className={getFieldClass(categoryForm.errors.name)}
                  />
                  {categoryForm.errors.name && (
                    <p
                      id={`${uid}-new-fcat-err`}
                      role="alert"
                      className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      {categoryForm.errors.name}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 shrink-0">
                  <label htmlFor={`${uid}-new-fcat-type`} className="sr-only">
                    Flux de la nature
                  </label>
                  <select
                    id={`${uid}-new-fcat-type`}
                    name="categoryType"
                    value={categoryForm.data.type}
                    onChange={(e) =>
                      categoryForm.setData('type', e.target.value as 'entrée' | 'sortie')
                    }
                    className={`${getFieldClass()} cursor-pointer`}
                  >
                    <option value="entrée" className="bg-[#0F1115] text-[#F4F4F5]">
                      Entrée (Revenu)
                    </option>
                    <option value="sortie" className="bg-[#0F1115] text-[#F4F4F5]">
                      Sortie (Dépense)
                    </option>
                  </select>

                  <button
                    type="submit"
                    disabled={categoryForm.processing || categoryForm.data.name.trim().length < 2}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                  >
                    <Plus size={15} aria-hidden="true" />
                    <span>Ajouter</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </AdminModal>

        {/* ── Modale : Configuration du rapport PDF ── */}
        <AdminModal
          isOpen={modal === 'rapport'}
          onClose={closeModal}
          title="Générer un rapport PDF"
          subtitle="Sélectionnez la période à inclure dans l'état A4 paysage."
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={closeModal}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={launchPrint}
                disabled={reportOperations.length === 0}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Imprimer / PDF</span>
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-rpt-period`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Type de période
              </label>
              <select
                id={`${uid}-rpt-period`}
                value={rptFilter}
                onChange={(e) => setRptFilter(e.target.value as RptFilter)}
                className={`${getFieldClass()} cursor-pointer`}
              >
                <option value="today" className="bg-[#0F1115] text-[#F4F4F5]">
                  Aujourd'hui
                </option>
                <option value="week" className="bg-[#0F1115] text-[#F4F4F5]">
                  7 derniers jours
                </option>
                <option value="month-year" className="bg-[#0F1115] text-[#F4F4F5]">
                  Mois / Année
                </option>
                <option value="year" className="bg-[#0F1115] text-[#F4F4F5]">
                  Année entière
                </option>
              </select>
            </div>

            {(rptFilter === 'month-year' || rptFilter === 'year') && (
              <div>
                <label
                  htmlFor={`${uid}-rpt-year`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Année
                </label>
                {availableYears.length === 0 ? (
                  <p className="text-[13px] text-[#A1A1AA] italic">Aucune opération en base.</p>
                ) : (
                  <select
                    id={`${uid}-rpt-year`}
                    value={rptYear}
                    onChange={(e) => setRptYear(Number(e.target.value))}
                    className={`${getFieldClass()} cursor-pointer`}
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr} className="bg-[#0F1115] text-[#F4F4F5]">
                        {yr}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {rptFilter === 'month-year' && (
              <div>
                <label
                  htmlFor={`${uid}-rpt-month`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Mois
                </label>
                {availableMonths.length === 0 ? (
                  <p className="text-[13px] text-[#A1A1AA] italic">
                    Aucune opération pour {rptYear}.
                  </p>
                ) : (
                  <select
                    id={`${uid}-rpt-month`}
                    value={rptMonth ?? ''}
                    onChange={(e) =>
                      setRptMonth(e.target.value === '' ? null : Number(e.target.value))
                    }
                    className={`${getFieldClass()} cursor-pointer`}
                  >
                    <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                      Toute l'année {rptYear}
                    </option>
                    {availableMonths.map((m) => (
                      <option key={m} value={m} className="bg-[#0F1115] text-[#F4F4F5]">
                        {MOIS_FR_LONG[m - 1]} {rptYear}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {hasNonDefaultJournalFilters && (
              <label className="flex items-start gap-2.5 rounded-lg border border-[#2E3442] bg-[#0F1115] p-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rptApplyActiveFilters}
                  onChange={(e) => setRptApplyActiveFilters(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#C35100] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F1115]"
                />
                <span className="text-[13px] text-[#D4D4D8] leading-snug">
                  Appliquer les filtres actifs du journal (flux / moyen de paiement)
                </span>
              </label>
            )}

            <div className="rounded-lg border border-[#262B36] bg-[#0F1115] p-3.5 space-y-1">
              <p className="text-[12px] font-medium text-[#A1A1AA]">Aperçu du rapport</p>
              <p className="text-[14px] font-semibold text-[#F4F4F5]">{reportPeriodLabel}</p>
              <p className="text-[12px] text-[#A1A1AA] tabular-nums">
                {reportOperations.length} opération{reportOperations.length > 1 ? 's' : ''} ·{' '}
                <span className="text-[#86EFAC]">
                  Entrées : {formatCurrency(Math.round(reportStats.entrees.equivalent), 'USD')}
                </span>{' '}
                ·{' '}
                <span className="text-[#FCA5A5]">
                  Sorties : {formatCurrency(Math.round(reportStats.sorties.equivalent), 'USD')}
                </span>
              </p>
            </div>
          </div>
        </AdminModal>
      </AdminLayout>

      {/* ── Composant dédié à l'impression A4 paysage ── */}
      <FinanceReportPrint
        operations={reportOperations}
        stats={reportStats}
        periodLabel={reportPeriodLabel}
        rates={rates}
        activeFiltersLabel={reportActiveFiltersLabel}
      />
    </>
  )
}
