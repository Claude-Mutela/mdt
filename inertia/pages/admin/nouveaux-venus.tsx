import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import { formatFrenchDate } from '~/utils/media'
import {
  AlertCircle,
  Check,
  HeartPulse,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react'

interface Newcomer {
  id: number
  date: string
  lastname: string
  firstname: string
  gender: 'M' | 'F'
  phone: string | null
  email: string | null
  profession: string | null
  maritalStatus: string | null
  city: string | null
  address: string | null
  heardAbout: string
  comeBack: boolean
  baptized: boolean
  spiritualFollowup: boolean
  receiveJesus: boolean
  joinCell: boolean
  serve: boolean
  suggestions: string | null
  createdAt: string
}

interface Props {
  newcomers: {
    data: Newcomer[]
    meta: any
    links?: any[]
  }
  availableYears: number[]
  filters: {
    search: string | null
    month: string | null
    year: string | null
  }
}

const MONTHS = [
  { value: '1', label: 'Janvier' },
  { value: '2', label: 'Février' },
  { value: '3', label: 'Mars' },
  { value: '4', label: 'Avril' },
  { value: '5', label: 'Mai' },
  { value: '6', label: 'Juin' },
  { value: '7', label: 'Juillet' },
  { value: '8', label: 'Août' },
  { value: '9', label: 'Septembre' },
  { value: '10', label: 'Octobre' },
  { value: '11', label: 'Novembre' },
  { value: '12', label: 'Décembre' },
]

const HEARD_ABOUT_OPTIONS = [
  { value: 'invitation', label: 'Invitation par un proche' },
  { value: 'evangelisation', label: "Action d'évangélisation" },
  { value: 'reseaux_sociaux', label: 'Réseaux sociaux' },
  { value: 'famille_philadelphie', label: 'Famille Philadelphie' },
  { value: 'autre', label: 'Autre' },
]

function getTodayLocalIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function parseIsoYearMonth(raw?: string | null): { year: number; month: number } | null {
  if (!raw) return null
  const match = raw.trim().match(/^(\d{4})-(\d{2})/)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]) }
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminNewcomers({ newcomers, availableYears = [], filters }: Props) {
  const uid = useId()
  const formId = `${uid}-newcomer-form`

  const [search, setSearch] = useState(filters?.search || '')
  const [month, setMonth] = useState(filters?.month || '')
  const [year, setYear] = useState(filters?.year || '')
  const isMounted = useRef(false)

  const [printModalOpen, setPrintModalOpen] = useState(false)
  const [printPeriodType, setPrintPeriodType] = useState<'all' | 'year' | 'month-year'>('all')
  const currentYear = new Date().getFullYear()
  const [printYear, setPrintYear] = useState<number>(availableYears[0] ?? currentYear)
  const [printMonth, setPrintMonth] = useState<number | string>('')

  const newcomersList = newcomers?.data || []
  const totalCount = newcomers?.meta?.total ?? newcomersList.length

  const printAvailableMonths = useMemo(() => {
    const months = new Set<number>()
    for (const n of newcomersList) {
      const parsed = parseIsoYearMonth(n.date)
      if (parsed && parsed.year === printYear && parsed.month >= 1 && parsed.month <= 12) {
        months.add(parsed.month)
      }
    }
    return Array.from(months).sort((a, b) => a - b)
  }, [newcomersList, printYear])

  useEffect(() => {
    setPrintMonth('')
  }, [printYear])

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true
      return
    }

    const timeoutId = setTimeout(() => {
      router.get(
        '/admin/nouveaux-venus',
        { search, month, year },
        {
          preserveState: true,
          replace: true,
        }
      )
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [search, month, year])

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selectedNewcomer, setSelectedNewcomer] = useState<Newcomer | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const form = useForm({
    date: getTodayLocalIso(),
    lastname: '',
    firstname: '',
    gender: 'M' as 'M' | 'F',
    phone: '',
    email: '',
    profession: '',
    maritalStatus: 'célibataire',
    city: 'Kinshasa',
    address: '',
    heardAbout: 'invitation',
    comeBack: false,
    baptized: false,
    spiritualFollowup: false,
    receiveJesus: false,
    joinCell: false,
    serve: false,
    suggestions: '',
  })

  const handleReset = () => {
    setSearch('')
    setMonth('')
    setYear('')
  }

  function closeModal() {
    setModal(null)
    setSelectedNewcomer(null)
    form.clearErrors()
  }

  function openAdd() {
    form.reset()
    form.clearErrors()
    form.setData({
      date: getTodayLocalIso(),
      lastname: '',
      firstname: '',
      gender: 'M',
      phone: '',
      email: '',
      profession: '',
      maritalStatus: 'célibataire',
      city: 'Kinshasa',
      address: '',
      heardAbout: 'invitation',
      comeBack: false,
      baptized: false,
      spiritualFollowup: false,
      receiveJesus: false,
      joinCell: false,
      serve: false,
      suggestions: '',
    })
    setSelectedNewcomer(null)
    setModal('add')
  }

  function openEdit(nv: Newcomer) {
    form.reset()
    form.clearErrors()
    form.setData({
      date: nv.date ? nv.date.split('T')[0] : getTodayLocalIso(),
      lastname: nv.lastname,
      firstname: nv.firstname,
      gender: nv.gender,
      phone: nv.phone || '',
      email: nv.email || '',
      profession: nv.profession || '',
      maritalStatus: nv.maritalStatus || 'célibataire',
      city: nv.city || 'Kinshasa',
      address: nv.address || '',
      heardAbout: nv.heardAbout,
      comeBack: Boolean(nv.comeBack),
      baptized: Boolean(nv.baptized),
      spiritualFollowup: Boolean(nv.spiritualFollowup),
      receiveJesus: Boolean(nv.receiveJesus),
      joinCell: Boolean(nv.joinCell),
      serve: Boolean(nv.serve),
      suggestions: nv.suggestions || '',
    })
    setSelectedNewcomer(nv)
    setModal('edit')
  }

  function openDelete(nv: Newcomer) {
    setSelectedNewcomer(nv)
    setModal('delete')
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (form.processing) return
    if (modal === 'add') {
      form.post('/admin/newcomers', {
        onSuccess: () => closeModal(),
      })
    } else if (modal === 'edit' && selectedNewcomer) {
      form.put(`/admin/newcomers/${selectedNewcomer.id}`, {
        onSuccess: () => closeModal(),
      })
    }
  }

  function handleDelete() {
    if (!selectedNewcomer || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/newcomers/${selectedNewcomer.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  const launchPrint = () => {
    setPrintModalOpen(false)
    let url = '/admin/nouveaux-venus/print'
    const params = new URLSearchParams()

    if (search) params.append('search', search)
    if (printPeriodType === 'year') {
      params.append('year', String(printYear))
    } else if (printPeriodType === 'month-year') {
      params.append('year', String(printYear))
      if (printMonth !== '') {
        params.append('month', String(printMonth))
      }
    }

    const queryStr = params.toString()
    if (queryStr) {
      url += `?${queryStr}`
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const getHeardAboutLabel = (value: string) => {
    return HEARD_ABOUT_OPTIONS.find((opt) => opt.value === value)?.label || value || '—'
  }

  return (
    <>
      <Head title="Nouveaux venus — Admin Phila MDT" />

      <AdminLayout title="Gestion des nouveaux venus">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'outils & filtres ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B93A7] pointer-events-none"
                />
                <input
                  type="search"
                  name="newcomer-search"
                  autoComplete="off"
                  aria-label="Rechercher un nouveau venu"
                  placeholder="Rechercher par nom, téléphone ou e-mail…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                aria-label="Filtrer par mois"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les mois
                </option>
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value} className="bg-[#0F1115] text-[#F4F4F5]">
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrer par année"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                  Toutes les années
                </option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-[#0F1115] text-[#F4F4F5]">
                    {yr}
                  </option>
                ))}
              </select>

              {(search || month || year) && (
                <button
                  type="button"
                  onClick={handleReset}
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
                onClick={() => setPrintModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Imprimer</span>
              </button>

              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Ajouter un nouveau venu</span>
              </button>
            </div>
          </div>

          {/* ── Tableau ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <UserPlus size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Fiches d'accueil</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({totalCount})
                </span>
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222732] bg-[#12151B]">
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Date d'arrivée
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Nom complet
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Genre
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Contact
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Profession / État civil
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Origine
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Décisions &amp; intégration
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-5 py-3.5 text-right text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222732]">
                  {newcomersList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-[14px] text-[#A1A1AA]">
                        Aucun nouveau venu trouvé pour les critères sélectionnés.
                      </td>
                    </tr>
                  ) : (
                    newcomersList.map((nv) => {
                      const displayName = `${nv.lastname || ''} ${nv.firstname || ''}`.trim()
                      const decisions: Array<{ label: string; highlight?: boolean }> = []
                      if (nv.receiveJesus) decisions.push({ label: 'Reçu Jésus', highlight: true })
                      if (nv.baptized) decisions.push({ label: 'Baptisé(e)' })
                      if (nv.spiritualFollowup) decisions.push({ label: 'Suivi spirituel' })
                      if (nv.joinCell) decisions.push({ label: 'Cellule' })
                      if (nv.serve) decisions.push({ label: 'Servir' })
                      if (nv.comeBack) decisions.push({ label: 'Revenir' })

                      return (
                        <tr key={nv.id} className="hover:bg-[#1E232E]/60 transition-colors">
                          <td className="px-4 sm:px-5 py-3.5 text-[13px] text-[#D4D4D8] tabular-nums whitespace-nowrap">
                            {formatFrenchDate(nv.date) || '—'}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-[14px] font-medium text-[#F4F4F5] whitespace-nowrap">
                            {displayName}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-[13px] text-[#D4D4D8] whitespace-nowrap">
                            {nv.gender === 'M' ? 'Homme' : nv.gender === 'F' ? 'Femme' : '—'}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 whitespace-nowrap">
                            <div className="text-[13px] font-medium text-[#F4F4F5] tabular-nums">
                              {nv.phone || '—'}
                            </div>
                            {nv.email && (
                              <div className="text-[12px] text-[#A1A1AA]">{nv.email}</div>
                            )}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5">
                            <div className="text-[13px] text-[#D4D4D8] capitalize">
                              {nv.profession || '—'}
                            </div>
                            <div className="text-[12px] text-[#A1A1AA] capitalize">
                              {nv.maritalStatus || '—'}
                            </div>
                          </td>
                          <td
                            className="px-4 sm:px-5 py-3.5 text-[13px] text-[#B5BCCB] max-w-[180px] truncate"
                            title={getHeardAboutLabel(nv.heardAbout)}
                          >
                            {getHeardAboutLabel(nv.heardAbout)}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5">
                            {decisions.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {decisions.map((d) => (
                                  <span
                                    key={d.label}
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${
                                      d.highlight
                                        ? 'border-[#C35100]/40 bg-[#C35100]/12 text-[#FDBA74]'
                                        : 'border-[#2E3442] bg-[#1E232E] text-[#D4D4D8]'
                                    }`}
                                  >
                                    {d.label}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[12px] text-[#8B93A7] italic">Aucune</span>
                            )}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(nv)}
                                aria-label={`Modifier ${displayName}`}
                                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                              >
                                <Pencil size={15} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openDelete(nv)}
                                aria-label={`Supprimer ${displayName}`}
                                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                              >
                                <Trash2 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            <Pagination meta={newcomers?.meta} links={newcomers?.links} />
          </div>
        </div>

        {/* ── Modale Ajout / Modification ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={closeModal}
          title={modal === 'add' ? 'Ajouter un nouveau venu' : 'Modifier la fiche de nouveau venu'}
          subtitle="Renseignez les coordonnées et les étapes d'intégration souhaitées."
          size="lg"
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
                form={formId}
                disabled={form.processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151B]"
              >
                {form.processing ? (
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
                    <span>Enregistrer</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <form id={formId} onSubmit={submit} className="space-y-6">
            {/* Section 1 : Identité */}
            <div className="space-y-4">
              <h3 className="text-[13px] font-semibold text-[#FDBA74] flex items-center gap-2 pb-2 border-b border-[#222732]">
                <User size={14} aria-hidden="true" />
                <span>Informations personnelles</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor={`${uid}-date`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Date d'arrivée{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </label>
                  <input
                    id={`${uid}-date`}
                    name="date"
                    type="date"
                    value={form.data.date}
                    onChange={(e) => form.setData('date', e.target.value)}
                    aria-invalid={Boolean(form.errors.date)}
                    aria-describedby={form.errors.date ? `${uid}-date-err` : undefined}
                    className={`${getFieldClass(form.errors.date)} cursor-pointer`}
                    required
                  />
                  {form.errors.date && (
                    <p
                      id={`${uid}-date-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.date}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-lastname`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Nom{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </label>
                  <input
                    id={`${uid}-lastname`}
                    name="lastname"
                    type="text"
                    autoComplete="family-name"
                    value={form.data.lastname}
                    onChange={(e) => form.setData('lastname', e.target.value)}
                    aria-invalid={Boolean(form.errors.lastname)}
                    aria-describedby={form.errors.lastname ? `${uid}-lastname-err` : undefined}
                    placeholder="Ex. Kabanga…"
                    className={getFieldClass(form.errors.lastname)}
                    required
                  />
                  {form.errors.lastname && (
                    <p
                      id={`${uid}-lastname-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.lastname}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-firstname`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Prénom{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </label>
                  <input
                    id={`${uid}-firstname`}
                    name="firstname"
                    type="text"
                    autoComplete="given-name"
                    value={form.data.firstname}
                    onChange={(e) => form.setData('firstname', e.target.value)}
                    aria-invalid={Boolean(form.errors.firstname)}
                    aria-describedby={form.errors.firstname ? `${uid}-firstname-err` : undefined}
                    placeholder="Ex. Jonathan…"
                    className={getFieldClass(form.errors.firstname)}
                    required
                  />
                  {form.errors.firstname && (
                    <p
                      id={`${uid}-firstname-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.firstname}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor={`${uid}-gender`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Genre{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </label>
                  <select
                    id={`${uid}-gender`}
                    name="gender"
                    value={form.data.gender}
                    onChange={(e) => form.setData('gender', e.target.value as 'M' | 'F')}
                    aria-invalid={Boolean(form.errors.gender)}
                    aria-describedby={form.errors.gender ? `${uid}-gender-err` : undefined}
                    className={`${getFieldClass(form.errors.gender)} cursor-pointer`}
                  >
                    <option value="M" className="bg-[#0F1115] text-[#F4F4F5]">
                      Homme
                    </option>
                    <option value="F" className="bg-[#0F1115] text-[#F4F4F5]">
                      Femme
                    </option>
                  </select>
                  {form.errors.gender && (
                    <p
                      id={`${uid}-gender-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.gender}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-profession`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Profession
                  </label>
                  <input
                    id={`${uid}-profession`}
                    name="profession"
                    type="text"
                    value={form.data.profession}
                    onChange={(e) => form.setData('profession', e.target.value)}
                    aria-invalid={Boolean(form.errors.profession)}
                    aria-describedby={form.errors.profession ? `${uid}-profession-err` : undefined}
                    placeholder="Ex. Informaticien, étudiant…"
                    className={getFieldClass(form.errors.profession)}
                  />
                  {form.errors.profession && (
                    <p
                      id={`${uid}-profession-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.profession}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-maritalStatus`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    État civil
                  </label>
                  <select
                    id={`${uid}-maritalStatus`}
                    name="maritalStatus"
                    value={form.data.maritalStatus}
                    onChange={(e) => form.setData('maritalStatus', e.target.value)}
                    aria-invalid={Boolean(form.errors.maritalStatus)}
                    aria-describedby={
                      form.errors.maritalStatus ? `${uid}-maritalStatus-err` : undefined
                    }
                    className={`${getFieldClass(form.errors.maritalStatus)} cursor-pointer`}
                  >
                    <option value="célibataire" className="bg-[#0F1115] text-[#F4F4F5]">
                      Célibataire
                    </option>
                    <option value="marié" className="bg-[#0F1115] text-[#F4F4F5]">
                      Marié(e)
                    </option>
                    <option value="fiancé" className="bg-[#0F1115] text-[#F4F4F5]">
                      Fiancé(e)
                    </option>
                    <option value="veuf" className="bg-[#0F1115] text-[#F4F4F5]">
                      Veuf / Veuve
                    </option>
                    <option value="divorcé" className="bg-[#0F1115] text-[#F4F4F5]">
                      Divorcé(e)
                    </option>
                  </select>
                  {form.errors.maritalStatus && (
                    <p
                      id={`${uid}-maritalStatus-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.maritalStatus}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 2 : Coordonnées */}
            <div className="space-y-4">
              <h3 className="text-[13px] font-semibold text-[#FDBA74] flex items-center gap-2 pb-2 border-b border-[#222732]">
                <MapPin size={14} aria-hidden="true" />
                <span>Coordonnées &amp; contact</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor={`${uid}-phone`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Téléphone
                  </label>
                  <input
                    id={`${uid}-phone`}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={10}
                    value={form.data.phone}
                    onChange={(e) => form.setData('phone', e.target.value)}
                    aria-invalid={Boolean(form.errors.phone)}
                    aria-describedby={form.errors.phone ? `${uid}-phone-err` : undefined}
                    placeholder="Ex. 0812345678…"
                    className={getFieldClass(form.errors.phone)}
                  />
                  {form.errors.phone && (
                    <p
                      id={`${uid}-phone-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.phone}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={`${uid}-email`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Adresse e-mail
                  </label>
                  <input
                    id={`${uid}-email`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    value={form.data.email}
                    onChange={(e) => form.setData('email', e.target.value)}
                    aria-invalid={Boolean(form.errors.email)}
                    aria-describedby={form.errors.email ? `${uid}-email-err` : undefined}
                    placeholder="contact@exemple.com…"
                    className={getFieldClass(form.errors.email)}
                  />
                  {form.errors.email && (
                    <p
                      id={`${uid}-email-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor={`${uid}-city`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Ville
                  </label>
                  <input
                    id={`${uid}-city`}
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    value={form.data.city}
                    onChange={(e) => form.setData('city', e.target.value)}
                    aria-invalid={Boolean(form.errors.city)}
                    aria-describedby={form.errors.city ? `${uid}-city-err` : undefined}
                    className={getFieldClass(form.errors.city)}
                  />
                  {form.errors.city && (
                    <p
                      id={`${uid}-city-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.city}</span>
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor={`${uid}-address`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Adresse
                  </label>
                  <input
                    id={`${uid}-address`}
                    name="address"
                    type="text"
                    autoComplete="street-address"
                    value={form.data.address}
                    onChange={(e) => form.setData('address', e.target.value)}
                    aria-invalid={Boolean(form.errors.address)}
                    aria-describedby={form.errors.address ? `${uid}-address-err` : undefined}
                    placeholder="N° avenue, quartier, commune…"
                    className={getFieldClass(form.errors.address)}
                  />
                  {form.errors.address && (
                    <p
                      id={`${uid}-address-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{form.errors.address}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3 : Intégration spirituelle */}
            <div className="space-y-4">
              <h3 className="text-[13px] font-semibold text-[#FDBA74] flex items-center gap-2 pb-2 border-b border-[#222732]">
                <HeartPulse size={14} aria-hidden="true" />
                <span>Suivi spirituel &amp; intégration</span>
              </h3>

              <div>
                <label
                  htmlFor={`${uid}-heardAbout`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Comment a-t-il / elle connu l'église ?
                </label>
                <select
                  id={`${uid}-heardAbout`}
                  name="heardAbout"
                  value={form.data.heardAbout}
                  onChange={(e) => form.setData('heardAbout', e.target.value)}
                  aria-invalid={Boolean(form.errors.heardAbout)}
                  aria-describedby={form.errors.heardAbout ? `${uid}-heardAbout-err` : undefined}
                  className={`${getFieldClass(form.errors.heardAbout)} cursor-pointer`}
                >
                  {HEARD_ABOUT_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-[#0F1115] text-[#F4F4F5]"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                {form.errors.heardAbout && (
                  <p
                    id={`${uid}-heardAbout-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.heardAbout}</span>
                  </p>
                )}
              </div>

              <fieldset className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 rounded-xl border border-[#262B36] bg-[#0F1115] p-3">
                <legend className="sr-only">Décisions et souhaits d'intégration</legend>
                {[
                  { key: 'baptized' as const, label: 'Baptisé(e)' },
                  { key: 'spiritualFollowup' as const, label: 'Suivi spirituel' },
                  { key: 'receiveJesus' as const, label: 'Recevoir Jésus' },
                  { key: 'joinCell' as const, label: 'Rejoindre une cellule' },
                  { key: 'serve' as const, label: "Servir à l'église" },
                  { key: 'comeBack' as const, label: 'Revenir prochainement' },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center gap-2.5 min-h-[44px] lg:min-h-[38px] px-2.5 rounded-lg hover:bg-[#161920] cursor-pointer select-none transition-colors touch-manipulation"
                  >
                    <input
                      type="checkbox"
                      name={item.key}
                      checked={form.data[item.key]}
                      onChange={(e) => form.setData(item.key, e.target.checked)}
                      className="w-4 h-4 accent-[#C35100] rounded cursor-pointer"
                    />
                    <span className="text-[13px] font-medium text-[#E4E4E7]">{item.label}</span>
                  </label>
                ))}
              </fieldset>
            </div>

            {/* Section 4 : Suggestions */}
            <div className="space-y-3">
              <h3 className="text-[13px] font-semibold text-[#FDBA74] flex items-center gap-2 pb-2 border-b border-[#222732]">
                <Sparkles size={14} aria-hidden="true" />
                <span>Suggestions &amp; remarques</span>
              </h3>

              <div>
                <label
                  htmlFor={`${uid}-suggestions`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Remarques exprimées
                </label>
                <textarea
                  id={`${uid}-suggestions`}
                  name="suggestions"
                  value={form.data.suggestions}
                  onChange={(e) => form.setData('suggestions', e.target.value)}
                  aria-invalid={Boolean(form.errors.suggestions)}
                  aria-describedby={form.errors.suggestions ? `${uid}-suggestions-err` : undefined}
                  placeholder="Commentaires, remarques ou besoins spécifiques exprimés…"
                  rows={3}
                  className={`w-full rounded-lg border bg-[#0F1115] px-3.5 py-2.5 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] resize-none transition-colors focus-visible:outline-none focus-visible:ring-2 ${
                    form.errors.suggestions
                      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
                      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
                  }`}
                />
                {form.errors.suggestions && (
                  <p
                    id={`${uid}-suggestions-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.suggestions}</span>
                  </p>
                )}
              </div>
            </div>
          </form>
        </AdminModal>

        {/* ── Modale Suppression ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selectedNewcomer)}
          onClose={closeModal}
          title="Supprimer le nouveau venu"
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
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selectedNewcomer && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment retirer la fiche de{' '}
              <strong className="font-semibold text-[#F4F4F5]">
                {selectedNewcomer.firstname} {selectedNewcomer.lastname}
              </strong>{' '}
              ? Cette action est irréversible.
            </p>
          )}
        </AdminModal>

        {/* ── Modale Impression ── */}
        <AdminModal
          isOpen={printModalOpen}
          onClose={() => setPrintModalOpen(false)}
          title="Imprimer les nouveaux venus"
          subtitle="Sélectionnez la période couverte par le rapport A4 paysage."
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setPrintModalOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={launchPrint}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Ouvrir l'aperçu</span>
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-print-period`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Type de période
              </label>
              <select
                id={`${uid}-print-period`}
                value={printPeriodType}
                onChange={(e) =>
                  setPrintPeriodType(e.target.value as 'all' | 'year' | 'month-year')
                }
                className={`${getFieldClass()} cursor-pointer`}
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Toutes les années et tous les mois
                </option>
                <option value="year" className="bg-[#0F1115] text-[#F4F4F5]">
                  Année entière
                </option>
                <option value="month-year" className="bg-[#0F1115] text-[#F4F4F5]">
                  Mois spécifique
                </option>
              </select>
            </div>

            {(printPeriodType === 'month-year' || printPeriodType === 'year') && (
              <div>
                <label
                  htmlFor={`${uid}-print-year`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Année
                </label>
                {availableYears.length === 0 ? (
                  <p className="text-[13px] text-[#A1A1AA] italic">Aucun enregistrement en base.</p>
                ) : (
                  <select
                    id={`${uid}-print-year`}
                    value={printYear}
                    onChange={(e) => setPrintYear(Number(e.target.value))}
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

            {printPeriodType === 'month-year' && (
              <div>
                <label
                  htmlFor={`${uid}-print-month`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Mois
                </label>
                <select
                  id={`${uid}-print-month`}
                  value={printMonth}
                  onChange={(e) =>
                    setPrintMonth(e.target.value === '' ? '' : Number(e.target.value))
                  }
                  className={`${getFieldClass()} cursor-pointer`}
                >
                  <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                    Tous les mois de l'année
                  </option>
                  {printAvailableMonths.map((m) => (
                    <option key={m} value={m} className="bg-[#0F1115] text-[#F4F4F5]">
                      {MONTHS[m - 1]?.label} {printYear}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </AdminModal>
      </AdminLayout>
    </>
  )
}
