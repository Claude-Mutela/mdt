import { Head } from '@inertiajs/react'
import { useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import { formatFrenchDate } from '~/utils/media'
import {
  AlertCircle,
  Check,
  HeartHandshake,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react'

type TypeDon = 'e-money' | 'card' | 'virement' | 'en nature'
type StatutDon = 'Complété' | 'En attente' | 'Annulé'

interface Donation {
  id: number
  donateur: string
  montant_nature: string
  type: TypeDon
  date: string
  statut: StatutDon
  notes: string
}

const TYPES_DON: Array<{ value: TypeDon; label: string }> = [
  { value: 'e-money', label: 'Mobile Money' },
  { value: 'card', label: 'Carte bancaire' },
  { value: 'virement', label: 'Virement bancaire' },
  { value: 'en nature', label: 'En nature' },
]

const TYPE_LABELS: Record<TypeDon, string> = {
  'e-money': 'Mobile Money',
  'card': 'Carte bancaire',
  'virement': 'Virement bancaire',
  'en nature': 'En nature',
}

const STATUTS: StatutDon[] = ['Complété', 'En attente', 'Annulé']

const initialData: Donation[] = [
  {
    id: 1,
    donateur: 'Anonyme',
    montant_nature: '150 USD',
    type: 'card',
    date: '2025-05-05',
    statut: 'Complété',
    notes: 'Don via carte bancaire',
  },
  {
    id: 2,
    donateur: 'Famille Kasongo',
    montant_nature: '10 chaises plastiques',
    type: 'en nature',
    date: '2025-05-03',
    statut: 'En attente',
    notes: 'À récupérer au secrétariat',
  },
  {
    id: 3,
    donateur: 'Paul Ilunga',
    montant_nature: '500 USD',
    type: 'virement',
    date: '2025-05-01',
    statut: 'Complété',
    notes: 'Virement Equity BCDC',
  },
  {
    id: 4,
    donateur: 'Anonyme',
    montant_nature: '50 000 CDF',
    type: 'e-money',
    date: '2025-04-28',
    statut: 'Annulé',
    notes: 'Paiement mobile money échoué',
  },
  {
    id: 5,
    donateur: 'Sarah Lukusa',
    montant_nature: 'Instruments de musique',
    type: 'en nature',
    date: '2025-04-25',
    statut: 'Complété',
    notes: 'Remis lors du culte',
  },
]

function getLocalIsoToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function getStatusBadgeClass(statut: StatutDon): string {
  switch (statut) {
    case 'Complété':
      return 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]'
    case 'En attente':
      return 'border-[#D97706]/35 bg-[#D97706]/12 text-[#FCD34D]'
    case 'Annulé':
      return 'border-[#DC2626]/35 bg-[#DC2626]/12 text-[#FCA5A5]'
  }
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminDonations() {
  const uid = useId()
  const formId = `${uid}-donation-form`

  const [donations, setDonations] = useState<Donation[]>(initialData)
  const [search, setSearch] = useState('')
  const [filtreType, setFiltreType] = useState<TypeDon | 'Tous'>('Tous')
  const [filtreStatut, setFiltreStatut] = useState<StatutDon | 'Tous'>('Tous')
  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Donation | null>(null)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState<Omit<Donation, 'id'>>({
    donateur: '',
    montant_nature: '',
    type: 'e-money',
    date: getLocalIsoToday(),
    statut: 'En attente',
    notes: '',
  })

  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 15

  const q = search.trim().toLowerCase()
  const filtered = donations.filter((d) => {
    const matchSearch =
      !q ||
      d.donateur.toLowerCase().includes(q) ||
      d.montant_nature.toLowerCase().includes(q) ||
      d.notes.toLowerCase().includes(q)
    const matchType = filtreType === 'Tous' || d.type === filtreType
    const matchStatut = filtreStatut === 'Tous' || d.statut === filtreStatut
    return matchSearch && matchType && matchStatut
  })

  const total = filtered.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginatedData = filtered.slice((safeCurrentPage - 1) * perPage, safeCurrentPage * perPage)
  const meta = { total, perPage, currentPage: safeCurrentPage, lastPage, firstPage: 1 }

  const hasActiveFilters = Boolean(search || filtreType !== 'Tous' || filtreStatut !== 'Tous')

  function resetFilters() {
    setSearch('')
    setFiltreType('Tous')
    setFiltreStatut('Tous')
    setCurrentPage(1)
  }

  function openAdd() {
    setFormErrors({})
    setSelected(null)
    setForm({
      donateur: '',
      montant_nature: '',
      type: 'e-money',
      date: getLocalIsoToday(),
      statut: 'En attente',
      notes: '',
    })
    setModal('add')
  }

  function openEdit(d: Donation) {
    setFormErrors({})
    setSelected(d)
    setForm({
      donateur: d.donateur,
      montant_nature: d.montant_nature,
      type: d.type,
      date: d.date,
      statut: d.statut,
      notes: d.notes,
    })
    setModal('edit')
  }

  function openDelete(d: Donation) {
    setSelected(d)
    setModal('delete')
  }

  function closeModal() {
    setModal(null)
    setSelected(null)
    setFormErrors({})
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.donateur.trim()) errs.donateur = 'Le nom du donateur est obligatoire.'
    if (!form.montant_nature.trim()) {
      errs.montant_nature = 'Le montant ou la nature du don est obligatoire.'
    }
    if (!form.date.trim()) errs.date = 'La date est obligatoire.'

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs)
      const firstId = errs.donateur
        ? `${uid}-donateur`
        : errs.montant_nature
          ? `${uid}-montant`
          : `${uid}-date`
      document.getElementById(firstId)?.focus()
      return
    }

    const payload: Omit<Donation, 'id'> = {
      ...form,
      donateur: form.donateur.trim(),
      montant_nature: form.montant_nature.trim(),
      notes: form.notes.trim(),
    }

    if (modal === 'add') {
      setDonations((prev) => [{ id: Date.now(), ...payload }, ...prev])
    } else if (modal === 'edit' && selected) {
      setDonations((prev) => prev.map((d) => (d.id === selected.id ? { ...d, ...payload } : d)))
    }
    closeModal()
  }

  function handleDelete() {
    if (selected) {
      setDonations((prev) => prev.filter((d) => d.id !== selected.id))
    }
    closeModal()
  }

  const activeFiltersSummary = [
    filtreType !== 'Tous' ? `Type : ${TYPE_LABELS[filtreType]}` : null,
    filtreStatut !== 'Tous' ? `Statut : ${filtreStatut}` : null,
    search.trim() ? `Recherche : « ${search.trim()} »` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const printDate = formatFrenchDate(getLocalIsoToday(), 'long')

  return (
    <>
      <Head title="Dons — Admin Phila MDT" />

      <AdminLayout title="Gestion des dons">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'outils ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B93A7] pointer-events-none"
                />
                <input
                  id={`${uid}-search`}
                  type="search"
                  name="donation-search"
                  autoComplete="off"
                  aria-label="Rechercher par donateur, montant ou note"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Rechercher par donateur ou montant…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                id={`${uid}-type-filter`}
                name="filtreType"
                aria-label="Filtrer par type de don"
                value={filtreType}
                onChange={(e) => {
                  setFiltreType(e.target.value as TypeDon | 'Tous')
                  setCurrentPage(1)
                }}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="Tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les types
                </option>
                {TYPES_DON.map((t) => (
                  <option key={t.value} value={t.value} className="bg-[#0F1115] text-[#F4F4F5]">
                    {t.label}
                  </option>
                ))}
              </select>

              <select
                id={`${uid}-status-filter`}
                name="filtreStatut"
                aria-label="Filtrer par statut"
                value={filtreStatut}
                onChange={(e) => {
                  setFiltreStatut(e.target.value as StatutDon | 'Tous')
                  setCurrentPage(1)
                }}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="Tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les statuts
                </option>
                {STATUTS.map((s) => (
                  <option key={s} value={s} className="bg-[#0F1115] text-[#F4F4F5]">
                    {s}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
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
                onClick={() => window.print()}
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
                <span>Enregistrer un don</span>
              </button>
            </div>
          </div>

          {/* ── Tableau ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <HeartHandshake size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Historique des dons</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({total})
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
                      Donateur
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Montant / Nature
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Type
                    </th>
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
                      Statut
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
                      <td colSpan={6} className="px-6 py-12 text-center space-y-2">
                        <p className="text-[14px] text-[#A1A1AA]">
                          Aucun don ne correspond aux critères sélectionnés.
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-md text-[13px] text-[#FDBA74] hover:text-white font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                          >
                            <X size={13} aria-hidden="true" />
                            <span>Réinitialiser les filtres</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((d) => (
                      <tr key={d.id} className="hover:bg-[#1E232E]/60 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="text-[14px] font-medium text-[#F4F4F5] whitespace-nowrap">
                            {d.donateur}
                          </div>
                          {d.notes && (
                            <p
                              title={d.notes}
                              className="text-[12px] text-[#A1A1AA] mt-0.5 truncate max-w-[220px]"
                            >
                              {d.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span className="text-[14px] font-semibold text-[#F4F4F5] tabular-nums">
                            {d.montant_nature}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#2E3442] bg-[#1E232E] text-[12px] font-medium text-[#E4E4E7]">
                            {TYPE_LABELS[d.type] ?? d.type}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-[13px] text-[#D4D4D8] tabular-nums whitespace-nowrap">
                          {formatFrenchDate(d.date) || d.date}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${getStatusBadgeClass(d.statut)}`}
                          >
                            {d.statut}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(d)}
                              aria-label={`Modifier le don de ${d.donateur}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(d)}
                              aria-label={`Supprimer le don de ${d.donateur}`}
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

            {lastPage > 1 && <Pagination meta={meta} onPageChange={(p) => setCurrentPage(p)} />}
          </div>
        </div>

        {/* ── Modale : Ajout / Modification ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={closeModal}
          title={modal === 'add' ? 'Enregistrer un don' : 'Modifier le don'}
          subtitle="Renseignez les détails du don financier ou en nature."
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
                form={formId}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Check size={15} aria-hidden="true" />
                <span>{modal === 'add' ? 'Ajouter' : 'Enregistrer'}</span>
              </button>
            </>
          }
        >
          <form id={formId} onSubmit={handleSave} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor={`${uid}-donateur`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Donateur{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-donateur`}
                name="donateur"
                type="text"
                autoComplete="off"
                required
                value={form.donateur}
                onChange={(e) => {
                  setForm({ ...form, donateur: e.target.value })
                  if (formErrors.donateur) setFormErrors((prev) => ({ ...prev, donateur: '' }))
                }}
                aria-invalid={Boolean(formErrors.donateur)}
                aria-describedby={formErrors.donateur ? `${uid}-donateur-err` : undefined}
                placeholder="Ex. Anonyme ou Famille Kasongo…"
                className={getFieldClass(formErrors.donateur)}
              />
              {formErrors.donateur && (
                <p
                  id={`${uid}-donateur-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{formErrors.donateur}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-montant`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Montant ou nature{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-montant`}
                  name="montant_nature"
                  type="text"
                  autoComplete="off"
                  required
                  value={form.montant_nature}
                  onChange={(e) => {
                    setForm({ ...form, montant_nature: e.target.value })
                    if (formErrors.montant_nature) {
                      setFormErrors((prev) => ({ ...prev, montant_nature: '' }))
                    }
                  }}
                  aria-invalid={Boolean(formErrors.montant_nature)}
                  aria-describedby={formErrors.montant_nature ? `${uid}-montant-err` : undefined}
                  placeholder="Ex. 150 USD ou 5 chaises…"
                  className={getFieldClass(formErrors.montant_nature)}
                />
                {formErrors.montant_nature && (
                  <p
                    id={`${uid}-montant-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{formErrors.montant_nature}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-date`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-date`}
                  name="date"
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => {
                    setForm({ ...form, date: e.target.value })
                    if (formErrors.date) setFormErrors((prev) => ({ ...prev, date: '' }))
                  }}
                  aria-invalid={Boolean(formErrors.date)}
                  aria-describedby={formErrors.date ? `${uid}-date-err` : undefined}
                  className={`${getFieldClass(formErrors.date)} cursor-pointer`}
                />
                {formErrors.date && (
                  <p
                    id={`${uid}-date-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{formErrors.date}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-type`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Type de don
                </label>
                <select
                  id={`${uid}-type`}
                  name="type"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as TypeDon })}
                  className={`${getFieldClass()} cursor-pointer`}
                >
                  {TYPES_DON.map((t) => (
                    <option key={t.value} value={t.value} className="bg-[#0F1115] text-[#F4F4F5]">
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`${uid}-statut`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Statut
                </label>
                <select
                  id={`${uid}-statut`}
                  name="statut"
                  value={form.statut}
                  onChange={(e) => setForm({ ...form, statut: e.target.value as StatutDon })}
                  className={`${getFieldClass()} cursor-pointer`}
                >
                  {STATUTS.map((s) => (
                    <option key={s} value={s} className="bg-[#0F1115] text-[#F4F4F5]">
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`${uid}-notes`}
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Notes
                </label>
                <span className="text-[12px] text-[#A1A1AA]">Optionnel</span>
              </div>
              <textarea
                id={`${uid}-notes`}
                name="notes"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Informations complémentaires…"
                className="w-full rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2.5 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] resize-none transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              />
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Suppression ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selected)}
          onClose={closeModal}
          title="Supprimer le don"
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
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                Supprimer
              </button>
            </>
          }
        >
          {selected && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment supprimer l'enregistrement du don de{' '}
              <strong className="font-semibold text-[#F4F4F5]">{selected.montant_nature}</strong>{' '}
              par <strong className="font-semibold text-[#F4F4F5]">{selected.donateur}</strong> ?
            </p>
          )}
        </AdminModal>
      </AdminLayout>

      {/* ── Feuille dédiée à l'impression A4 paysage (masquée à l'écran) ── */}
      <style>{`
        #donations-print-root {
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

          body *:not(#donations-print-root):not(#donations-print-root *):not(:has(#donations-print-root)) {
            display: none !important;
          }

          body *:has(#donations-print-root) {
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

          #donations-print-root,
          #donations-print-root * {
            visibility: visible !important;
          }

          #donations-print-root {
            display: block !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #1c1917 !important;
            font-family: 'Montserrat', 'Segoe UI', Arial, sans-serif;
            font-size: 9pt;
            font-variant-numeric: tabular-nums;
          }
        }
      `}</style>

      <div id="donations-print-root">
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '2pt solid #c35100',
            paddingBottom: '8pt',
            marginBottom: '12pt',
          }}
          className="print-avoid-break"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8pt' }}>
            <img
              src="/log-phila-mdt.webp"
              alt="Logo Phila MDT"
              width={48}
              height={48}
              style={{ width: '36pt', height: '36pt', objectFit: 'contain' }}
            />
            <div>
              <h1 style={{ fontSize: '13pt', fontWeight: 700, margin: 0, color: '#1c1917' }}>
                Registre des dons — Phila MDT
              </h1>
              <p style={{ fontSize: '8pt', color: '#44403c', margin: '2pt 0 0' }}>
                Av. Zoao n°25, Q/ Matonge, Kinshasa · Trésorerie
              </p>
              {activeFiltersSummary && (
                <p
                  style={{
                    fontSize: '7.5pt',
                    color: '#9a3412',
                    margin: '3pt 0 0',
                    fontWeight: 600,
                  }}
                >
                  Filtres actifs : {activeFiltersSummary}
                </p>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '8pt', color: '#44403c' }}>
            <div>Imprimé le {printDate}</div>
            <div style={{ fontWeight: 700, color: '#1c1917', marginTop: '2pt' }}>
              Total : {filtered.length} don{filtered.length > 1 ? 's' : ''}
            </div>
          </div>
        </header>

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '8.5pt' }}>
          <thead>
            <tr style={{ background: '#f5f3ef' }}>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '5%',
                }}
              >
                #
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '22%',
                }}
              >
                Donateur
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '18%',
                }}
              >
                Montant / Nature
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '14%',
                }}
              >
                Type
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '12%',
                }}
              >
                Date
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '11%',
                }}
              >
                Statut
              </th>
              <th
                scope="col"
                style={{
                  border: '0.75pt solid #cbd5e1',
                  padding: '5pt 6pt',
                  textAlign: 'left',
                  width: '18%',
                }}
              >
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  style={{
                    border: '0.5pt solid #cbd5e1',
                    padding: '14pt',
                    textAlign: 'center',
                    color: '#44403c',
                    fontStyle: 'italic',
                  }}
                >
                  Aucun don enregistré pour cette sélection.
                </td>
              </tr>
            ) : (
              filtered.map((d, idx) => (
                <tr key={d.id} style={{ background: idx % 2 === 1 ? '#faf8f5' : '#ffffff' }}>
                  <td style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt' }}>{idx + 1}</td>
                  <td
                    style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt', fontWeight: 600 }}
                  >
                    {d.donateur}
                  </td>
                  <td
                    style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt', fontWeight: 700 }}
                  >
                    {d.montant_nature}
                  </td>
                  <td style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt' }}>
                    {TYPE_LABELS[d.type] ?? d.type}
                  </td>
                  <td
                    style={{
                      border: '0.5pt solid #cbd5e1',
                      padding: '4.5pt 6pt',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatFrenchDate(d.date) || d.date}
                  </td>
                  <td style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt' }}>
                    {d.statut}
                  </td>
                  <td style={{ border: '0.5pt solid #cbd5e1', padding: '4.5pt 6pt' }}>
                    {d.notes || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <footer
          style={{
            marginTop: '12pt',
            paddingTop: '5pt',
            borderTop: '0.75pt solid #cbd5e1',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '7.5pt',
            color: '#44403c',
          }}
          className="print-avoid-break"
        >
          <span>Phila MDT — Registre interne confidentiel</span>
          <span>Généré le {printDate}</span>
        </footer>
      </div>
    </>
  )
}
