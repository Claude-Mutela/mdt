import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import CloudinaryImage from '../../components/CloudinaryImage'
import { formatFrenchDate, sanitizeMediaUrl } from '~/utils/media'
import {
  AlertCircle,
  CalendarDays,
  Check,
  ImageIcon,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

type Status = 'a_venir' | 'en_cours' | 'termine' | 'annule'

interface CatEvent {
  id: number
  name: string
}

interface Evenement {
  id: number
  name: string
  description: string | null
  content: string | null
  place: string | null
  date: string | null
  dateFin: string | null
  status: Status
  urlImg: string | null
  catEventId: number
  catEvent: CatEvent | null
  startTime: string | null
  endTime: string | null
}

const STATUS_STYLES: Record<Status, string> = {
  a_venir: 'border-[#C35100]/40 bg-[#C35100]/12 text-[#FDBA74]',
  en_cours: 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]',
  termine: 'border-[#3F4654] bg-[#1E232E] text-[#B5BCCB]',
  annule: 'border-[#DC2626]/35 bg-[#DC2626]/12 text-[#FCA5A5]',
}

const STATUS_LABELS: Record<Status, string> = {
  a_venir: 'À venir',
  en_cours: 'En cours',
  termine: 'Passé',
  annule: 'Annulé',
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

function getTextareaClass(hasError?: string): string {
  return `w-full rounded-lg border px-3.5 py-2.5 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] resize-none transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

function formatEventDateRange(e: Evenement): string {
  const start = e.date ? formatFrenchDate(e.date) : null
  const end = e.dateFin ? formatFrenchDate(e.dateFin) : null
  let base = start || '—'
  if (start && end && e.dateFin !== e.date) {
    base = `${start} – ${end}`
  }
  const timePart = e.startTime
    ? ` · ${e.startTime.slice(0, 5)}${e.endTime ? `–${e.endTime.slice(0, 5)}` : ''}`
    : ''
  return `${base}${timePart}`
}

export default function AdminEvenements({
  events = [],
  categories = [],
  filters,
}: {
  events: Evenement[]
  categories: CatEvent[]
  filters: { search: string; status: string }
}) {
  const uid = useId()
  const formId = `${uid}-event-form`

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | 'category' | null>(null)
  const [selected, setSelected] = useState<Evenement | null>(null)
  const [search, setSearch] = useState(filters?.search || '')
  const [statusFilter, setStatusFilter] = useState(filters?.status || 'all')
  const [currentPage, setCurrentPage] = useState(1)

  const [editingCatId, setEditingCatId] = useState<number | null>(null)
  const [editingCatName, setEditingCatName] = useState('')
  const [editingCatError, setEditingCatError] = useState<string | null>(null)
  const [savingCatId, setSavingCatId] = useState<number | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const imageInputRef = useRef<HTMLInputElement>(null)
  const propSearch = filters?.search || ''
  const propStatus = filters?.status || 'all'

  useEffect(() => {
    setSearch(propSearch)
    setStatusFilter(propStatus)
  }, [propSearch, propStatus])

  useEffect(() => {
    if (search === propSearch && statusFilter === propStatus) return
    const timer = setTimeout(() => {
      setCurrentPage(1)
      router.get(
        '/admin/evenements',
        { search, status: statusFilter },
        { preserveState: true, replace: true }
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [search, statusFilter, propSearch, propStatus])

  const eventForm = useForm({
    name: '',
    description: '',
    content: '',
    place: '',
    date: '',
    dateFin: '',
    status: 'a_venir' as Status,
    catEventId: categories.length > 0 ? categories[0].id : 0,
    urlImg: null as File | null,
    startTime: '',
    endTime: '',
  })

  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (eventForm.data.urlImg) {
      const url = URL.createObjectURL(eventForm.data.urlImg)
      setPreview(url)
      return () => URL.revokeObjectURL(url)
    } else if (selected?.urlImg) {
      setPreview(sanitizeMediaUrl(selected.urlImg))
    } else {
      setPreview(null)
    }
  }, [eventForm.data.urlImg, selected])

  const catForm = useForm({
    name: '',
  })

  const perPage = 10
  const total = events.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginatedEvents = events.slice((safeCurrentPage - 1) * perPage, safeCurrentPage * perPage)
  const meta = { total, perPage, currentPage: safeCurrentPage, lastPage, firstPage: 1 }

  function closeModal() {
    setModal(null)
    setSelected(null)
    setEditingCatId(null)
    setEditingCatName('')
    setEditingCatError(null)
    setConfirmDeleteCatId(null)
    eventForm.clearErrors()
    eventForm.reset()
    catForm.clearErrors()
    if (imageInputRef.current) imageInputRef.current.value = ''
  }

  function openAdd() {
    eventForm.clearErrors()
    if (imageInputRef.current) imageInputRef.current.value = ''
    setSelected(null)
    eventForm.setData({
      name: '',
      description: '',
      content: '',
      place: '',
      date: '',
      dateFin: '',
      status: 'a_venir',
      catEventId: categories.length > 0 ? categories[0].id : 0,
      urlImg: null,
      startTime: '',
      endTime: '',
    })
    setModal('add')
  }

  function openEdit(e: Evenement) {
    eventForm.clearErrors()
    if (imageInputRef.current) imageInputRef.current.value = ''
    setSelected(e)
    eventForm.setData({
      name: e.name,
      description: e.description || '',
      content: e.content || '',
      place: e.place || '',
      date: e.date ? e.date.split('T')[0] : '',
      dateFin: e.dateFin ? e.dateFin.split('T')[0] : '',
      status: e.status,
      catEventId: e.catEventId,
      urlImg: null,
      startTime: (e.startTime || '').slice(0, 5),
      endTime: (e.endTime || '').slice(0, 5),
    })
    setModal('edit')
  }

  function openDelete(e: Evenement) {
    setSelected(e)
    setModal('delete')
  }

  function handleSaveEvent(e: React.FormEvent) {
    e.preventDefault()
    if (eventForm.processing || categories.length === 0) return
    if (modal === 'add') {
      eventForm.post('/admin/evenements', {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    } else if (modal === 'edit' && selected) {
      eventForm.post(`/admin/evenements/${selected.id}?_method=PUT`, {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    }
  }

  function handleDeleteEvent() {
    if (!selected || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/evenements/${selected.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  function handleAddCategory(e: React.FormEvent) {
    e.preventDefault()
    if (catForm.processing || !catForm.data.name.trim()) return
    catForm.post('/admin/evenements/categories', {
      onSuccess: () => {
        catForm.reset()
        catForm.clearErrors()
      },
    })
  }

  function startEditCategory(c: CatEvent) {
    setConfirmDeleteCatId(null)
    setEditingCatError(null)
    setEditingCatId(c.id)
    setEditingCatName(c.name)
  }

  function cancelEditCategory() {
    setEditingCatId(null)
    setEditingCatName('')
    setEditingCatError(null)
  }

  function handleSaveCategoryName(id: number) {
    if (savingCatId !== null) return
    const trimmed = editingCatName.trim()
    if (trimmed.length < 2) {
      setEditingCatError('Le nom doit contenir au moins 2 caractères.')
      return
    }
    setEditingCatError(null)
    setSavingCatId(id)
    router.put(
      `/admin/evenements/categories/${id}`,
      { name: trimmed },
      {
        onSuccess: () => cancelEditCategory(),
        onError: (errs) => setEditingCatError(errs.name || 'Impossible de renommer la catégorie.'),
        onFinish: () => setSavingCatId(null),
      }
    )
  }

  function confirmDeleteCategory(id: number) {
    if (deletingCatId !== null) return
    setDeletingCatId(id)
    router.delete(`/admin/evenements/categories/${id}`, {
      onFinish: () => {
        setDeletingCatId(null)
        setConfirmDeleteCatId(null)
      },
    })
  }

  return (
    <>
      <Head title="Événements — Admin Phila MDT" />
      <AdminLayout title="Gestion des événements">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'outils ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
                  name="event-search"
                  autoComplete="off"
                  aria-label="Rechercher un événement par titre"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par titre d'événement…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                id={`${uid}-status-filter`}
                name="statusFilter"
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="min-h-[44px] min-w-[180px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les statuts
                </option>
                <option value="a_venir" className="bg-[#0F1115] text-[#F4F4F5]">
                  À venir
                </option>
                <option value="en_cours" className="bg-[#0F1115] text-[#F4F4F5]">
                  En cours
                </option>
                <option value="termine" className="bg-[#0F1115] text-[#F4F4F5]">
                  Passé
                </option>
                <option value="annule" className="bg-[#0F1115] text-[#F4F4F5]">
                  Annulé
                </option>
              </select>

              {(search || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('all')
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
                  setConfirmDeleteCatId(null)
                  cancelEditCategory()
                  catForm.reset()
                  catForm.clearErrors()
                  setModal('category')
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Tag size={15} aria-hidden="true" />
                <span>Catégories</span>
              </button>

              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
              >
                <Plus size={16} aria-hidden="true" />
                <span>Ajouter un événement</span>
              </button>
            </div>
          </div>

          {/* ── Tableau des événements ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <CalendarDays size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Calendrier des événements</span>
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
                      Événement
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Dates &amp; horaires
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Lieu
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Catégorie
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
                  {paginatedEvents.map((e) => {
                    const safeUrlImg = sanitizeMediaUrl(e.urlImg)
                    return (
                      <tr key={e.id} className="hover:bg-[#1E232E]/60 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            {safeUrlImg ? (
                              <CloudinaryImage
                                src={safeUrlImg}
                                width={96}
                                height={96}
                                alt={e.name}
                                className="w-12 h-12 rounded-lg object-cover border border-[#2E3442] shrink-0"
                              />
                            ) : (
                              <div
                                aria-hidden="true"
                                className="w-12 h-12 rounded-lg bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#8B93A7] shrink-0"
                              >
                                <CalendarDays size={18} />
                              </div>
                            )}
                            <div className="min-w-0 max-w-xs">
                              <p className="text-[14px] font-medium text-[#F4F4F5] truncate">
                                {e.name}
                              </p>
                              <p className="text-[12px] text-[#A1A1AA] mt-0.5 line-clamp-1">
                                {e.description || 'Aucune description'}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span className="text-[13px] text-[#D4D4D8] tabular-nums">
                            {formatEventDateRange(e)}
                          </span>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-[13px] text-[#B5BCCB] max-w-[220px]">
                            <MapPin
                              size={13}
                              aria-hidden="true"
                              className="text-[#8B93A7] shrink-0"
                            />
                            <span className="truncate">{e.place || 'Non précisé'}</span>
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#2E3442] bg-[#1E232E] text-[12px] font-medium text-[#E4E4E7]">
                            {e.catEvent?.name || 'Sans catégorie'}
                          </span>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${STATUS_STYLES[e.status]}`}
                          >
                            {STATUS_LABELS[e.status]}
                          </span>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(e)}
                              aria-label={`Modifier ${e.name}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(e)}
                              aria-label={`Supprimer ${e.name}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {events.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-[14px] text-[#A1A1AA]">
                        Aucun événement trouvé pour les critères sélectionnés.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {lastPage > 1 && <Pagination meta={meta} onPageChange={(p) => setCurrentPage(p)} />}
          </div>
        </div>

        {/* ── Modale : Ajout / Modification Événement ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={() => !eventForm.processing && closeModal()}
          title={modal === 'add' ? 'Créer un événement' : "Modifier l'événement"}
          subtitle="Complétez les informations pratiques et le programme détaillé."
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
                disabled={eventForm.processing || categories.length === 0}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {eventForm.processing ? (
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
          <form id={formId} onSubmit={handleSaveEvent} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-name`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Titre de l'événement{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                required
                minLength={3}
                value={eventForm.data.name}
                onChange={(e) => eventForm.setData('name', e.target.value)}
                aria-invalid={Boolean(eventForm.errors.name)}
                aria-describedby={eventForm.errors.name ? `${uid}-name-err` : undefined}
                placeholder="Ex. Conférence des couples…"
                className={getFieldClass(eventForm.errors.name)}
              />
              {eventForm.errors.name && (
                <p
                  id={`${uid}-name-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{eventForm.errors.name}</span>
                </p>
              )}
            </div>

            {/* Image de couverture */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  id={`${uid}-urlImg-label`}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8]"
                >
                  <ImageIcon size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                  <span>
                    Image de couverture{' '}
                    {modal === 'add' && (
                      <span aria-hidden="true" className="text-[#F87171]">
                        *
                      </span>
                    )}
                  </span>
                </span>
                {eventForm.data.urlImg && (
                  <button
                    type="button"
                    onClick={() => {
                      eventForm.setData('urlImg', null)
                      if (imageInputRef.current) imageInputRef.current.value = ''
                    }}
                    className="inline-flex items-center min-h-[32px] px-2 -mr-2 rounded-md text-[12px] text-[#FCA5A5] hover:text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                  >
                    Retirer l'image
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <input
                  id={`${uid}-urlImg`}
                  name="urlImg"
                  type="file"
                  ref={imageInputRef}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    eventForm.setData('urlImg', e.target.files ? e.target.files[0] : null)
                  }
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  aria-labelledby={`${uid}-urlImg-label`}
                  aria-describedby={eventForm.errors.urlImg ? `${uid}-urlImg-err` : undefined}
                  className={`flex-1 min-h-[104px] rounded-xl border border-dashed px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                    eventForm.errors.urlImg
                      ? 'border-[#F87171] bg-[#DC2626]/10'
                      : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                  }`}
                >
                  <Upload size={20} aria-hidden="true" className="text-[#FDBA74]" />
                  <span className="text-[13px] font-medium text-[#F4F4F5] max-w-full truncate">
                    {eventForm.data.urlImg
                      ? eventForm.data.urlImg.name
                      : 'Cliquez pour téléverser une image'}
                  </span>
                  <span className="text-[12px] text-[#A1A1AA]">JPG, PNG ou WEBP · Max 2 Mo</span>
                </button>

                {preview && (
                  <div className="w-24 h-24 rounded-xl overflow-hidden border border-[#2E3442] shrink-0 self-center">
                    <CloudinaryImage
                      src={preview}
                      width={192}
                      height={192}
                      alt="Aperçu de l'image de couverture"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {eventForm.errors.urlImg && (
                <p
                  id={`${uid}-urlImg-err`}
                  role="alert"
                  className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{eventForm.errors.urlImg}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-date`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date de début{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-date`}
                  name="date"
                  type="date"
                  required
                  value={eventForm.data.date}
                  onChange={(e) => eventForm.setData('date', e.target.value)}
                  aria-invalid={Boolean(eventForm.errors.date)}
                  aria-describedby={eventForm.errors.date ? `${uid}-date-err` : undefined}
                  className={`${getFieldClass(eventForm.errors.date)} cursor-pointer`}
                />
                {eventForm.errors.date && (
                  <p
                    id={`${uid}-date-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.date}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-dateFin`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date de fin{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-dateFin`}
                  name="dateFin"
                  type="date"
                  required
                  min={eventForm.data.date || undefined}
                  value={eventForm.data.dateFin}
                  onChange={(e) => eventForm.setData('dateFin', e.target.value)}
                  aria-invalid={Boolean(eventForm.errors.dateFin)}
                  aria-describedby={eventForm.errors.dateFin ? `${uid}-dateFin-err` : undefined}
                  className={`${getFieldClass(eventForm.errors.dateFin)} cursor-pointer`}
                />
                {eventForm.errors.dateFin && (
                  <p
                    id={`${uid}-dateFin-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.dateFin}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-startTime`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Heure de début
                </label>
                <input
                  id={`${uid}-startTime`}
                  name="startTime"
                  type="time"
                  value={eventForm.data.startTime}
                  onChange={(e) => eventForm.setData('startTime', e.target.value)}
                  aria-invalid={Boolean(eventForm.errors.startTime)}
                  aria-describedby={eventForm.errors.startTime ? `${uid}-startTime-err` : undefined}
                  className={`${getFieldClass(eventForm.errors.startTime)} cursor-pointer`}
                />
                {eventForm.errors.startTime && (
                  <p
                    id={`${uid}-startTime-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.startTime}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-endTime`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Heure de fin
                </label>
                <input
                  id={`${uid}-endTime`}
                  name="endTime"
                  type="time"
                  value={eventForm.data.endTime}
                  onChange={(e) => eventForm.setData('endTime', e.target.value)}
                  aria-invalid={Boolean(eventForm.errors.endTime)}
                  aria-describedby={eventForm.errors.endTime ? `${uid}-endTime-err` : undefined}
                  className={`${getFieldClass(eventForm.errors.endTime)} cursor-pointer`}
                />
                {eventForm.errors.endTime && (
                  <p
                    id={`${uid}-endTime-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.endTime}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-place`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Lieu
                </label>
                <input
                  id={`${uid}-place`}
                  name="place"
                  type="text"
                  value={eventForm.data.place}
                  onChange={(e) => eventForm.setData('place', e.target.value)}
                  aria-invalid={Boolean(eventForm.errors.place)}
                  aria-describedby={eventForm.errors.place ? `${uid}-place-err` : undefined}
                  placeholder="Ex. Temple de l'Église — Matonge…"
                  className={getFieldClass(eventForm.errors.place)}
                />
                {eventForm.errors.place && (
                  <p
                    id={`${uid}-place-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.place}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-catEventId`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Catégorie{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-catEventId`}
                  name="catEventId"
                  value={eventForm.data.catEventId}
                  onChange={(e) => eventForm.setData('catEventId', Number(e.target.value))}
                  aria-invalid={Boolean(eventForm.errors.catEventId)}
                  aria-describedby={
                    eventForm.errors.catEventId ? `${uid}-catEventId-err` : undefined
                  }
                  className={`${getFieldClass(eventForm.errors.catEventId)} cursor-pointer`}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0F1115] text-[#F4F4F5]">
                      {c.name}
                    </option>
                  ))}
                  {categories.length === 0 && (
                    <option value={0} disabled className="bg-[#0F1115] text-[#A1A1AA]">
                      Aucune catégorie disponible
                    </option>
                  )}
                </select>
                {categories.length === 0 && (
                  <p className="mt-1.5 text-[12px] text-[#FCD34D]">
                    Créez d'abord une catégorie via le bouton « Catégories ».
                  </p>
                )}
                {eventForm.errors.catEventId && (
                  <p
                    id={`${uid}-catEventId-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.catEventId}
                  </p>
                )}
              </div>
            </div>

            {modal === 'edit' && (
              <div>
                <label
                  htmlFor={`${uid}-status`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Statut
                </label>
                <select
                  id={`${uid}-status`}
                  name="status"
                  value={eventForm.data.status}
                  onChange={(e) => eventForm.setData('status', e.target.value as Status)}
                  aria-invalid={Boolean(eventForm.errors.status)}
                  aria-describedby={eventForm.errors.status ? `${uid}-status-err` : undefined}
                  className={`${getFieldClass(eventForm.errors.status)} cursor-pointer`}
                >
                  <option value="a_venir" className="bg-[#0F1115] text-[#F4F4F5]">
                    À venir
                  </option>
                  <option value="en_cours" className="bg-[#0F1115] text-[#F4F4F5]">
                    En cours
                  </option>
                  <option value="termine" className="bg-[#0F1115] text-[#F4F4F5]">
                    Passé
                  </option>
                  <option value="annule" className="bg-[#0F1115] text-[#F4F4F5]">
                    Annulé
                  </option>
                </select>
                {eventForm.errors.status && (
                  <p
                    id={`${uid}-status-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {eventForm.errors.status}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor={`${uid}-description`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Description courte{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <textarea
                id={`${uid}-description`}
                name="description"
                rows={2}
                required
                minLength={10}
                maxLength={1000}
                value={eventForm.data.description}
                onChange={(e) => eventForm.setData('description', e.target.value)}
                aria-invalid={Boolean(eventForm.errors.description)}
                aria-describedby={
                  eventForm.errors.description ? `${uid}-description-err` : undefined
                }
                placeholder="Résumé de l'événement (10 caractères minimum)…"
                className={getTextareaClass(eventForm.errors.description)}
              />
              {eventForm.errors.description && (
                <p
                  id={`${uid}-description-err`}
                  role="alert"
                  className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  {eventForm.errors.description}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-content`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Contenu complet{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <textarea
                id={`${uid}-content`}
                name="content"
                rows={4}
                required
                minLength={10}
                value={eventForm.data.content}
                onChange={(e) => eventForm.setData('content', e.target.value)}
                aria-invalid={Boolean(eventForm.errors.content)}
                aria-describedby={eventForm.errors.content ? `${uid}-content-err` : undefined}
                placeholder="Programme détaillé, intervenants et informations utiles…"
                className={getTextareaClass(eventForm.errors.content)}
              />
              {eventForm.errors.content && (
                <p
                  id={`${uid}-content-err`}
                  role="alert"
                  className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  {eventForm.errors.content}
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Gestion des Catégories ── */}
        <AdminModal
          isOpen={modal === 'category'}
          onClose={() =>
            !catForm.processing && deletingCatId === null && savingCatId === null && closeModal()
          }
          title="Catégories d'événements"
          subtitle="Ajoutez, renommez ou supprimez les catégories."
          size="sm"
        >
          <div className="space-y-5">
            <form onSubmit={handleAddCategory} className="space-y-1.5">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <label htmlFor={`${uid}-new-cat`} className="sr-only">
                    Nom de la nouvelle catégorie
                  </label>
                  <input
                    id={`${uid}-new-cat`}
                    name="categoryName"
                    type="text"
                    required
                    value={catForm.data.name}
                    onChange={(e) => catForm.setData('name', e.target.value)}
                    aria-invalid={Boolean(catForm.errors.name)}
                    aria-describedby={catForm.errors.name ? `${uid}-new-cat-err` : undefined}
                    placeholder="Ex. Conférences…"
                    className={getFieldClass(catForm.errors.name)}
                  />
                </div>
                <button
                  type="submit"
                  disabled={catForm.processing || !catForm.data.name.trim()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <Plus size={15} aria-hidden="true" />
                  <span>Ajouter</span>
                </button>
              </div>
              {catForm.errors.name && (
                <p
                  id={`${uid}-new-cat-err`}
                  role="alert"
                  className="text-[12px] font-medium text-[#FCA5A5]"
                >
                  {catForm.errors.name}
                </p>
              )}
            </form>

            {editingCatError && (
              <p
                id={`${uid}-edit-cat-err`}
                role="alert"
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{editingCatError}</span>
              </p>
            )}

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {categories.length === 0 && (
                <p className="text-[13px] text-[#A1A1AA] text-center py-4">
                  Aucune catégorie disponible.
                </p>
              )}

              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#262B36] bg-[#0F1115]"
                >
                  {editingCatId === c.id ? (
                    <>
                      <label htmlFor={`${uid}-edit-cat-${c.id}`} className="sr-only">
                        Renommer la catégorie {c.name}
                      </label>
                      <input
                        id={`${uid}-edit-cat-${c.id}`}
                        ref={(el) => {
                          if (el && document.activeElement !== el) {
                            el.focus()
                          }
                        }}
                        type="text"
                        autoComplete="off"
                        disabled={savingCatId === c.id}
                        value={editingCatName}
                        onChange={(e) => {
                          setEditingCatName(e.target.value)
                          if (editingCatError) setEditingCatError(null)
                        }}
                        aria-invalid={Boolean(editingCatError)}
                        aria-describedby={editingCatError ? `${uid}-edit-cat-err` : undefined}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleSaveCategoryName(c.id)
                          }
                          if (e.key === 'Escape') {
                            e.preventDefault()
                            e.stopPropagation()
                            if (savingCatId === null) cancelEditCategory()
                          }
                        }}
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-md border border-[#E06514] bg-[#161920] text-[14px] text-[#F4F4F5] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCategoryName(c.id)}
                        disabled={savingCatId === c.id}
                        aria-label="Enregistrer le nouveau nom"
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#86EFAC] hover:bg-[#16A34A]/12 disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
                      >
                        {savingCatId === c.id ? (
                          <Loader2
                            size={15}
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <Save size={15} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditCategory}
                        disabled={savingCatId === c.id}
                        aria-label="Annuler la modification"
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-[14px] font-medium text-[#F4F4F5] truncate">
                        {c.name}
                      </span>

                      {confirmDeleteCatId === c.id ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => confirmDeleteCategory(c.id)}
                            disabled={deletingCatId === c.id}
                            className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md bg-[#DC2626] text-white text-[12px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                          >
                            {deletingCatId === c.id ? 'Suppression…' : 'Confirmer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(null)}
                            disabled={deletingCatId === c.id}
                            className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md border border-[#2E3442] text-[#D4D4D8] text-[12px] font-medium hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditCategory(c)}
                            aria-label={`Renommer ${c.name}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCatId(c.id)}
                            aria-label={`Supprimer ${c.name}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </AdminModal>

        {/* ── Modale : Suppression Événement ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selected)}
          onClose={() => !isDeleting && closeModal()}
          title="Supprimer cet événement"
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={closeModal}
                disabled={isDeleting}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDeleteEvent}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selected && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment supprimer l'événement{' '}
              <strong className="font-semibold text-[#F4F4F5]">« {selected.name} »</strong> ? Cette
              action est irréversible.
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
