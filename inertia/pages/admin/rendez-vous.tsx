import { Head, router, useForm } from '@inertiajs/react'
import { useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import { formatFrenchDate } from '~/utils/media'
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Printer,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'

interface Appointment {
  id: number
  clientName: string
  firstName: string
  lastName: string
  email: string
  phone: string
  date: string
  time: string
  subject: string
  status: 'pending' | 'confirmed' | 'cancelled'
}

interface Props {
  appointments: Appointment[]
}

type ConfirmAction = {
  type: 'confirm' | 'cancel' | 'delete'
  appointment: Appointment
}

function getLocalIsoDate(offsetDays = 0): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getLocalIsoMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function getStatusBadgeClass(status: Appointment['status']): string {
  switch (status) {
    case 'confirmed':
      return 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC] print:border-[#15803D] print:bg-[#F0FDF4] print:text-[#166534]'
    case 'pending':
      return 'border-[#D97706]/35 bg-[#D97706]/12 text-[#FCD34D] print:border-[#B45309] print:bg-[#FFFBEB] print:text-[#92400E]'
    case 'cancelled':
      return 'border-[#DC2626]/35 bg-[#DC2626]/12 text-[#FCA5A5] print:border-[#B91C1C] print:bg-[#FEF2F2] print:text-[#991B1B]'
    default:
      return 'border-[#3F4654] bg-[#1E232E] text-[#B5BCCB] print:border-[#57534E] print:bg-[#F5F3EF] print:text-[#1C1917]'
  }
}

function getStatusLabel(status: Appointment['status']): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmé'
    case 'pending':
      return 'En attente'
    case 'cancelled':
      return 'Annulé'
    default:
      return status
  }
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminAppointments({ appointments = [] }: Props) {
  const uid = useId()
  const rescheduleFormId = `${uid}-reschedule-form`

  const [search, setSearch] = useState('')
  const [filterDate, setFilterDate] = useState<'all' | 'today' | 'tomorrow'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 15

  const [printModal, setPrintModal] = useState(false)
  const [printPeriod, setPrintPeriod] = useState<'jour' | 'semaine' | 'mois' | 'annee'>('mois')
  const [printRef, setPrintRef] = useState(() => getLocalIsoMonth())
  const [printStatus, setPrintStatus] = useState<'all' | 'confirmed' | 'pending' | 'cancelled'>(
    'all'
  )

  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null)
  const [actionModal, setActionModal] = useState<ConfirmAction | null>(null)
  const [isMutating, setIsMutating] = useState(false)

  const rescheduleForm = useForm({
    appointmentDate: '',
    appointmentTime: '',
  })

  function openReschedule(app: Appointment) {
    rescheduleForm.clearErrors()
    rescheduleForm.setData({
      appointmentDate: app.date ? app.date.split('T')[0] : '',
      appointmentTime: (app.time || '').slice(0, 5),
    })
    setRescheduleTarget(app)
  }

  function closeReschedule() {
    setRescheduleTarget(null)
    rescheduleForm.clearErrors()
    rescheduleForm.reset()
  }

  function submitReschedule(e: React.FormEvent) {
    e.preventDefault()
    if (!rescheduleTarget || rescheduleForm.processing) return
    rescheduleForm.patch(`/admin/rendez-vous/${rescheduleTarget.id}/reschedule`, {
      onSuccess: () => closeReschedule(),
    })
  }

  function executeConfirmedAction() {
    if (!actionModal || isMutating) return
    setIsMutating(true)
    const { type, appointment } = actionModal
    const opts = {
      onSuccess: () => setActionModal(null),
      onFinish: () => setIsMutating(false),
    }

    if (type === 'confirm') {
      router.put(`/admin/rendez-vous/${appointment.id}`, { status: 'confirmed' }, opts)
    } else if (type === 'cancel') {
      router.put(`/admin/rendez-vous/${appointment.id}`, { status: 'cancelled' }, opts)
    } else {
      router.delete(`/admin/rendez-vous/${appointment.id}`, opts)
    }
  }

  const todayStr = getLocalIsoDate(0)
  const tomorrowStr = getLocalIsoDate(1)
  const q = search.trim().toLowerCase()

  const filtered = appointments.filter((app) => {
    const matchesSearch =
      !q ||
      (app.clientName || '').toLowerCase().includes(q) ||
      (app.subject || '').toLowerCase().includes(q) ||
      (app.email || '').toLowerCase().includes(q) ||
      (app.phone || '').includes(search.trim())

    if (!matchesSearch) return false
    if (filterDate === 'today') return app.date === todayStr
    if (filterDate === 'tomorrow') return app.date === tomorrowStr
    return true
  })

  const total = filtered.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginatedData = filtered.slice((safeCurrentPage - 1) * perPage, safeCurrentPage * perPage)
  const meta = { total, perPage, currentPage: safeCurrentPage, lastPage, firstPage: 1 }

  const hasActiveFilters = Boolean(search || filterDate !== 'all')

  return (
    <>
      <Head title="Rendez-vous — Admin Phila MDT" />
      <AdminLayout title="Gestion des rendez-vous">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'outils ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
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
                  name="appointment-search"
                  autoComplete="off"
                  aria-label="Rechercher un rendez-vous par nom, motif, e-mail ou téléphone"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Rechercher par nom, motif, e-mail ou téléphone…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                id={`${uid}-date-filter`}
                name="filterDate"
                aria-label="Filtrer par date"
                value={filterDate}
                onChange={(e) => {
                  setFilterDate(e.target.value as 'all' | 'today' | 'tomorrow')
                  setCurrentPage(1)
                }}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Toutes les dates
                </option>
                <option value="today" className="bg-[#0F1115] text-[#F4F4F5]">
                  Aujourd'hui
                </option>
                <option value="tomorrow" className="bg-[#0F1115] text-[#F4F4F5]">
                  Demain
                </option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setFilterDate('all')
                    setCurrentPage(1)
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Réinitialiser</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setPrintModal(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <Printer size={15} aria-hidden="true" />
              <span>Imprimer la liste</span>
            </button>
          </div>

          {/* ── Tableau ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden print:bg-white print:border-[#CBD5E1]">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732] print:border-[#CBD5E1]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] print:text-[#1C1917] flex items-center gap-2">
                <Calendar size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Planning des rendez-vous</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] print:text-[#57534E] tabular-nums">
                  ({total})
                </span>
              </h2>
            </div>

            <div className="overflow-x-auto print:overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222732] bg-[#12151B] print:bg-[#F5F3EF] print:border-[#CBD5E1]">
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] print:text-[#1C1917] whitespace-nowrap"
                    >
                      Demandeur
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] print:text-[#1C1917] whitespace-nowrap"
                    >
                      Date &amp; heure
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] print:text-[#1C1917] whitespace-nowrap"
                    >
                      Motif
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] print:text-[#1C1917] whitespace-nowrap"
                    >
                      Statut
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-right text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap print:hidden"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222732] print:divide-[#CBD5E1]">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-12 text-center text-[14px] text-[#A1A1AA] print:text-[#57534E]"
                      >
                        Aucun rendez-vous trouvé pour cette sélection.
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((app) => (
                      <tr
                        key={app.id}
                        className="hover:bg-[#1E232E]/60 transition-colors print-avoid-break"
                      >
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="space-y-0.5">
                            <div className="text-[14px] font-medium text-[#F4F4F5] print:text-[#1C1917] whitespace-nowrap">
                              {app.clientName}
                            </div>
                            {app.phone && (
                              <div className="flex items-center gap-1.5 text-[12px] text-[#B5BCCB] print:text-[#44403C] tabular-nums whitespace-nowrap">
                                <Phone
                                  size={12}
                                  aria-hidden="true"
                                  className="text-[#8B93A7] shrink-0"
                                />
                                <span>{app.phone}</span>
                              </div>
                            )}
                            {app.email && (
                              <div className="flex items-center gap-1.5 text-[12px] text-[#A1A1AA] print:text-[#57534E] whitespace-nowrap">
                                <Mail
                                  size={12}
                                  aria-hidden="true"
                                  className="text-[#8B93A7] shrink-0"
                                />
                                <span>{app.email}</span>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap tabular-nums">
                          <div className="text-[13px] font-medium text-[#F4F4F5] print:text-[#1C1917]">
                            {formatFrenchDate(app.date) || app.date || '—'}
                          </div>
                          <div className="text-[12px] font-semibold text-[#FDBA74] print:text-[#44403C] mt-0.5">
                            {(app.time || '').slice(0, 5) || '—'}
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 max-w-xs">
                          <span className="text-[13px] text-[#D4D4D8] print:text-[#1C1917] break-words">
                            {app.subject ? `« ${app.subject} »` : '—'}
                          </span>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${getStatusBadgeClass(app.status)}`}
                          >
                            {getStatusLabel(app.status)}
                          </span>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap print:hidden">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => openReschedule(app)}
                              aria-label={`Modifier la date ou l'heure du rendez-vous de ${app.clientName}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>

                            {app.status === 'pending' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionModal({ type: 'confirm', appointment: app })
                                  }
                                  aria-label={`Confirmer le rendez-vous de ${app.clientName}`}
                                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#86EFAC] hover:bg-[#16A34A]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
                                >
                                  <CheckCircle2 size={15} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionModal({ type: 'cancel', appointment: app })
                                  }
                                  aria-label={`Annuler le rendez-vous de ${app.clientName}`}
                                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCD34D] hover:bg-[#D97706]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                                >
                                  <XCircle size={15} aria-hidden="true" />
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => setActionModal({ type: 'delete', appointment: app })}
                              aria-label={`Supprimer la demande de ${app.clientName}`}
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

            {lastPage > 1 && (
              <div className="print:hidden">
                <Pagination meta={meta} onPageChange={(p) => setCurrentPage(p)} />
              </div>
            )}
          </div>
        </div>

        {/* ── Modale : Filtre d'impression ── */}
        <AdminModal
          isOpen={printModal}
          onClose={() => setPrintModal(false)}
          title="Imprimer les rendez-vous"
          subtitle="Configurez la période et le statut pour l'aperçu A4 paysage."
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setPrintModal(false)}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  const url = `/admin/rendez-vous/print?period=${printPeriod}&ref=${encodeURIComponent(printRef)}&status=${printStatus}`
                  window.open(url, '_blank', 'noopener,noreferrer')
                  setPrintModal(false)
                }}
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
              <span
                id={`${uid}-print-period-label`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-2"
              >
                Période
              </span>
              <div
                role="group"
                aria-labelledby={`${uid}-print-period-label`}
                className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              >
                {(
                  [
                    { value: 'jour', label: 'Jour' },
                    { value: 'semaine', label: 'Semaine' },
                    { value: 'mois', label: 'Mois' },
                    { value: 'annee', label: 'Année' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={printPeriod === p.value}
                    onClick={() => {
                      setPrintPeriod(p.value)
                      if (p.value === 'jour' || p.value === 'semaine') {
                        setPrintRef(getLocalIsoDate(0))
                      } else if (p.value === 'mois') {
                        setPrintRef(getLocalIsoMonth())
                      } else {
                        setPrintRef(String(new Date().getFullYear()))
                      }
                    }}
                    className={`min-h-[44px] lg:min-h-[38px] rounded-lg text-[13px] font-semibold border cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                      printPeriod === p.value
                        ? 'bg-[#C35100] border-[#C35100] text-white'
                        : 'bg-[#0F1115] border-[#2E3442] text-[#D4D4D8] hover:border-[#4B5563] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-print-ref`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                {printPeriod === 'jour' && 'Date ciblée'}
                {printPeriod === 'semaine' && 'Jour de référence dans la semaine'}
                {printPeriod === 'mois' && 'Mois'}
                {printPeriod === 'annee' && 'Année'}
              </label>

              {(printPeriod === 'jour' || printPeriod === 'semaine') && (
                <input
                  id={`${uid}-print-ref`}
                  type="date"
                  value={printRef}
                  onChange={(e) => setPrintRef(e.target.value)}
                  className={`${getFieldClass()} cursor-pointer`}
                />
              )}

              {printPeriod === 'mois' && (
                <input
                  id={`${uid}-print-ref`}
                  type="month"
                  placeholder="AAAA-MM"
                  value={printRef}
                  onChange={(e) => setPrintRef(e.target.value)}
                  className={`${getFieldClass()} cursor-pointer`}
                />
              )}

              {printPeriod === 'annee' && (
                <input
                  id={`${uid}-print-ref`}
                  type="number"
                  inputMode="numeric"
                  min={2000}
                  max={2100}
                  value={printRef}
                  onChange={(e) => setPrintRef(e.target.value)}
                  className={`${getFieldClass()} tabular-nums`}
                />
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-print-status`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Statut
              </label>
              <select
                id={`${uid}-print-status`}
                value={printStatus}
                onChange={(e) =>
                  setPrintStatus(e.target.value as 'all' | 'confirmed' | 'pending' | 'cancelled')
                }
                className={`${getFieldClass()} cursor-pointer`}
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les rendez-vous
                </option>
                <option value="confirmed" className="bg-[#0F1115] text-[#F4F4F5]">
                  Confirmés seulement
                </option>
                <option value="pending" className="bg-[#0F1115] text-[#F4F4F5]">
                  En attente seulement
                </option>
                <option value="cancelled" className="bg-[#0F1115] text-[#F4F4F5]">
                  Annulés seulement
                </option>
              </select>
            </div>
          </div>
        </AdminModal>

        {/* ── Modale : Reprogrammer Date & Heure ── */}
        <AdminModal
          isOpen={Boolean(rescheduleTarget)}
          onClose={() => !rescheduleForm.processing && closeReschedule()}
          title="Modifier le rendez-vous"
          subtitle={rescheduleTarget ? rescheduleTarget.clientName : undefined}
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={closeReschedule}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="submit"
                form={rescheduleFormId}
                disabled={rescheduleForm.processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {rescheduleForm.processing ? (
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
          <form id={rescheduleFormId} onSubmit={submitReschedule} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-reschedule-date`}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                <CalendarDays size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                <span>
                  Nouvelle date{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </span>
              </label>
              <input
                id={`${uid}-reschedule-date`}
                name="appointmentDate"
                type="date"
                required
                value={rescheduleForm.data.appointmentDate}
                onChange={(e) => rescheduleForm.setData('appointmentDate', e.target.value)}
                aria-invalid={Boolean(rescheduleForm.errors.appointmentDate)}
                aria-describedby={
                  rescheduleForm.errors.appointmentDate ? `${uid}-reschedule-date-err` : undefined
                }
                className={`${getFieldClass(rescheduleForm.errors.appointmentDate)} cursor-pointer`}
              />
              {rescheduleForm.errors.appointmentDate && (
                <p
                  id={`${uid}-reschedule-date-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{rescheduleForm.errors.appointmentDate}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-reschedule-time`}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                <Clock size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                <span>
                  Nouvelle heure{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </span>
              </label>
              <input
                id={`${uid}-reschedule-time`}
                name="appointmentTime"
                type="time"
                required
                value={rescheduleForm.data.appointmentTime}
                onChange={(e) => rescheduleForm.setData('appointmentTime', e.target.value)}
                aria-invalid={Boolean(rescheduleForm.errors.appointmentTime)}
                aria-describedby={
                  rescheduleForm.errors.appointmentTime ? `${uid}-reschedule-time-err` : undefined
                }
                className={`${getFieldClass(rescheduleForm.errors.appointmentTime)} cursor-pointer`}
              />
              {rescheduleForm.errors.appointmentTime && (
                <p
                  id={`${uid}-reschedule-time-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{rescheduleForm.errors.appointmentTime}</span>
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Confirmation d'action (Confirmer / Annuler / Supprimer) ── */}
        <AdminModal
          isOpen={Boolean(actionModal)}
          onClose={() => !isMutating && setActionModal(null)}
          title={
            actionModal?.type === 'confirm'
              ? 'Confirmer le rendez-vous'
              : actionModal?.type === 'cancel'
                ? 'Annuler le rendez-vous'
                : 'Supprimer la demande'
          }
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                disabled={isMutating}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                disabled={isMutating}
                className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg text-white text-[13px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 ${
                  actionModal?.type === 'confirm'
                    ? 'bg-[#15803D] hover:bg-[#166534] focus-visible:ring-[#86EFAC]'
                    : 'bg-[#DC2626] hover:bg-[#B91C1C] focus-visible:ring-[#F87171]'
                }`}
              >
                {isMutating
                  ? 'Traitement…'
                  : actionModal?.type === 'confirm'
                    ? 'Confirmer'
                    : actionModal?.type === 'cancel'
                      ? 'Marquer annulé'
                      : 'Supprimer'}
              </button>
            </>
          }
        >
          {actionModal && (
            <div className="space-y-2.5 text-[14px] text-[#D4D4D8] leading-relaxed">
              <p>
                {actionModal.type === 'confirm' && (
                  <>
                    Confirmer le rendez-vous de{' '}
                    <strong className="font-semibold text-[#F4F4F5]">
                      {actionModal.appointment.clientName}
                    </strong>{' '}
                    du{' '}
                    <span className="tabular-nums">
                      {formatFrenchDate(actionModal.appointment.date) ||
                        actionModal.appointment.date}
                    </span>{' '}
                    à{' '}
                    <span className="tabular-nums">
                      {(actionModal.appointment.time || '').slice(0, 5)}
                    </span>{' '}
                    ?
                  </>
                )}
                {actionModal.type === 'cancel' && (
                  <>
                    Marquer le rendez-vous de{' '}
                    <strong className="font-semibold text-[#F4F4F5]">
                      {actionModal.appointment.clientName}
                    </strong>{' '}
                    comme annulé ?
                  </>
                )}
                {actionModal.type === 'delete' && (
                  <>
                    Supprimer définitivement la demande de{' '}
                    <strong className="font-semibold text-[#F4F4F5]">
                      {actionModal.appointment.clientName}
                    </strong>{' '}
                    ?
                  </>
                )}
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                {actionModal.type === 'delete'
                  ? 'Cette action est irréversible.'
                  : 'Un e-mail de notification sera envoyé au demandeur.'}
              </p>
            </div>
          )}
        </AdminModal>
      </AdminLayout>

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
            height: auto !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          #app,
          #app > div,
          #app > div > div,
          main {
            display: block !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
            padding: 0 !important;
          }

          aside,
          header {
            display: none !important;
          }
        }
      `}</style>
    </>
  )
}
