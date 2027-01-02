import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import CloudinaryImage from '../../components/CloudinaryImage'
import { sanitizeMediaUrl } from '~/utils/media'
import {
  AlertCircle,
  Check,
  FileText,
  ImageIcon,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react'

interface Ministry {
  id: number
  name: string | null
  slug: string | null
  description: string | null
  content: string | null
  coverImg: string | null
  badgeColor: string | null
  tag: string | null
}

const COULEURS = [
  { label: 'Bleu', value: 'bg-blue-500' },
  { label: 'Vert', value: 'bg-green-500' },
  { label: 'Violet', value: 'bg-purple-500' },
  { label: 'Rose', value: 'bg-pink-500' },
  { label: 'Orange', value: 'bg-orange-500' },
  { label: 'Cyan', value: 'bg-cyan-500' },
]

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

export default function AdminMinisteres({ ministries = [] }: { ministries: Ministry[] }) {
  const uid = useId()
  const formId = `${uid}-ministry-form`

  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 10
  const total = ministries.length
  const lastPage = Math.max(1, Math.ceil(total / perPage))
  const safeCurrentPage = Math.min(currentPage, lastPage)
  const paginatedMinistries = ministries.slice(
    (safeCurrentPage - 1) * perPage,
    safeCurrentPage * perPage
  )
  const meta = { total, perPage, currentPage: safeCurrentPage, lastPage, firstPage: 1 }

  const [minModal, setMinModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selectedMin, setSelectedMin] = useState<Ministry | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const coverInputRef = useRef<HTMLInputElement>(null)

  const minForm = useForm({
    name: '',
    description: '',
    content: '',
    coverImg: null as File | null,
    badgeColor: 'bg-blue-500',
    tag: '',
  })

  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (minForm.data.coverImg) {
      const url = URL.createObjectURL(minForm.data.coverImg)
      setPreview(url)
      return () => URL.revokeObjectURL(url)
    } else if (selectedMin?.coverImg) {
      setPreview(sanitizeMediaUrl(selectedMin.coverImg))
    } else {
      setPreview(null)
    }
  }, [minForm.data.coverImg, selectedMin])

  function closeModal() {
    setMinModal(null)
    setSelectedMin(null)
    minForm.clearErrors()
    minForm.reset()
    if (coverInputRef.current) coverInputRef.current.value = ''
  }

  function openAddMin() {
    minForm.reset()
    minForm.clearErrors()
    if (coverInputRef.current) coverInputRef.current.value = ''
    setSelectedMin(null)
    setMinModal('add')
  }

  function openEditMin(m: Ministry) {
    minForm.clearErrors()
    if (coverInputRef.current) coverInputRef.current.value = ''
    minForm.setData({
      name: m.name || '',
      description: m.description || '',
      content: m.content || '',
      coverImg: null,
      badgeColor: m.badgeColor || 'bg-blue-500',
      tag: m.tag || '',
    })
    setSelectedMin(m)
    setMinModal('edit')
  }

  function saveMin(e: React.FormEvent) {
    e.preventDefault()
    if (minForm.processing) return
    if (minModal === 'add') {
      minForm.post('/admin/ministeres', {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    } else if (minModal === 'edit' && selectedMin) {
      minForm.post(`/admin/ministeres/${selectedMin.id}?_method=PUT`, {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    }
  }

  function deleteMin() {
    if (!selectedMin || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/ministeres/${selectedMin.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  return (
    <>
      <Head title="Ministères — Admin Phila MDT" />
      <AdminLayout title="Gestion des ministères">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'en-tête ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <Layers size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Liste des ministères</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({total})
                </span>
              </h2>
              <p className="text-[13px] text-[#A1A1AA] mt-0.5">
                Départements et ministères spécifiques de l'église.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddMin}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Ajouter un ministère</span>
            </button>
          </div>

          {/* ── Contenu ── */}
          {ministries.length === 0 ? (
            <div className="rounded-xl border border-[#262B36] bg-[#161920] px-6 py-12 text-center space-y-2">
              <p className="text-[14px] font-medium text-[#D4D4D8]">
                Aucun ministère créé pour le moment.
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                Ajoutez un premier ministère pour l'afficher sur le site public.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {paginatedMinistries.map((m) => {
                  const displayName = m.name || 'Ministère sans nom'
                  const safeCover = sanitizeMediaUrl(m.coverImg)
                  return (
                    <article
                      key={m.id}
                      className="rounded-xl border border-[#262B36] bg-[#161920] hover:border-[#3A4252] p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          {safeCover ? (
                            <CloudinaryImage
                              src={safeCover}
                              width={96}
                              height={96}
                              alt={displayName}
                              className="w-12 h-12 rounded-lg object-cover border border-[#2E3442] shrink-0"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="w-12 h-12 rounded-lg bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#F4F4F5] font-semibold text-[16px] shrink-0 uppercase"
                            >
                              {displayName.charAt(0)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                aria-hidden="true"
                                className={`w-2 h-2 rounded-full shrink-0 ${m.badgeColor || 'bg-[#C35100]'}`}
                              />
                              <h3 className="text-[15px] font-semibold text-[#F4F4F5] truncate">
                                {displayName}
                              </h3>
                            </div>
                            {m.tag && (
                              <span className="block mt-1 text-[12px] text-[#A1A1AA] truncate">
                                {m.tag}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditMin(m)}
                            aria-label={`Modifier ${displayName}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMin(m)
                              setMinModal('delete')
                            }}
                            aria-label={`Supprimer ${displayName}`}
                            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <p className="text-[13px] text-[#B5BCCB] leading-relaxed line-clamp-2">
                        {m.description || 'Aucune description renseignée.'}
                      </p>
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
          isOpen={minModal === 'add' || minModal === 'edit'}
          onClose={() => !minForm.processing && closeModal()}
          title={minModal === 'add' ? 'Ajouter un ministère' : 'Modifier le ministère'}
          subtitle="Définissez la présentation publique et le visuel du département."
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
                disabled={minForm.processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {minForm.processing ? (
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
          <form id={formId} onSubmit={saveMin} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-name`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Nom du ministère{' '}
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
                  value={minForm.data.name}
                  onChange={(e) => minForm.setData('name', e.target.value)}
                  aria-invalid={Boolean(minForm.errors.name)}
                  aria-describedby={minForm.errors.name ? `${uid}-name-err` : undefined}
                  placeholder="Ex. Chorale Phila…"
                  className={getFieldClass(minForm.errors.name)}
                />
                {minForm.errors.name && (
                  <p
                    id={`${uid}-name-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{minForm.errors.name}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-tag`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Étiquette / Pôle
                </label>
                <input
                  id={`${uid}-tag`}
                  name="tag"
                  type="text"
                  value={minForm.data.tag}
                  onChange={(e) => minForm.setData('tag', e.target.value)}
                  aria-invalid={Boolean(minForm.errors.tag)}
                  aria-describedby={minForm.errors.tag ? `${uid}-tag-err` : undefined}
                  placeholder="Ex. Louange…"
                  className={getFieldClass(minForm.errors.tag)}
                />
                {minForm.errors.tag && (
                  <p
                    id={`${uid}-tag-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{minForm.errors.tag}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Image de couverture */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  id={`${uid}-coverImg-label`}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8]"
                >
                  <ImageIcon size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                  <span>Image de couverture</span>
                </span>
                {minForm.data.coverImg && (
                  <button
                    type="button"
                    onClick={() => {
                      minForm.setData('coverImg', null)
                      if (coverInputRef.current) coverInputRef.current.value = ''
                    }}
                    className="inline-flex items-center min-h-[32px] px-2 -mr-2 rounded-md text-[12px] text-[#FCA5A5] hover:text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                  >
                    Retirer l'image
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                <input
                  id={`${uid}-coverImg`}
                  name="coverImg"
                  type="file"
                  ref={coverInputRef}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    minForm.setData('coverImg', e.target.files ? e.target.files[0] : null)
                  }
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  aria-labelledby={`${uid}-coverImg-label`}
                  aria-describedby={minForm.errors.coverImg ? `${uid}-coverImg-err` : undefined}
                  className={`flex-1 min-h-[104px] rounded-xl border border-dashed px-4 py-4 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                    minForm.errors.coverImg
                      ? 'border-[#F87171] bg-[#DC2626]/10'
                      : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                  }`}
                >
                  <Upload size={20} aria-hidden="true" className="text-[#FDBA74]" />
                  <span className="text-[13px] font-medium text-[#F4F4F5] max-w-full truncate">
                    {minForm.data.coverImg
                      ? minForm.data.coverImg.name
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
                      alt="Aperçu de la couverture"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              {minForm.errors.coverImg && (
                <p
                  id={`${uid}-coverImg-err`}
                  role="alert"
                  className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{minForm.errors.coverImg}</span>
                </p>
              )}
            </div>

            {/* Couleur de repère */}
            <div>
              <span
                id={`${uid}-badgeColor-label`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-2"
              >
                Couleur de repère
              </span>
              <div
                role="group"
                aria-labelledby={`${uid}-badgeColor-label`}
                className="flex items-center gap-2 flex-wrap"
              >
                {COULEURS.map(({ label, value }) => {
                  const selected = minForm.data.badgeColor === value
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-label={`Couleur ${label}`}
                      aria-pressed={selected}
                      onClick={() => minForm.setData('badgeColor', value)}
                      className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg border cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                        selected
                          ? 'border-[#F4F4F5] bg-[#1E232E]'
                          : 'border-[#2E3442] bg-[#0F1115] hover:border-[#4B5563]'
                      }`}
                    >
                      <span aria-hidden="true" className={`w-5 h-5 rounded-full ${value}`} />
                    </button>
                  )
                })}
              </div>
              {minForm.errors.badgeColor && (
                <p
                  id={`${uid}-badgeColor-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{minForm.errors.badgeColor}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-description`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Description courte
              </label>
              <textarea
                id={`${uid}-description`}
                name="description"
                rows={2}
                value={minForm.data.description}
                onChange={(e) => minForm.setData('description', e.target.value)}
                aria-invalid={Boolean(minForm.errors.description)}
                aria-describedby={minForm.errors.description ? `${uid}-description-err` : undefined}
                placeholder="Une brève introduction…"
                className={getTextareaClass(minForm.errors.description)}
              />
              {minForm.errors.description && (
                <p
                  id={`${uid}-description-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{minForm.errors.description}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-content`}
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                <FileText size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                <span>Contenu complet</span>
              </label>
              <textarea
                id={`${uid}-content`}
                name="content"
                rows={4}
                value={minForm.data.content}
                onChange={(e) => minForm.setData('content', e.target.value)}
                aria-invalid={Boolean(minForm.errors.content)}
                aria-describedby={minForm.errors.content ? `${uid}-content-err` : undefined}
                placeholder="Présentation détaillée du ministère, de sa mission et de ses rendez-vous…"
                className={getTextareaClass(minForm.errors.content)}
              />
              {minForm.errors.content && (
                <p
                  id={`${uid}-content-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{minForm.errors.content}</span>
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Suppression ── */}
        <AdminModal
          isOpen={minModal === 'delete' && Boolean(selectedMin)}
          onClose={() => !isDeleting && closeModal()}
          title="Supprimer ce ministère"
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
                onClick={deleteMin}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selectedMin && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment supprimer le ministère{' '}
              <strong className="font-semibold text-[#F4F4F5]">
                « {selectedMin.name || 'Ministère sans nom'} »
              </strong>{' '}
              ? Cette action est irréversible.
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
