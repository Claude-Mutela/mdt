import { Head, router, useForm } from '@inertiajs/react'
import { useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import {
  AlertCircle,
  Check,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react'

interface Responsable {
  id: number
  firstname: string
  lastname: string
  typeMember: string | null
}

interface Cellule {
  id: number
  name: string
  description: string | null
  horaire: string | null
  adresse: string | null
  contact: string | null
  responsableId: number | null
  responsable: Responsable | null
}

interface Props {
  cellules: Cellule[]
  responsables: Responsable[]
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

export default function AdminCellules({ cellules = [], responsables = [] }: Props) {
  const uid = useId()
  const formId = `${uid}-cellule-form`

  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 10
  const total = cellules.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginated = cellules.slice((safeCurrentPage - 1) * perPage, safeCurrentPage * perPage)
  const meta = { total, perPage, currentPage: safeCurrentPage, lastPage, firstPage: 1 }

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Cellule | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const form = useForm({
    name: '',
    description: '',
    horaire: '',
    adresse: '',
    contact: '',
    responsableId: '' as string | number,
  })

  function closeModal() {
    setModal(null)
    setSelected(null)
    form.clearErrors()
    form.reset()
  }

  function openAdd() {
    form.reset()
    form.clearErrors()
    setSelected(null)
    setModal('add')
  }

  function openEdit(c: Cellule) {
    form.clearErrors()
    form.setData({
      name: c.name,
      description: c.description || '',
      horaire: c.horaire || '',
      adresse: c.adresse || '',
      contact: c.contact || '',
      responsableId: c.responsableId ?? '',
    })
    setSelected(c)
    setModal('edit')
  }

  function save(e: React.FormEvent) {
    e.preventDefault()
    if (form.processing) return
    if (modal === 'add') {
      form.post('/admin/cellules', { onSuccess: () => closeModal() })
    } else if (modal === 'edit' && selected) {
      form.put(`/admin/cellules/${selected.id}`, { onSuccess: () => closeModal() })
    }
  }

  function destroy() {
    if (!selected || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/cellules/${selected.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  const responsableName = (c: Cellule) =>
    c.responsable ? `${c.responsable.firstname} ${c.responsable.lastname}` : null

  return (
    <>
      <Head title="Cellules — Admin Phila MDT" />
      <AdminLayout title="Gestion des cellules">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'en-tête ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <Users size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Liste des cellules</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({total})
                </span>
              </h2>
              <p className="text-[13px] text-[#A1A1AA] mt-0.5">
                Groupes de vie et cellules de maison rattachés à l'église.
              </p>
            </div>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Ajouter une cellule</span>
            </button>
          </div>

          {/* ── Contenu ── */}
          {cellules.length === 0 ? (
            <div className="rounded-xl border border-[#262B36] bg-[#161920] px-6 py-12 text-center space-y-2">
              <p className="text-[14px] font-medium text-[#D4D4D8]">
                Aucune cellule créée pour le moment.
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                Cliquez sur « Ajouter une cellule » pour enregistrer le premier groupe de vie.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {paginated.map((c) => {
                  const leader = responsableName(c)
                  return (
                    <article
                      key={c.id}
                      className="rounded-xl border border-[#262B36] bg-[#161920] hover:border-[#3A4252] p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              aria-hidden="true"
                              className="w-10 h-10 rounded-lg bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#FDBA74] font-semibold text-[15px] shrink-0 uppercase"
                            >
                              {c.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-[15px] font-semibold text-[#F4F4F5] leading-snug truncate">
                                {c.name}
                              </h3>
                              {leader && (
                                <p className="text-[12px] text-[#FDBA74] font-medium flex items-center gap-1 mt-0.5 truncate">
                                  <UserCheck size={12} aria-hidden="true" className="shrink-0" />
                                  <span className="truncate">{leader}</span>
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              aria-label={`Modifier ${c.name}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(c)
                                setModal('delete')
                              }}
                              aria-label={`Supprimer ${c.name}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {c.description && (
                          <p className="text-[13px] text-[#B5BCCB] leading-relaxed line-clamp-2">
                            {c.description}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 border-t border-[#222732] pt-3.5 text-[13px] text-[#D4D4D8]">
                        {c.horaire && (
                          <div className="flex items-center gap-2">
                            <Clock
                              size={13}
                              aria-hidden="true"
                              className="shrink-0 text-[#8B93A7]"
                            />
                            <span className="truncate">{c.horaire}</span>
                          </div>
                        )}
                        {c.adresse && (
                          <div className="flex items-center gap-2">
                            <MapPin
                              size={13}
                              aria-hidden="true"
                              className="shrink-0 text-[#8B93A7]"
                            />
                            <span className="truncate">{c.adresse}</span>
                          </div>
                        )}
                        {c.contact && (
                          <div className="flex items-center gap-2 tabular-nums">
                            <Phone
                              size={13}
                              aria-hidden="true"
                              className="shrink-0 text-[#8B93A7]"
                            />
                            <span className="truncate">{c.contact}</span>
                          </div>
                        )}
                        {!c.horaire && !c.adresse && !c.contact && (
                          <p className="text-[12px] text-[#8B93A7] italic">
                            Aucun détail pratique renseigné.
                          </p>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>

              {lastPage > 1 && (
                <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden [&>div]:border-t-0">
                  <Pagination meta={meta} onPageChange={(p) => setCurrentPage(p)} />
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Modale : Ajout / Modification ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={() => !form.processing && closeModal()}
          title={modal === 'add' ? 'Ajouter une cellule' : 'Modifier la cellule'}
          subtitle="Renseignez l'horaire, le lieu de rencontre et le contact."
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
                disabled={form.processing}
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
          <form id={formId} onSubmit={save} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-name`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Nom de la cellule{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={form.data.name}
                onChange={(e) => form.setData('name', e.target.value)}
                aria-invalid={Boolean(form.errors.name)}
                aria-describedby={form.errors.name ? `${uid}-name-err` : undefined}
                placeholder="Ex. Cellule Espoir — Lemba…"
                className={getFieldClass(form.errors.name)}
              />
              {form.errors.name && (
                <p
                  id={`${uid}-name-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.name}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`${uid}-responsableId`}
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Responsable
                </label>
                <span className="text-[12px] text-[#A1A1AA]">Optionnel</span>
              </div>
              <select
                id={`${uid}-responsableId`}
                name="responsableId"
                value={form.data.responsableId}
                onChange={(e) => form.setData('responsableId', e.target.value)}
                aria-invalid={Boolean(form.errors.responsableId)}
                aria-describedby={
                  form.errors.responsableId ? `${uid}-responsableId-err` : undefined
                }
                className={`${getFieldClass(form.errors.responsableId)} cursor-pointer`}
              >
                <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                  Aucun responsable
                </option>
                {responsables.map((r) => (
                  <option key={r.id} value={r.id} className="bg-[#0F1115] text-[#F4F4F5]">
                    {r.lastname.toUpperCase()} {r.firstname}
                    {r.typeMember ? ` (${r.typeMember})` : ''}
                  </option>
                ))}
              </select>
              {form.errors.responsableId && (
                <p
                  id={`${uid}-responsableId-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.responsableId}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-description`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Description{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <textarea
                id={`${uid}-description`}
                name="description"
                rows={2}
                required
                maxLength={500}
                value={form.data.description}
                onChange={(e) => form.setData('description', e.target.value)}
                aria-invalid={Boolean(form.errors.description)}
                aria-describedby={form.errors.description ? `${uid}-description-err` : undefined}
                placeholder="Brève description de la cellule…"
                className={getTextareaClass(form.errors.description)}
              />
              {form.errors.description && (
                <p
                  id={`${uid}-description-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.description}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-horaire`}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  <Clock size={13} aria-hidden="true" className="text-[#A1A1AA]" />
                  <span>
                    Horaire{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </span>
                </label>
                <input
                  id={`${uid}-horaire`}
                  name="horaire"
                  type="text"
                  required
                  maxLength={200}
                  value={form.data.horaire}
                  onChange={(e) => form.setData('horaire', e.target.value)}
                  aria-invalid={Boolean(form.errors.horaire)}
                  aria-describedby={form.errors.horaire ? `${uid}-horaire-err` : undefined}
                  placeholder="Ex. Vendredi 18h00…"
                  className={getFieldClass(form.errors.horaire)}
                />
                {form.errors.horaire && (
                  <p
                    id={`${uid}-horaire-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.horaire}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-contact`}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  <Phone size={13} aria-hidden="true" className="text-[#A1A1AA]" />
                  <span>
                    Contact{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </span>
                </label>
                <input
                  id={`${uid}-contact`}
                  name="contact"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  value={form.data.contact}
                  onChange={(e) => form.setData('contact', e.target.value)}
                  aria-invalid={Boolean(form.errors.contact)}
                  aria-describedby={
                    form.errors.contact ? `${uid}-contact-err` : `${uid}-contact-hint`
                  }
                  placeholder="Ex. 0812345678…"
                  className={`${getFieldClass(form.errors.contact)} tabular-nums`}
                />
                <p id={`${uid}-contact-hint`} className="mt-1 text-[12px] text-[#A1A1AA]">
                  10 chiffres sans espaces.
                </p>
                {form.errors.contact && (
                  <p
                    id={`${uid}-contact-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.contact}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-adresse`}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                <MapPin size={13} aria-hidden="true" className="text-[#A1A1AA]" />
                <span>
                  Adresse{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </span>
              </label>
              <input
                id={`${uid}-adresse`}
                name="adresse"
                type="text"
                required
                maxLength={300}
                value={form.data.adresse}
                onChange={(e) => form.setData('adresse', e.target.value)}
                aria-invalid={Boolean(form.errors.adresse)}
                aria-describedby={form.errors.adresse ? `${uid}-adresse-err` : undefined}
                placeholder="Ex. 12, Av. de la Paix, Lemba — Kinshasa…"
                className={getFieldClass(form.errors.adresse)}
              />
              {form.errors.adresse && (
                <p
                  id={`${uid}-adresse-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.adresse}</span>
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Suppression ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selected)}
          onClose={() => !isDeleting && closeModal()}
          title="Supprimer cette cellule"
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
                onClick={destroy}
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
              Voulez-vous vraiment supprimer la cellule{' '}
              <strong className="font-semibold text-[#F4F4F5]">« {selected.name} »</strong> ? Cette
              action est irréversible.
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
