import { Head, router, useForm } from '@inertiajs/react'
import { useId, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import { formatFrenchDate, sanitizeMediaUrl } from '~/utils/media'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileImage,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  UploadCloud,
  Video,
  X,
} from 'lucide-react'

interface Asset {
  id: number
  name: string
  filePath: string
  type: 'image' | 'video'
  status: 'active' | 'inactive'
  createdAt: string
}

const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'mov']
const VIDEO_EXTENSIONS = ['mp4', 'webm', 'mov']
const MAX_UPLOAD_BYTES = 35 * 1024 * 1024

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminAssets({ assets = [] }: { assets: Asset[] }) {
  const uid = useId()
  const formId = `${uid}-asset-form`

  const [modalOpen, setModalOpen] = useState(false)
  const [preview, setPreview] = useState<{
    name: string
    url: string
    type: 'image' | 'video'
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Asset | null>(null)
  const [pendingId, setPendingId] = useState<number | null>(null)
  const [clientFileError, setClientFileError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const form = useForm({
    name: '',
    status: 'inactive' as 'active' | 'inactive',
    file: null as File | null,
  })

  function closeUploadModal() {
    setModalOpen(false)
    setClientFileError(null)
    form.clearErrors()
    form.reset()
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function applySelectedFile(file: File | null) {
    setClientFileError(null)
    if (!file) {
      form.setData('file', null)
      return
    }
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ACCEPTED_EXTENSIONS.includes(ext)) {
      setClientFileError('Format non supporté. Utilisez JPG, PNG, GIF, WEBP, MP4, WEBM ou MOV.')
      form.setData('file', null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setClientFileError('Le fichier dépasse la limite maximale de 35 Mo.')
      form.setData('file', null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    form.setData('file', file)
    if (!form.data.name) {
      form.setData('name', file.name.replace(/\.[^/.]+$/, ''))
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    applySelectedFile(e.target.files?.[0] ?? null)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    applySelectedFile(e.dataTransfer.files?.[0] ?? null)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.processing || !form.data.file) return
    form.post('/admin/assets', {
      forceFormData: true,
      onSuccess: () => closeUploadModal(),
    })
  }

  function handleActivate(id: number) {
    if (pendingId !== null) return
    setPendingId(id)
    router.patch(`/admin/assets/${id}/activate`, {}, { onFinish: () => setPendingId(null) })
  }

  function handleDeactivate(id: number) {
    if (pendingId !== null) return
    setPendingId(id)
    router.patch(`/admin/assets/${id}/deactivate`, {}, { onFinish: () => setPendingId(null) })
  }

  function confirmDelete() {
    if (!deleteTarget || pendingId !== null) return
    setPendingId(deleteTarget.id)
    router.delete(`/admin/assets/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
      onFinish: () => setPendingId(null),
    })
  }

  const fileErr = clientFileError || form.errors.file

  return (
    <>
      <Head title="Médias d'accueil — Admin Phila MDT" />
      <AdminLayout title="Médias de l'en-tête d'accueil">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'en-tête ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <ImageIcon size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Visuels de la bannière d'accueil</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({assets.length})
                </span>
              </h2>
              <p className="text-[13px] text-[#A1A1AA] mt-0.5">
                Gérez l'image ou la vidéo affichée en arrière-plan de la page d'accueil.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setClientFileError(null)
                form.clearErrors()
                setModalOpen(true)
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Ajouter un média</span>
            </button>
          </div>

          {/* ── Grille des médias ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {assets.map((asset) => {
              const safeSrc = sanitizeMediaUrl(asset.filePath)
              const isBusy = pendingId === asset.id
              return (
                <article
                  key={asset.id}
                  className={`rounded-xl border bg-[#161920] overflow-hidden flex flex-col h-full transition-colors ${
                    asset.status === 'active'
                      ? 'border-[#C35100]/70'
                      : 'border-[#262B36] hover:border-[#3A4252]'
                  }`}
                >
                  {/* Aperçu 16:9 cliquable */}
                  <button
                    type="button"
                    disabled={!safeSrc}
                    onClick={() =>
                      safeSrc && setPreview({ name: asset.name, url: safeSrc, type: asset.type })
                    }
                    aria-label={`Afficher l'aperçu de ${asset.name}`}
                    className="group relative aspect-video w-full bg-[#0F1115] border-b border-[#222732] flex items-center justify-center overflow-hidden shrink-0 cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                  >
                    {safeSrc ? (
                      asset.type === 'video' ? (
                        <video
                          src={safeSrc}
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                          muted
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={safeSrc}
                          width={480}
                          height={270}
                          loading="lazy"
                          alt={asset.name}
                          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                        />
                      )
                    ) : (
                      <span className="text-[12px] text-[#8B93A7]">Aperçu indisponible</span>
                    )}

                    <span
                      className={`absolute top-3 right-3 inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-semibold ${
                        asset.status === 'active'
                          ? 'border-[#16A34A]/50 bg-[#0F1115]/90 text-[#86EFAC]'
                          : 'border-[#2E3442] bg-[#0F1115]/90 text-[#B5BCCB]'
                      }`}
                    >
                      {asset.status === 'active' ? 'En ligne' : 'Inactif'}
                    </span>

                    {safeSrc && (
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[12px] font-medium text-[#F4F4F5] group-hover:border-[#C35100] group-hover:bg-[#C35100] transition-colors">
                        <Eye size={13} aria-hidden="true" />
                        <span>Aperçu</span>
                      </span>
                    )}
                  </button>

                  {/* Infos & actions */}
                  <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12px] text-[#A1A1AA] mb-1">
                        {asset.type === 'video' ? (
                          <Video size={13} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                        ) : (
                          <ImageIcon
                            size={13}
                            aria-hidden="true"
                            className="text-[#FDBA74] shrink-0"
                          />
                        )}
                        <span>{asset.type === 'video' ? 'Vidéo' : 'Image'}</span>
                      </div>
                      <h3
                        className="text-[15px] font-semibold text-[#F4F4F5] truncate"
                        title={asset.name}
                      >
                        {asset.name}
                      </h3>
                      <p className="text-[12px] text-[#A1A1AA] mt-1 tabular-nums">
                        Ajouté le {formatFrenchDate(asset.createdAt) || '—'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-3.5 border-t border-[#222732]">
                      {asset.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => handleDeactivate(asset.id)}
                          disabled={pendingId !== null}
                          className="flex-1 inline-flex items-center justify-center min-h-[44px] lg:min-h-[38px] px-3 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                        >
                          {isBusy ? 'Mise à jour…' : 'Désactiver'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleActivate(asset.id)}
                          disabled={pendingId !== null}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] lg:min-h-[38px] px-3 rounded-lg border border-[#C35100]/45 bg-[#C35100]/12 text-[13px] font-semibold text-[#FDBA74] hover:bg-[#C35100] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                        >
                          <CheckCircle2 size={14} aria-hidden="true" />
                          <span>{isBusy ? 'Activation…' : 'Activer'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(asset)}
                        disabled={pendingId !== null}
                        aria-label={`Supprimer ${asset.name}`}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[38px] lg:min-h-[38px] rounded-lg border border-[#2E3442] bg-[#0F1115] text-[#B5BCCB] hover:text-[#FCA5A5] hover:border-[#DC2626]/40 hover:bg-[#DC2626]/12 disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}

            <button
              type="button"
              onClick={() => {
                setClientFileError(null)
                form.clearErrors()
                setModalOpen(true)
              }}
              className="rounded-xl border border-dashed border-[#2E3442] bg-[#12151B]/70 hover:border-[#C35100]/70 hover:bg-[#161920] flex flex-col items-center justify-center p-8 text-center min-h-[260px] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <span className="w-11 h-11 rounded-full bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#FDBA74] mb-3">
                <UploadCloud size={20} aria-hidden="true" />
              </span>
              <span className="text-[14px] font-semibold text-[#F4F4F5]">
                Ajouter un nouveau média
              </span>
              <span className="text-[12px] text-[#A1A1AA] mt-1">Image ou vidéo · Max 35 Mo</span>
            </button>
          </div>
        </div>

        {/* ── Modale : Téléversement ── */}
        <AdminModal
          isOpen={modalOpen}
          onClose={() => !form.processing && closeUploadModal()}
          title="Nouveau média d'accueil"
          subtitle="Téléversez une image ou une vidéo de couverture."
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={closeUploadModal}
                disabled={form.processing}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="submit"
                form={formId}
                disabled={form.processing || !form.data.file || Boolean(clientFileError)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {form.processing ? (
                  <>
                    <Loader2
                      size={15}
                      aria-hidden="true"
                      className="animate-spin motion-reduce:animate-none"
                    />
                    <span>Téléversement…</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={15} aria-hidden="true" />
                    <span>Téléverser</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <form id={formId} onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span id={`${uid}-file-label`} className="text-[13px] font-medium text-[#D4D4D8]">
                  Fichier{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </span>
                {form.data.file && (
                  <button
                    type="button"
                    onClick={() => {
                      form.setData('file', null)
                      setClientFileError(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="inline-flex items-center gap-1 min-h-[32px] px-2 -mr-2 rounded-md text-[12px] text-[#FCA5A5] hover:text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                  >
                    <X size={12} aria-hidden="true" />
                    <span>Retirer</span>
                  </button>
                )}
              </div>

              <input
                id={`${uid}-file`}
                name="file"
                ref={fileInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                aria-labelledby={`${uid}-file-label`}
                aria-describedby={fileErr ? `${uid}-file-err` : undefined}
                className={`w-full min-h-[124px] rounded-xl border border-dashed px-4 py-5 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                  fileErr
                    ? 'border-[#F87171] bg-[#DC2626]/10'
                    : form.data.file
                      ? 'border-[#C35100]/70 bg-[#0F1115]'
                      : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                }`}
              >
                {form.data.file ? (
                  <>
                    {VIDEO_EXTENSIONS.includes(
                      form.data.file.name.split('.').pop()?.toLowerCase() ?? ''
                    ) ? (
                      <FileVideo size={28} aria-hidden="true" className="text-[#FDBA74]" />
                    ) : (
                      <FileImage size={28} aria-hidden="true" className="text-[#FDBA74]" />
                    )}
                    <span className="text-[13px] font-medium text-[#F4F4F5] break-all">
                      {form.data.file.name}
                    </span>
                    <span className="text-[12px] text-[#A1A1AA] tabular-nums">
                      {(form.data.file.size / 1024 / 1024).toFixed(1)} Mo
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={26} aria-hidden="true" className="text-[#FDBA74]" />
                    <span className="text-[13px] font-medium text-[#F4F4F5]">
                      Cliquez ou déposez un fichier ici
                    </span>
                    <span className="text-[12px] text-[#A1A1AA]">
                      JPG, PNG, GIF, WEBP, MP4, WEBM ou MOV · Max 35 Mo
                    </span>
                  </>
                )}
              </button>

              {fileErr && (
                <p
                  id={`${uid}-file-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{fileErr}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-name`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Nom du média{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-name`}
                name="name"
                type="text"
                autoComplete="off"
                required
                minLength={2}
                value={form.data.name}
                onChange={(e) => form.setData('name', e.target.value)}
                aria-invalid={Boolean(form.errors.name)}
                aria-describedby={form.errors.name ? `${uid}-name-err` : undefined}
                placeholder="Ex. Fond culte dominical…"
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
              <label
                htmlFor={`${uid}-status`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Statut initial
              </label>
              <select
                id={`${uid}-status`}
                name="status"
                value={form.data.status}
                onChange={(e) => form.setData('status', e.target.value as 'active' | 'inactive')}
                aria-invalid={Boolean(form.errors.status)}
                aria-describedby={form.errors.status ? `${uid}-status-err` : undefined}
                className={`${getFieldClass(form.errors.status)} cursor-pointer`}
              >
                <option value="inactive" className="bg-[#0F1115] text-[#F4F4F5]">
                  Inactif (brouillon)
                </option>
                <option value="active" className="bg-[#0F1115] text-[#F4F4F5]">
                  Actif (mise en ligne immédiate)
                </option>
              </select>
              {form.errors.status && (
                <p
                  id={`${uid}-status-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.status}</span>
                </p>
              )}
            </div>

            {form.data.status === 'active' && (
              <div className="rounded-lg border border-[#D97706]/35 bg-[#D97706]/10 p-3 flex items-start gap-2.5 text-[12px] text-[#FCD34D]">
                <AlertCircle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                <p className="leading-snug">
                  Un seul média peut être actif à la fois. Activer celui-ci désactivera
                  automatiquement le média actuellement en ligne.
                </p>
              </div>
            )}
          </form>
        </AdminModal>

        {/* ── Modale : Aperçu plein cadre ── */}
        <AdminModal
          isOpen={Boolean(preview)}
          onClose={() => setPreview(null)}
          title={preview?.name || 'Aperçu du média'}
          subtitle={preview?.type === 'video' ? 'Vidéo de bannière' : 'Image de bannière'}
          size="xl"
        >
          {preview && (
            <div className="rounded-xl overflow-hidden bg-[#0A0C10] border border-[#262B36] flex items-center justify-center">
              {preview.type === 'video' ? (
                <video
                  src={preview.url}
                  controls
                  muted
                  playsInline
                  className="w-full max-h-[70vh] object-contain"
                />
              ) : (
                <img
                  src={preview.url}
                  alt={preview.name}
                  className="w-full max-h-[70vh] object-contain"
                />
              )}
            </div>
          )}
        </AdminModal>

        {/* ── Modale : Suppression ── */}
        <AdminModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => pendingId === null && setDeleteTarget(null)}
          title="Supprimer ce média"
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={pendingId !== null}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={pendingId !== null}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {pendingId !== null ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {deleteTarget && (
            <div className="space-y-2.5 text-[14px] text-[#D4D4D8] leading-relaxed">
              <p>
                Voulez-vous vraiment supprimer{' '}
                <strong className="font-semibold text-[#F4F4F5]">« {deleteTarget.name} »</strong> ?
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                Le fichier associé sur Cloudinary sera également supprimé.
              </p>
            </div>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
