import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import CloudinaryImage from '../../components/CloudinaryImage'
import { formatFrenchDate, sanitizeMediaUrl } from '~/utils/media'
import {
  getYoutubeVideoId as getYoutubeId,
  getYoutubeThumbnailUrl as getYoutubeThumbnail,
  getYoutubeEmbedUrl,
  isImageUrl,
} from '~/utils/youtube'
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Link as LinkIcon,
  Loader2,
  Mic,
  Music,
  Pencil,
  Play,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  User2,
  Video,
  X,
} from 'lucide-react'

type FormatMedia = 'audio' | 'video' | 'texte' | 'podcast'

interface CatMedia {
  id: number
  name: string
}

interface Media {
  id: number
  title: string
  format: FormatMedia
  file: string | null
  urlFile: string | null
  orateur: string | null
  duration: number | null
  date: string | null
  catMediaId: number
  catMedia: CatMedia | null
  createdAt: string
}

interface AdminMediasProps {
  medias: Media[]
  categories: CatMedia[]
  meta: {
    total: number
    perPage: number
    currentPage: number
    lastPage: number
    firstPage: number
  }
  filters: {
    search: string
    catId: string
  }
}

const FORMAT_LABELS: Record<FormatMedia, string> = {
  video: 'Vidéo',
  audio: 'Audio',
  podcast: 'Podcast',
  texte: 'Document',
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

function getFormatIcon(format: FormatMedia, size = 18) {
  switch (format) {
    case 'video':
      return <Video size={size} aria-hidden="true" />
    case 'audio':
      return <Music size={size} aria-hidden="true" />
    case 'podcast':
      return <Mic size={size} aria-hidden="true" />
    case 'texte':
      return <FileText size={size} aria-hidden="true" />
  }
}

export default function AdminMedias({
  medias = [],
  categories = [],
  meta,
  filters,
}: AdminMediasProps) {
  const uid = useId()
  const mediaFormId = `${uid}-media-form`

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | 'category' | null>(null)
  const [selectedMedia, setSelectedMedia] = useState<Media | null>(null)
  const [selectedCat, setSelectedCat] = useState<CatMedia | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null)
  const [searchFilter, setSearchFilter] = useState(filters?.search || '')
  const [catFilter, setCatFilter] = useState(filters?.catId || 'all')
  const [submitErrors, setSubmitErrors] = useState<Record<string, string>>({})
  const [isSavingMedia, setIsSavingMedia] = useState(false)
  const [isDeletingMedia, setIsDeletingMedia] = useState(false)
  const [playingMedia, setPlayingMedia] = useState<Media | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isMounted = useRef(false)

  // Recherche avec debounce (évite une requête Inertia à chaque frappe)
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true
      return
    }

    const timer = setTimeout(() => {
      router.get(
        '/admin/medias',
        { search: searchFilter, catId: catFilter, page: 1 },
        { preserveState: true, replace: true }
      )
    }, 300)

    return () => clearTimeout(timer)
  }, [searchFilter, catFilter])

  const catForm = useForm({
    name: '',
  })

  const mediaForm = useForm({
    title: '',
    format: 'video' as FormatMedia,
    orateur: '',
    durationMin: '',
    date: '',
    catMediaId: categories.length > 0 ? categories[0].id : 0,
    urlFile: '',
    file: null as File | null,
  })

  function handlePlayMedia(m: Media) {
    if (m.format === 'texte') {
      const safeLink = sanitizeMediaUrl(m.file) || sanitizeMediaUrl(m.urlFile)
      if (safeLink) {
        window.open(safeLink, '_blank', 'noopener,noreferrer')
      }
      return
    }
    setPlayingMedia(m)
  }

  function handlePageChange(page: number) {
    router.get(
      '/admin/medias',
      { search: searchFilter, catId: catFilter, page },
      { preserveState: true }
    )
  }

  function openAdd() {
    mediaForm.reset()
    mediaForm.clearErrors()
    setSubmitErrors({})
    if (fileInputRef.current) fileInputRef.current.value = ''
    mediaForm.setData({
      title: '',
      format: 'video',
      orateur: '',
      durationMin: '',
      date: '',
      catMediaId: categories.length > 0 ? categories[0].id : 0,
      urlFile: '',
      file: null,
    })
    setSelectedMedia(null)
    setModal('add')
  }

  function openEdit(m: Media) {
    mediaForm.clearErrors()
    setSubmitErrors({})
    if (fileInputRef.current) fileInputRef.current.value = ''
    setSelectedMedia(m)
    mediaForm.setData({
      title: m.title,
      format: m.format,
      orateur: m.orateur || '',
      durationMin: m.duration ? String(Math.round(m.duration / 60)) : '',
      date: m.date || '',
      catMediaId: m.catMediaId,
      urlFile: m.urlFile || '',
      file: null,
    })
    setModal('edit')
  }

  function openDelete(m: Media) {
    setSelectedMedia(m)
    setModal('delete')
  }

  function closeModal() {
    setModal(null)
    setSelectedMedia(null)
    setSelectedCat(null)
    setConfirmDeleteCatId(null)
    setSubmitErrors({})
    if (fileInputRef.current) fileInputRef.current.value = ''
    mediaForm.clearErrors()
    mediaForm.reset()
    catForm.clearErrors()
    catForm.reset()
  }

  function handleSaveMedia(e: React.FormEvent) {
    e.preventDefault()
    if (isSavingMedia) return

    const durationSec = mediaForm.data.durationMin ? Number(mediaForm.data.durationMin) * 60 : null

    const dataToSend = {
      title: mediaForm.data.title,
      format: mediaForm.data.format,
      orateur: mediaForm.data.orateur || undefined,
      duration: durationSec || undefined,
      date: mediaForm.data.date || undefined,
      catMediaId: mediaForm.data.catMediaId,
      urlFile: mediaForm.data.urlFile || undefined,
      file: mediaForm.data.file,
    }

    const endpoint =
      modal === 'edit' && selectedMedia
        ? `/admin/medias/${selectedMedia.id}?_method=PUT`
        : '/admin/medias'

    setSubmitErrors({})
    setIsSavingMedia(true)
    router.post(endpoint, dataToSend as any, {
      forceFormData: true,
      onSuccess: () => closeModal(),
      onError: (errs) => setSubmitErrors(errs),
      onFinish: () => setIsSavingMedia(false),
    })
  }

  function handleDeleteMedia() {
    if (!selectedMedia || isDeletingMedia) return
    setIsDeletingMedia(true)
    router.delete(`/admin/medias/${selectedMedia.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeletingMedia(false),
    })
  }

  function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault()
    if (catForm.processing) return
    if (selectedCat) {
      catForm.put(`/admin/medias/categories/${selectedCat.id}`, {
        onSuccess: () => {
          setSelectedCat(null)
          catForm.reset()
          catForm.clearErrors()
        },
      })
    } else {
      catForm.post('/admin/medias/categories', {
        onSuccess: () => {
          catForm.reset()
          catForm.clearErrors()
        },
      })
    }
  }

  function startEditCategory(cat: CatMedia) {
    setConfirmDeleteCatId(null)
    setSelectedCat(cat)
    catForm.setData('name', cat.name)
    catForm.clearErrors()
  }

  function confirmDeleteCategory(catId: number) {
    if (deletingCatId !== null) return
    setDeletingCatId(catId)
    router.delete(`/admin/medias/categories/${catId}`, {
      onFinish: () => {
        setDeletingCatId(null)
        setConfirmDeleteCatId(null)
      },
    })
  }

  const titleErr = submitErrors.title || mediaForm.errors.title
  const formatErr = submitErrors.format || mediaForm.errors.format
  const catErr = submitErrors.catMediaId || mediaForm.errors.catMediaId
  const orateurErr = submitErrors.orateur || mediaForm.errors.orateur
  const dateErr = submitErrors.date || mediaForm.errors.date
  const durationErr = submitErrors.duration || (mediaForm.errors as Record<string, string>).duration
  const urlErr = submitErrors.urlFile || mediaForm.errors.urlFile
  const fileErr = submitErrors.file || mediaForm.errors.file

  const playingPlayableFile =
    playingMedia?.file && !isImageUrl(playingMedia.file) ? playingMedia.file : null
  const playingSafeSourceUrl = sanitizeMediaUrl(playingMedia?.urlFile)
  const playingAudioSrc = playingPlayableFile || playingSafeSourceUrl

  return (
    <>
      <Head title="Médias — Admin Phila MDT" />
      <AdminLayout title="Gestion de la médiathèque">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre d'outils & filtres ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B93A7] pointer-events-none"
                />
                <input
                  type="search"
                  name="media-search"
                  autoComplete="off"
                  aria-label="Rechercher un média par titre ou orateur"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Rechercher par titre ou orateur…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                aria-label="Filtrer par catégorie"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="min-h-[44px] min-w-[190px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Toutes les catégories
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#0F1115] text-[#F4F4F5]">
                    {c.name}
                  </option>
                ))}
              </select>

              {(searchFilter || catFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchFilter('')
                    setCatFilter('all')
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
                  setSelectedCat(null)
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
                <span>Ajouter un média</span>
              </button>
            </div>
          </div>

          {/* ── Grille des médias (aspect-video strict & cartes flex-col h-full) ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {medias.map((m) => {
              const ytThumb = m.urlFile ? getYoutubeThumbnail(m.urlFile, 'maxres') : null
              const hasUploadedImage = Boolean(m.file && isImageUrl(m.file))
              const hasUploadedVideo = Boolean(m.file && m.format === 'video')

              return (
                <article
                  key={m.id}
                  className="group rounded-xl border border-[#262B36] bg-[#161920] hover:border-[#3A4252] overflow-hidden flex flex-col h-full transition-colors"
                >
                  {/* Vignette 16:9 cliquable au clavier */}
                  <button
                    type="button"
                    onClick={() => handlePlayMedia(m)}
                    aria-label={
                      m.format === 'texte' ? `Ouvrir le document ${m.title}` : `Lire ${m.title}`
                    }
                    className="relative aspect-video w-full bg-[#0F1115] border-b border-[#222732] flex items-center justify-center overflow-hidden shrink-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                  >
                    {hasUploadedImage && m.file ? (
                      <CloudinaryImage
                        src={m.file}
                        width={480}
                        height={270}
                        alt={m.title}
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    ) : hasUploadedVideo && m.file ? (
                      <video
                        src={m.file}
                        className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                        muted
                        preload="metadata"
                      />
                    ) : ytThumb ? (
                      <img
                        src={ytThumb}
                        width={480}
                        height={270}
                        loading="lazy"
                        alt={m.title}
                        onError={(e) => {
                          const target = e.currentTarget
                          if (target.src.includes('maxresdefault.jpg')) {
                            target.src = target.src.replace('maxresdefault.jpg', 'hqdefault.jpg')
                          }
                        }}
                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2.5 text-[#8B93A7] group-hover:text-[#FDBA74] transition-colors">
                        {getFormatIcon(m.format, 32)}
                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em]">
                          {FORMAT_LABELS[m.format]}
                        </span>
                      </div>
                    )}

                    {/* Badge format discret */}
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[11px] font-semibold text-[#F4F4F5]">
                      {getFormatIcon(m.format, 12)}
                      <span>{FORMAT_LABELS[m.format]}</span>
                    </span>

                    {m.urlFile && (
                      <span
                        title="Lien externe associé"
                        className="absolute top-3 right-3 inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[#B5BCCB]"
                      >
                        <LinkIcon size={12} aria-hidden="true" />
                      </span>
                    )}

                    {/* Indicateur de lecture discret en bas à gauche */}
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[12px] font-medium text-[#F4F4F5] group-hover:border-[#C35100] group-hover:bg-[#C35100] transition-colors">
                      {m.format === 'texte' ? (
                        <>
                          <ExternalLink size={12} aria-hidden="true" />
                          <span>Ouvrir</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} aria-hidden="true" className="fill-current" />
                          <span>Lire</span>
                        </>
                      )}
                    </span>

                    {(m.duration ?? 0) > 0 && (
                      <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[12px] font-medium text-[#F4F4F5] tabular-nums">
                        {Math.round((m.duration ?? 0) / 60)} min
                      </span>
                    )}
                  </button>

                  {/* Corps métadonnées */}
                  <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Tag size={12} aria-hidden="true" className="text-[#A1A1AA] shrink-0" />
                        <span className="text-[12px] font-medium text-[#A1A1AA] truncate">
                          {m.catMedia ? m.catMedia.name : 'Sans catégorie'}
                        </span>
                      </div>
                      <h3
                        className="text-[15px] font-semibold text-[#F4F4F5] leading-snug line-clamp-2"
                        title={m.title}
                      >
                        {m.title}
                      </h3>
                    </div>

                    <div className="pt-3.5 border-t border-[#222732] flex items-end justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        {m.orateur && (
                          <p className="text-[13px] text-[#D4D4D8] font-medium flex items-center gap-1.5">
                            <User2
                              size={13}
                              aria-hidden="true"
                              className="text-[#8B93A7] shrink-0"
                            />
                            <span className="truncate">{m.orateur}</span>
                          </p>
                        )}
                        <p className="text-[12px] text-[#A1A1AA] flex items-center gap-1.5 tabular-nums">
                          <CalendarDays
                            size={12}
                            aria-hidden="true"
                            className="text-[#8B93A7] shrink-0"
                          />
                          <span>{m.date ? formatFrenchDate(m.date) : 'Date non définie'}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          aria-label={`Modifier ${m.title}`}
                          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                        >
                          <Pencil size={15} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDelete(m)}
                          aria-label={`Supprimer ${m.title}`}
                          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })}

            {/* Carte d'ajout clavier-accessible */}
            <button
              type="button"
              onClick={openAdd}
              className="rounded-xl border border-dashed border-[#2E3442] bg-[#12151B]/70 hover:border-[#C35100]/70 hover:bg-[#161920] flex flex-col items-center justify-center p-8 text-center min-h-[260px] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <span className="w-11 h-11 rounded-full bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#FDBA74] mb-3">
                <Plus size={20} aria-hidden="true" />
              </span>
              <span className="text-[14px] font-semibold text-[#F4F4F5]">
                Ajouter un nouveau média
              </span>
              <span className="text-[12px] text-[#A1A1AA] mt-1">
                Vidéo, audio, podcast ou document
              </span>
            </button>
          </div>

          {medias.length === 0 && (
            <div className="rounded-xl border border-[#262B36] bg-[#161920] px-6 py-8 text-center text-[14px] text-[#A1A1AA]">
              Aucun média ne correspond aux critères sélectionnés.
            </div>
          )}

          {/* ── Pagination ── */}
          {meta && meta.lastPage > 1 && (
            <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden [&>div]:border-t-0">
              <Pagination meta={meta} onPageChange={handlePageChange} />
            </div>
          )}
        </div>

        {/* ── Modale : Ajout / Modification Média ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={closeModal}
          title={modal === 'add' ? 'Ajouter un média' : 'Modifier le média'}
          subtitle="Renseignez les métadonnées et associez un lien ou un fichier."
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
                form={mediaFormId}
                disabled={isSavingMedia}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151B]"
              >
                {isSavingMedia ? (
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
          <form id={mediaFormId} onSubmit={handleSaveMedia} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-title`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Titre du média{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-title`}
                name="title"
                type="text"
                value={mediaForm.data.title}
                onChange={(e) => mediaForm.setData('title', e.target.value)}
                aria-invalid={Boolean(titleErr)}
                aria-describedby={titleErr ? `${uid}-title-err` : undefined}
                placeholder="Ex. La puissance du Saint-Esprit…"
                className={getFieldClass(titleErr)}
                required
              />
              {titleErr && (
                <p
                  id={`${uid}-title-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{titleErr}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-format`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Format{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-format`}
                  name="format"
                  value={mediaForm.data.format}
                  onChange={(e) => mediaForm.setData('format', e.target.value as FormatMedia)}
                  aria-invalid={Boolean(formatErr)}
                  aria-describedby={formatErr ? `${uid}-format-err` : undefined}
                  className={`${getFieldClass(formatErr)} cursor-pointer`}
                >
                  <option value="video" className="bg-[#0F1115] text-[#F4F4F5]">
                    Vidéo
                  </option>
                  <option value="audio" className="bg-[#0F1115] text-[#F4F4F5]">
                    Audio
                  </option>
                  <option value="podcast" className="bg-[#0F1115] text-[#F4F4F5]">
                    Podcast
                  </option>
                  <option value="texte" className="bg-[#0F1115] text-[#F4F4F5]">
                    Document / Texte
                  </option>
                </select>
                {formatErr && (
                  <p
                    id={`${uid}-format-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {formatErr}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-catMediaId`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Catégorie{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-catMediaId`}
                  name="catMediaId"
                  value={mediaForm.data.catMediaId}
                  onChange={(e) => mediaForm.setData('catMediaId', Number(e.target.value))}
                  aria-invalid={Boolean(catErr)}
                  aria-describedby={catErr ? `${uid}-catMediaId-err` : undefined}
                  className={`${getFieldClass(catErr)} cursor-pointer`}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#0F1115] text-[#F4F4F5]">
                      {c.name}
                    </option>
                  ))}
                  {categories.length === 0 && (
                    <option value={0} className="bg-[#0F1115] text-[#F4F4F5]">
                      Aucune catégorie
                    </option>
                  )}
                </select>
                {catErr && (
                  <p
                    id={`${uid}-catMediaId-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {catErr}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-orateur`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Orateur / Prédicateur
                </label>
                <input
                  id={`${uid}-orateur`}
                  name="orateur"
                  type="text"
                  value={mediaForm.data.orateur}
                  onChange={(e) => mediaForm.setData('orateur', e.target.value)}
                  aria-invalid={Boolean(orateurErr)}
                  aria-describedby={orateurErr ? `${uid}-orateur-err` : undefined}
                  placeholder="Ex. Pasteur Blonsky Mbala…"
                  className={getFieldClass(orateurErr)}
                />
                {orateurErr && (
                  <p
                    id={`${uid}-orateur-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {orateurErr}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-date`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date du média
                </label>
                <input
                  id={`${uid}-date`}
                  name="date"
                  type="date"
                  value={mediaForm.data.date}
                  onChange={(e) => mediaForm.setData('date', e.target.value)}
                  aria-invalid={Boolean(dateErr)}
                  aria-describedby={dateErr ? `${uid}-date-err` : undefined}
                  className={`${getFieldClass(dateErr)} cursor-pointer`}
                />
                {mediaForm.data.date && (
                  <p className="text-[12px] text-[#A1A1AA] mt-1.5">
                    Affichage public :{' '}
                    <span className="text-[#F4F4F5] font-medium">
                      {formatFrenchDate(mediaForm.data.date, 'long')}
                    </span>
                  </p>
                )}
                {dateErr && (
                  <p
                    id={`${uid}-date-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {dateErr}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-durationMin`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Durée (en minutes)
                </label>
                <input
                  id={`${uid}-durationMin`}
                  name="durationMin"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={mediaForm.data.durationMin}
                  onChange={(e) => mediaForm.setData('durationMin', e.target.value)}
                  aria-invalid={Boolean(durationErr)}
                  aria-describedby={durationErr ? `${uid}-durationMin-err` : undefined}
                  placeholder="Ex. 52…"
                  className={`${getFieldClass(durationErr)} tabular-nums`}
                />
                {durationErr && (
                  <p
                    id={`${uid}-durationMin-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {durationErr}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-urlFile`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Lien YouTube ou externe
                </label>
                <input
                  id={`${uid}-urlFile`}
                  name="urlFile"
                  type="url"
                  spellCheck={false}
                  value={mediaForm.data.urlFile}
                  onChange={(e) => mediaForm.setData('urlFile', e.target.value)}
                  aria-invalid={Boolean(urlErr)}
                  aria-describedby={urlErr ? `${uid}-urlFile-err` : undefined}
                  placeholder="https://youtube.com/watch?v=…"
                  className={getFieldClass(urlErr)}
                />
                {urlErr && (
                  <p
                    id={`${uid}-urlFile-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {urlErr}
                  </p>
                )}
              </div>
            </div>

            {/* Téléversement Cloudinary */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-[13px] font-medium text-[#D4D4D8]">
                  Fichier média (miniature, audio, vidéo ou PDF)
                </span>
                {mediaForm.data.file && (
                  <button
                    type="button"
                    onClick={() => {
                      mediaForm.setData('file', null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="text-[12px] text-[#FCA5A5] hover:text-white cursor-pointer transition-colors"
                  >
                    Retirer le fichier
                  </button>
                )}
              </div>
              <input
                id={`${uid}-file`}
                name="file"
                type="file"
                ref={fileInputRef}
                accept=".jpg,.jpeg,.png,.webp,.mp3,.mp4,.pdf"
                className="sr-only"
                onChange={(e) =>
                  mediaForm.setData('file', e.target.files ? e.target.files[0] : null)
                }
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-describedby={fileErr ? `${uid}-file-err` : undefined}
                className={`w-full min-h-[104px] rounded-xl border border-dashed px-4 py-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                  fileErr
                    ? 'border-[#F87171] bg-[#DC2626]/10'
                    : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                }`}
              >
                <Upload size={20} aria-hidden="true" className="text-[#FDBA74]" />
                <span className="text-[13px] font-medium text-[#F4F4F5] max-w-full truncate">
                  {mediaForm.data.file
                    ? mediaForm.data.file.name
                    : 'Cliquez pour téléverser un fichier'}
                </span>
                <span className="text-[12px] text-[#A1A1AA]">
                  JPG, PNG, WEBP, MP3, MP4 ou PDF · Max 35 Mo
                </span>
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
          </form>
        </AdminModal>

        {/* ── Modale : Suppression Média ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selectedMedia)}
          onClose={closeModal}
          title="Supprimer ce média"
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
                onClick={handleDeleteMedia}
                disabled={isDeletingMedia}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeletingMedia ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selectedMedia && (
            <div className="space-y-2.5 text-[14px] text-[#D4D4D8] leading-relaxed">
              <p>
                Voulez-vous vraiment supprimer{' '}
                <strong className="font-semibold text-[#F4F4F5]">« {selectedMedia.title} »</strong>{' '}
                ?
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                Le fichier éventuellement stocké sur Cloudinary sera également supprimé.
              </p>
            </div>
          )}
        </AdminModal>

        {/* ── Modale : Gestion des Catégories ── */}
        <AdminModal
          isOpen={modal === 'category'}
          onClose={closeModal}
          title="Catégories des médias"
          subtitle="Ajoutez, renommez ou supprimez les catégories de la médiathèque."
          size="sm"
        >
          <div className="space-y-5">
            <form onSubmit={handleSaveCategory} className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <label htmlFor={`${uid}-cat-name`} className="sr-only">
                  Nom de la catégorie
                </label>
                <input
                  id={`${uid}-cat-name`}
                  name="categoryName"
                  type="text"
                  value={catForm.data.name}
                  onChange={(e) => catForm.setData('name', e.target.value)}
                  aria-invalid={Boolean(catForm.errors.name)}
                  aria-describedby={catForm.errors.name ? `${uid}-cat-name-err` : undefined}
                  required
                  placeholder={selectedCat ? 'Renommer la catégorie…' : 'Nouvelle catégorie…'}
                  className={getFieldClass(catForm.errors.name)}
                />
                {catForm.errors.name && (
                  <p
                    id={`${uid}-cat-name-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {catForm.errors.name}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={catForm.processing}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {selectedCat ? (
                  <>
                    <Check size={15} aria-hidden="true" />
                    <span>Valider</span>
                  </>
                ) : (
                  <>
                    <Plus size={15} aria-hidden="true" />
                    <span>Créer</span>
                  </>
                )}
              </button>

              {selectedCat && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCat(null)
                    catForm.reset()
                    catForm.clearErrors()
                  }}
                  aria-label="Annuler la modification de catégorie"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-[#2E3442] text-[#A1A1AA] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </form>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-[#262B36] bg-[#0F1115]"
                >
                  <span className="text-[14px] font-medium text-[#F4F4F5] flex items-center gap-2 min-w-0 truncate">
                    <Tag size={13} aria-hidden="true" className="text-[#8B93A7] shrink-0" />
                    <span className="truncate">{cat.name}</span>
                  </span>

                  {confirmDeleteCatId === cat.id ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => confirmDeleteCategory(cat.id)}
                        disabled={deletingCatId === cat.id}
                        className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md bg-[#DC2626] text-white text-[12px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                      >
                        {deletingCatId === cat.id ? 'Suppression…' : 'Confirmer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatId(null)}
                        disabled={deletingCatId === cat.id}
                        className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md border border-[#2E3442] text-[#D4D4D8] text-[12px] font-medium hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditCategory(cat)}
                        aria-label={`Renommer la catégorie ${cat.name}`}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatId(cat.id)}
                        aria-label={`Supprimer la catégorie ${cat.name}`}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {categories.length === 0 && (
                <p className="text-[13px] text-[#A1A1AA] text-center py-4">
                  Aucune catégorie enregistrée pour l'instant.
                </p>
              )}
            </div>
          </div>
        </AdminModal>

        {/* ── Modale : Lecteur Média ── */}
        <AdminModal
          isOpen={Boolean(playingMedia)}
          onClose={() => setPlayingMedia(null)}
          title={playingMedia?.title || 'Lecture du média'}
          subtitle={
            playingMedia
              ? [
                  FORMAT_LABELS[playingMedia.format],
                  playingMedia.orateur,
                  playingMedia.date ? formatFrenchDate(playingMedia.date, 'long') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : undefined
          }
          size="xl"
        >
          {playingMedia && (
            <div className="space-y-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#0A0C10] border border-[#262B36] flex items-center justify-center">
                {playingMedia.format === 'video' &&
                playingMedia.urlFile &&
                getYoutubeId(playingMedia.urlFile) ? (
                  <iframe
                    src={getYoutubeEmbedUrl(playingMedia.urlFile, true)}
                    title={playingMedia.title}
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                ) : playingMedia.format === 'video' && playingPlayableFile ? (
                  <video
                    src={playingPlayableFile}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                ) : (playingMedia.format === 'audio' || playingMedia.format === 'podcast') &&
                  playingAudioSrc ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 sm:p-8 bg-[#0F1115] text-center gap-4">
                    <div className="w-20 h-20 rounded-xl bg-[#161920] border border-[#2E3442] flex items-center justify-center text-[#FDBA74]">
                      {playingMedia.format === 'podcast' ? (
                        <Mic size={36} aria-hidden="true" />
                      ) : (
                        <Music size={36} aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 max-w-lg">
                      <p className="text-[16px] font-semibold text-[#F4F4F5] text-balance">
                        {playingMedia.title}
                      </p>
                      {playingMedia.orateur && (
                        <p className="text-[13px] text-[#A1A1AA] mt-1">{playingMedia.orateur}</p>
                      )}
                    </div>

                    <audio
                      src={playingAudioSrc}
                      controls
                      autoPlay
                      className="w-full max-w-xl mt-2 [color-scheme:dark]"
                    />
                  </div>
                ) : (
                  <p className="text-[14px] text-[#A1A1AA] px-6 text-center">
                    Ce format de média ne peut pas être lu directement dans le navigateur.
                  </p>
                )}
              </div>

              {((playingMedia.duration ?? 0) > 0 || Boolean(playingSafeSourceUrl)) && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#A1A1AA]">
                  <div className="flex items-center gap-3 tabular-nums">
                    {(playingMedia.duration ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} aria-hidden="true" className="text-[#8B93A7]" />
                        <span>{Math.round((playingMedia.duration ?? 0) / 60)} min</span>
                      </span>
                    )}
                  </div>
                  {playingSafeSourceUrl && (
                    <a
                      href={playingSafeSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#FDBA74] hover:text-white font-medium transition-colors"
                    >
                      <span>Ouvrir la source</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
