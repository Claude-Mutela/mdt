import { Head, router, useForm } from '@inertiajs/react'
import { DateTime } from 'luxon'
import { useEffect, useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Tag,
  Trash2,
  X,
} from 'lucide-react'

interface CatActivity {
  id: number
  name: string
}

interface Creneau {
  id: number
  day: string
  hourStart: string | null
  hourEnd: string | null
  title: string
  place: string | null
  catActivityId: number
  catActivity: CatActivity | null
}

function getCurrentKinshasaWeek(): string {
  return DateTime.now().setZone('Africa/Kinshasa').toFormat("kkkk-'W'WW")
}

function parseIsoWeek(isoWeek: string): DateTime {
  const parsed = DateTime.fromISO(isoWeek, { zone: 'Africa/Kinshasa' })
  return parsed.isValid ? parsed : DateTime.now().setZone('Africa/Kinshasa').startOf('week')
}

function formatWeekRangeLabel(isoWeek: string): string {
  const start = parseIsoWeek(isoWeek).startOf('week').setLocale('fr')
  const end = start.endOf('week').setLocale('fr')
  if (start.month === end.month && start.year === end.year) {
    return `${start.toFormat('d')} – ${end.toFormat('d MMM yyyy')}`
  }
  if (start.year === end.year) {
    return `${start.toFormat('d MMM')} – ${end.toFormat('d MMM yyyy')}`
  }
  return `${start.toFormat('d MMM yyyy')} – ${end.toFormat('d MMM yyyy')}`
}

function formatDayHeading(isoDate: string): string {
  const parsed = DateTime.fromISO(isoDate, { zone: 'Africa/Kinshasa' }).setLocale('fr')
  if (!parsed.isValid) return isoDate
  const label = parsed.toFormat('cccc d LLLL yyyy')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminAgenda({
  agendas = [],
  categories = [],
  currentWeek,
}: {
  agendas: Creneau[]
  categories: CatActivity[]
  currentWeek: string
}) {
  const uid = useId()
  const formId = `${uid}-agenda-form`

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | 'category' | null>(null)
  const [editingCat, setEditingCat] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingCatError, setEditingCatError] = useState<string | null>(null)
  const [savingCatId, setSavingCatId] = useState<number | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [selected, setSelected] = useState<Creneau | null>(null)

  const [week, setWeek] = useState(currentWeek || getCurrentKinshasaWeek())

  useEffect(() => {
    if (currentWeek) setWeek(currentWeek)
  }, [currentWeek])

  const form = useForm({
    day: '',
    title: '',
    hourStart: '',
    hourEnd: '',
    place: '',
    catActivityId: categories.length > 0 ? categories[0].id : 0,
  })

  const catForm = useForm({
    name: '',
  })

  function handleWeekChange(newWeek: string) {
    if (!/^\d{4}-W\d{2}$/.test(newWeek)) return
    setWeek(newWeek)
    router.get('/admin/agenda', { week: newWeek }, { preserveState: true })
  }

  function shiftWeek(delta: number) {
    const next = parseIsoWeek(week).plus({ weeks: delta }).toFormat("kkkk-'W'WW")
    handleWeekChange(next)
  }

  function goToCurrentWeek() {
    handleWeekChange(getCurrentKinshasaWeek())
  }

  function closeModal() {
    setModal(null)
    setSelected(null)
    setEditingCat(null)
    setEditingName('')
    setEditingCatError(null)
    setConfirmDeleteCatId(null)
    form.clearErrors()
    catForm.clearErrors()
  }

  function openAdd() {
    form.clearErrors()
    setSelected(null)
    form.setData({
      day: parseIsoWeek(week).startOf('week').toISODate() || '',
      title: '',
      hourStart: '',
      hourEnd: '',
      place: '',
      catActivityId: categories.length > 0 ? categories[0].id : 0,
    })
    setModal('add')
  }

  function openEdit(c: Creneau) {
    form.clearErrors()
    setSelected(c)
    form.setData({
      day: c.day ? c.day.split('T')[0] : '',
      title: c.title,
      hourStart: (c.hourStart || '').slice(0, 5),
      hourEnd: (c.hourEnd || '').slice(0, 5),
      place: c.place || '',
      catActivityId: c.catActivityId,
    })
    setModal('edit')
  }

  function openDelete(c: Creneau) {
    setSelected(c)
    setModal('delete')
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (form.processing || categories.length === 0) return
    if (modal === 'add') {
      form.post('/admin/agenda', {
        onSuccess: () => closeModal(),
      })
    } else if (modal === 'edit' && selected) {
      form.put(`/admin/agenda/${selected.id}`, {
        onSuccess: () => closeModal(),
      })
    }
  }

  function handleDelete() {
    if (!selected || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/agenda/${selected.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault()
    if (catForm.processing || !catForm.data.name.trim()) return
    catForm.post('/admin/agenda/categories', {
      onSuccess: () => {
        catForm.reset()
        catForm.clearErrors()
      },
    })
  }

  function confirmDeleteCategory(id: number) {
    if (deletingCatId !== null) return
    setDeletingCatId(id)
    router.delete(`/admin/agenda/categories/${id}`, {
      onFinish: () => {
        setDeletingCatId(null)
        setConfirmDeleteCatId(null)
      },
    })
  }

  function startEditCat(cat: CatActivity) {
    setConfirmDeleteCatId(null)
    setEditingCatError(null)
    setEditingCat(cat.id)
    setEditingName(cat.name)
  }

  function cancelEditCat() {
    setEditingCat(null)
    setEditingName('')
    setEditingCatError(null)
  }

  function saveEditCat(id: number) {
    if (savingCatId !== null) return
    const trimmed = editingName.trim()
    if (trimmed.length < 2) {
      setEditingCatError('Le nom doit contenir au moins 2 caractères.')
      return
    }
    setEditingCatError(null)
    setSavingCatId(id)
    router.put(
      `/admin/agenda/categories/${id}`,
      { name: trimmed },
      {
        onSuccess: () => cancelEditCat(),
        onError: (errs) => setEditingCatError(errs.name || 'Impossible de renommer la catégorie.'),
        onFinish: () => setSavingCatId(null),
      }
    )
  }

  const uniqueDays = Array.from(new Set(agendas.map((a) => a.day))).sort()
  const byDay = uniqueDays.map((dateStr) => ({
    dateStr,
    formattedDay: formatDayHeading(dateStr),
    items: agendas.filter((a) => a.day === dateStr),
  }))

  const weekRangeLabel = formatWeekRangeLabel(week)

  return (
    <>
      <Head title="Agenda — Admin Phila MDT" />
      <AdminLayout title="Gestion de l'agenda">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre de navigation semaine & actions ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-lg border border-[#2E3442] bg-[#0F1115] overflow-hidden">
                <button
                  type="button"
                  onClick={() => shiftWeek(-1)}
                  aria-label="Semaine précédente"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goToCurrentWeek}
                  className="min-h-[44px] px-3.5 border-x border-[#222732] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                >
                  Aujourd'hui
                </button>
                <button
                  type="button"
                  onClick={() => shiftWeek(1)}
                  aria-label="Semaine suivante"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-[14px] font-semibold text-[#F4F4F5] tabular-nums">
                <CalendarIcon size={15} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span className="whitespace-nowrap">{weekRangeLabel}</span>
                <span className="text-[12px] font-normal text-[#A1A1AA] whitespace-nowrap shrink-0">
                  ({week})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteCatId(null)
                  cancelEditCat()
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
                <span>Ajouter un créneau</span>
              </button>
            </div>
          </div>

          {/* ── Programme par jour ── */}
          {byDay.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2E3442] bg-[#161920] px-6 py-12 text-center flex flex-col items-center gap-3">
              <CalendarIcon size={28} aria-hidden="true" className="text-[#8B93A7]" />
              <div className="space-y-1">
                <p className="text-[14px] font-medium text-[#F4F4F5]">
                  Aucun créneau planifié pour cette semaine.
                </p>
                <p className="text-[13px] text-[#A1A1AA] tabular-nums">{weekRangeLabel}</p>
              </div>
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 mt-1 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Planifier le premier créneau</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {byDay.map(({ dateStr, formattedDay, items }) => (
                <section
                  key={dateStr}
                  className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden"
                >
                  <div className="px-4 sm:px-6 py-3 border-b border-[#222732] bg-[#12151B] flex items-center justify-between gap-2">
                    <h2 className="text-[13px] font-semibold text-[#F4F4F5]">{formattedDay}</h2>
                    <span className="text-[12px] text-[#A1A1AA] tabular-nums">
                      {items.length} créneau{items.length > 1 ? 'x' : ''}
                    </span>
                  </div>

                  <div className="divide-y divide-[#222732]">
                    {items.map((c) => (
                      <div
                        key={c.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-4 sm:px-6 py-4 hover:bg-[#1E232E]/60 transition-colors"
                      >
                        <div className="flex items-center gap-2 text-[13px] font-medium text-[#F4F4F5] tabular-nums sm:min-w-[136px] shrink-0">
                          <Clock size={14} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                          <span>{c.hourStart ? c.hourStart.slice(0, 5) : '--:--'}</span>
                          {c.hourEnd && (
                            <>
                              <span aria-hidden="true" className="text-[#8B93A7]">
                                –
                              </span>
                              <span className="text-[#B5BCCB]">{c.hourEnd.slice(0, 5)}</span>
                            </>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-semibold text-[#F4F4F5]">{c.title}</p>
                          <p className="text-[12px] text-[#A1A1AA] mt-0.5 flex items-center gap-1.5">
                            <MapPin size={12} aria-hidden="true" className="shrink-0" />
                            <span className="truncate">{c.place || 'Lieu non précisé'}</span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          {c.catActivity && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#2E3442] bg-[#1E232E] text-[12px] font-medium text-[#E4E4E7]">
                              {c.catActivity.name}
                            </span>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              aria-label={`Modifier le créneau ${c.title}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(c)}
                              aria-label={`Supprimer le créneau ${c.title}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* ── Modale : Ajout / Modification Créneau ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={() => !form.processing && closeModal()}
          title={modal === 'add' ? 'Ajouter un créneau' : 'Modifier le créneau'}
          subtitle="Définissez la date, l'horaire et le lieu du programme."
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
                disabled={form.processing || categories.length === 0}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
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
          <form id={formId} onSubmit={handleSave} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-title`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Titre du programme{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-title`}
                name="title"
                type="text"
                required
                value={form.data.title}
                onChange={(e) => form.setData('title', e.target.value)}
                aria-invalid={Boolean(form.errors.title)}
                aria-describedby={form.errors.title ? `${uid}-title-err` : undefined}
                placeholder="Ex. Culte d'adoration…"
                className={getFieldClass(form.errors.title)}
              />
              {form.errors.title && (
                <p
                  id={`${uid}-title-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.title}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-day`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-day`}
                  name="day"
                  type="date"
                  required
                  value={form.data.day}
                  onChange={(e) => form.setData('day', e.target.value)}
                  aria-invalid={Boolean(form.errors.day)}
                  aria-describedby={form.errors.day ? `${uid}-day-err` : undefined}
                  className={`${getFieldClass(form.errors.day)} cursor-pointer`}
                />
                {form.errors.day && (
                  <p
                    id={`${uid}-day-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.day}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-catActivityId`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Catégorie{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-catActivityId`}
                  name="catActivityId"
                  value={form.data.catActivityId}
                  onChange={(e) => form.setData('catActivityId', Number(e.target.value))}
                  aria-invalid={Boolean(form.errors.catActivityId)}
                  aria-describedby={
                    form.errors.catActivityId ? `${uid}-catActivityId-err` : undefined
                  }
                  className={`${getFieldClass(form.errors.catActivityId)} cursor-pointer`}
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
                {form.errors.catActivityId && (
                  <p
                    id={`${uid}-catActivityId-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.catActivityId}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-hourStart`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Heure de début
                </label>
                <input
                  id={`${uid}-hourStart`}
                  name="hourStart"
                  type="time"
                  value={form.data.hourStart}
                  onChange={(e) => form.setData('hourStart', e.target.value)}
                  aria-invalid={Boolean(form.errors.hourStart)}
                  aria-describedby={form.errors.hourStart ? `${uid}-hourStart-err` : undefined}
                  className={`${getFieldClass(form.errors.hourStart)} cursor-pointer`}
                />
                {form.errors.hourStart && (
                  <p
                    id={`${uid}-hourStart-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.hourStart}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-hourEnd`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Heure de fin
                </label>
                <input
                  id={`${uid}-hourEnd`}
                  name="hourEnd"
                  type="time"
                  value={form.data.hourEnd}
                  onChange={(e) => form.setData('hourEnd', e.target.value)}
                  aria-invalid={Boolean(form.errors.hourEnd)}
                  aria-describedby={form.errors.hourEnd ? `${uid}-hourEnd-err` : undefined}
                  className={`${getFieldClass(form.errors.hourEnd)} cursor-pointer`}
                />
                {form.errors.hourEnd && (
                  <p
                    id={`${uid}-hourEnd-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.hourEnd}</span>
                  </p>
                )}
              </div>
            </div>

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
                value={form.data.place}
                onChange={(e) => form.setData('place', e.target.value)}
                aria-invalid={Boolean(form.errors.place)}
                aria-describedby={form.errors.place ? `${uid}-place-err` : undefined}
                placeholder="Ex. Temple de l'Église — Av. Zoao n°25, Matonge…"
                className={getFieldClass(form.errors.place)}
              />
              {form.errors.place && (
                <p
                  id={`${uid}-place-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.place}</span>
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
          title="Catégories d'activités"
          subtitle="Organisez les types de programmes de l'agenda."
          size="sm"
        >
          <div className="space-y-5">
            <form onSubmit={handleSaveCategory} className="space-y-1.5">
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
                    placeholder="Nouvelle catégorie (ex. Prière)…"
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
                  Aucune catégorie enregistrée.
                </p>
              )}

              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#262B36] bg-[#0F1115]"
                >
                  {editingCat === c.id ? (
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
                        value={editingName}
                        onChange={(e) => {
                          setEditingName(e.target.value)
                          if (editingCatError) setEditingCatError(null)
                        }}
                        aria-invalid={Boolean(editingCatError)}
                        aria-describedby={editingCatError ? `${uid}-edit-cat-err` : undefined}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            saveEditCat(c.id)
                          }
                          if (e.key === 'Escape') {
                            e.preventDefault()
                            e.stopPropagation()
                            if (savingCatId === null) cancelEditCat()
                          }
                        }}
                        className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-md border border-[#E06514] bg-[#161920] text-[14px] text-[#F4F4F5] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditCat(c.id)}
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
                        onClick={cancelEditCat}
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
                            onClick={() => startEditCat(c)}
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

        {/* ── Modale : Suppression Créneau ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selected)}
          onClose={() => !isDeleting && closeModal()}
          title="Supprimer ce créneau"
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
                onClick={handleDelete}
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
              Voulez-vous vraiment supprimer le créneau{' '}
              <strong className="font-semibold text-[#F4F4F5]">« {selected.title} »</strong> ? Cette
              action est irréversible.
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
