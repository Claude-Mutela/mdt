import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import CloudinaryImage from '../../components/CloudinaryImage'
import { formatFrenchDate, sanitizeMediaUrl } from '~/utils/media'
import {
  AlertCircle,
  Calendar,
  Check,
  Eye,
  FolderOpen,
  ImageIcon,
  Images,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

interface CatGalery {
  id: number
  name: string
}

interface Galery {
  id: number
  title: string
  coverImg: string | null
  urlImg: string | null
  imgNber: number
  catGaleryId: number
  catGalery: CatGalery | null
  createdAt: string
}

interface Photo {
  id: number
  title: string | null
  url: string
  date: string | null
  galeryId: number
  galery: { id: number; title: string } | null
  createdAt: string
}

interface PaginationMeta {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
  firstPage: number
}

interface Props {
  tab: 'albums' | 'photos'
  galeries: Galery[]
  photos: Photo[]
  allGaleries: Array<{ id: number; title: string; catGaleryId: number }>
  categories: CatGalery[]
  meta: PaginationMeta
  filters: {
    search: string
    catId: string
    galeryId: string
    tab: 'albums' | 'photos'
  }
}

const MAX_UPLOAD_BYTES = 35 * 1024 * 1024
const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp']

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 o'
  const k = 1024
  const sizes = ['o', 'Ko', 'Mo', 'Go']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

function isAllowedImageFile(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return ALLOWED_IMAGE_EXTS.includes(ext)
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

function getFirstMultiFileError(errors: Record<string, string | undefined>): string | undefined {
  if (errors.files) return errors.files
  if (errors.file) return errors.file
  const indexedKey = Object.keys(errors).find((k) => k.startsWith('files.'))
  return indexedKey ? errors[indexedKey] : undefined
}

export default function AdminGalerie({
  tab: currentTab,
  galeries = [],
  photos = [],
  allGaleries = [],
  categories = [],
  meta,
  filters,
}: Props) {
  const uid = useId()
  const albumFormId = `${uid}-album-form`
  const photoFormId = `${uid}-photo-form`

  const [activeTab, setActiveTab] = useState<'albums' | 'photos'>(currentTab || 'albums')
  const [search, setSearch] = useState(filters?.search || '')
  const [catFilter, setCatFilter] = useState(filters?.catId || 'all')
  const [galeryFilter, setGaleryFilter] = useState(filters?.galeryId || 'all')

  const [albumModalOpen, setAlbumModalOpen] = useState(false)
  const [photoModalOpen, setPhotoModalOpen] = useState(false)
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [deleteModal, setDeleteModal] = useState<'album' | 'photo' | null>(null)

  const [selectedAlbum, setSelectedAlbum] = useState<Galery | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null)
  const [selectedCat, setSelectedCat] = useState<CatGalery | null>(null)
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<number | null>(null)
  const [deletingCatId, setDeletingCatId] = useState<number | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [lightboxPhoto, setLightboxPhoto] = useState<Photo | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const debounceTimerRef = useRef<number | null>(null)
  const latestFiltersRef = useRef({ activeTab, catFilter, galeryFilter })
  latestFiltersRef.current = { activeTab, catFilter, galeryFilter }

  const [previewUrl, setPreviewUrl] = useState<string>('')
  const previewBlobRef = useRef<string | null>(null)

  const [selectedPhotoFiles, setSelectedPhotoFiles] = useState<File[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<
    Array<{ id: string; url: string; name: string; size: string }>
  >([])
  const photoPreviewUrlsRef = useRef<string[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const propSearch = filters?.search || ''
  const propCatId = filters?.catId || 'all'
  const propGaleryId = filters?.galeryId || 'all'

  useEffect(() => {
    if (currentTab) setActiveTab(currentTab)
  }, [currentTab])

  useEffect(() => {
    setSearch(propSearch)
    setCatFilter(propCatId)
    setGaleryFilter(propGaleryId)
  }, [propSearch, propCatId, propGaleryId])

  useEffect(() => {
    photoPreviewUrlsRef.current = photoPreviews.map((p) => p.url)
  }, [photoPreviews])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) window.clearTimeout(debounceTimerRef.current)
      if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current)
      photoPreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  function setManagedPreview(url: string, isBlob = false) {
    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current)
      previewBlobRef.current = null
    }
    if (isBlob) previewBlobRef.current = url
    setPreviewUrl(url)
  }

  const albumForm = useForm({
    title: '',
    catGaleryId: categories.length > 0 ? categories[0].id : 0,
    file: null as File | null,
  })

  const photoForm = useForm<{
    title: string
    galeryId: number
    date: string
    file: File | null
    files: File[]
  }>({
    title: '',
    galeryId: allGaleries.length > 0 ? allGaleries[0].id : 0,
    date: '',
    file: null,
    files: [],
  })

  const catForm = useForm({
    name: '',
  })

  function cancelPendingSearch() {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
  }

  // Debounce sur la recherche (sans closure obsolète ni double requête au reset)
  useEffect(() => {
    if (search === propSearch) return
    cancelPendingSearch()
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null
      const { activeTab: tab, catFilter: catId, galeryFilter: galeryId } = latestFiltersRef.current
      router.get(
        '/admin/galerie',
        { tab, search, catId, galeryId, page: 1 },
        { preserveState: true, preserveScroll: true, replace: true }
      )
    }, 300)
    return () => cancelPendingSearch()
  }, [search, propSearch])

  function applyFilters(newParams: Partial<typeof filters> & { page?: number }) {
    cancelPendingSearch()
    const updated = {
      tab: activeTab,
      search,
      catId: catFilter,
      galeryId: galeryFilter,
      ...newParams,
    }
    router.get('/admin/galerie', updated, {
      preserveState: true,
      preserveScroll: true,
      replace: true,
    })
  }

  function switchTab(newTab: 'albums' | 'photos') {
    cancelPendingSearch()
    setActiveTab(newTab)
    applyFilters({ tab: newTab, page: 1 })
  }

  function clearFilters() {
    cancelPendingSearch()
    setSearch('')
    setCatFilter('all')
    setGaleryFilter('all')
    router.get(
      '/admin/galerie',
      { tab: activeTab, page: 1 },
      { preserveState: true, preserveScroll: true, replace: true }
    )
  }

  function handleAddPhotoFiles(newFilesList: FileList | File[]) {
    const allIncoming = Array.from(newFilesList)
    const invalidFormat = allIncoming.filter((f) => !isAllowedImageFile(f))
    if (invalidFormat.length > 0) {
      toast.error('Formats acceptés uniquement : JPG, PNG ou WEBP.')
    }

    const validImages = allIncoming.filter(isAllowedImageFile)
    if (validImages.length === 0) return

    const oversized = validImages.filter((f) => f.size > MAX_UPLOAD_BYTES)
    if (oversized.length > 0) {
      toast.error(
        `Taille maximale dépassée (35 Mo max) : ${oversized.map((f) => f.name).join(', ')}`
      )
    }

    const candidateFiles = validImages.filter((f) => f.size <= MAX_UPLOAD_BYTES)
    if (candidateFiles.length === 0) return

    let runningTotal = selectedPhotoFiles.reduce((acc, f) => acc + f.size, 0)
    const acceptedFiles: File[] = []
    let skippedForBatchLimit = 0

    for (const file of candidateFiles) {
      if (runningTotal + file.size > MAX_UPLOAD_BYTES) {
        skippedForBatchLimit += 1
        continue
      }
      runningTotal += file.size
      acceptedFiles.push(file)
    }

    if (skippedForBatchLimit > 0) {
      toast.error(
        `Limite cumulée de 35 Mo par envoi atteinte : ${skippedForBatchLimit} photo${skippedForBatchLimit > 1 ? 's ignorées' : ' ignorée'}.`
      )
    }

    if (acceptedFiles.length === 0) return

    photoForm.clearErrors()

    const combined = [...selectedPhotoFiles, ...acceptedFiles]
    setSelectedPhotoFiles(combined)
    photoForm.setData('files', combined)

    const newPreviews = acceptedFiles.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
      url: URL.createObjectURL(file),
      name: file.name,
      size: formatFileSize(file.size),
    }))

    setPhotoPreviews((prev) => [...prev, ...newPreviews])
  }

  function handleRemovePhotoFile(index: number) {
    const removedPreview = photoPreviews[index]
    if (removedPreview) URL.revokeObjectURL(removedPreview.url)

    photoForm.clearErrors()
    setSelectedPhotoFiles((prev) => {
      const updated = prev.filter((_, i) => i !== index)
      photoForm.setData('files', updated)
      return updated
    })

    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index))
  }

  function handleClearAllPhotoFiles() {
    photoPreviews.forEach((p) => URL.revokeObjectURL(p.url))
    photoForm.clearErrors()
    setSelectedPhotoFiles([])
    setPhotoPreviews([])
    photoForm.setData('files', [])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>, type: 'album' | 'photo') {
    const file = e.target.files?.[0]
    if (!file) return
    if (!isAllowedImageFile(file)) {
      toast.error('Formats acceptés uniquement : JPG, PNG ou WEBP.')
      e.target.value = ''
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error(
        `Le fichier « ${file.name} » (${formatFileSize(file.size)}) dépasse la taille maximale de 35 Mo.`
      )
      e.target.value = ''
      return
    }
    setManagedPreview(URL.createObjectURL(file), true)
    if (type === 'album') {
      albumForm.setData('file', file)
    } else {
      photoForm.setData('file', file)
    }
  }

  // --- Albums ---
  function closeAlbumModal() {
    setAlbumModalOpen(false)
    setSelectedAlbum(null)
    albumForm.clearErrors()
    albumForm.reset()
    setManagedPreview('')
    if (coverInputRef.current) coverInputRef.current.value = ''
  }

  function openCreateAlbum() {
    setSelectedAlbum(null)
    albumForm.clearErrors()
    if (coverInputRef.current) coverInputRef.current.value = ''
    albumForm.setData({
      title: '',
      catGaleryId: categories.length > 0 ? categories[0].id : 0,
      file: null,
    })
    setManagedPreview('')
    setAlbumModalOpen(true)
  }

  function openEditAlbum(g: Galery) {
    setSelectedAlbum(g)
    albumForm.clearErrors()
    if (coverInputRef.current) coverInputRef.current.value = ''
    albumForm.setData({
      title: g.title,
      catGaleryId: g.catGaleryId,
      file: null,
    })
    setManagedPreview(sanitizeMediaUrl(g.coverImg) || '')
    setAlbumModalOpen(true)
  }

  function submitAlbum(e: React.FormEvent) {
    e.preventDefault()
    if (albumForm.processing || categories.length === 0) return

    if (selectedAlbum) {
      albumForm.post(`/admin/galerie/albums/${selectedAlbum.id}?_method=PUT`, {
        forceFormData: true,
        onSuccess: () => closeAlbumModal(),
      })
    } else {
      albumForm.post('/admin/galerie/albums', {
        forceFormData: true,
        onSuccess: () => closeAlbumModal(),
      })
    }
  }

  function confirmDeleteAlbum() {
    if (!selectedAlbum || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/galerie/albums/${selectedAlbum.id}`, {
      onSuccess: () => {
        setDeleteModal(null)
        setSelectedAlbum(null)
      },
      onFinish: () => setIsDeleting(false),
    })
  }

  // --- Photos ---
  function closePhotoModal() {
    setPhotoModalOpen(false)
    setSelectedPhoto(null)
    photoForm.clearErrors()
    photoForm.reset()
    setManagedPreview('')
    handleClearAllPhotoFiles()
  }

  function openCreatePhoto() {
    setSelectedPhoto(null)
    photoForm.clearErrors()
    handleClearAllPhotoFiles()
    photoForm.setData({
      title: '',
      galeryId: allGaleries.length > 0 ? allGaleries[0].id : 0,
      date: '',
      file: null,
      files: [],
    })
    setManagedPreview('')
    setPhotoModalOpen(true)
  }

  function openEditPhoto(p: Photo) {
    setSelectedPhoto(p)
    photoForm.clearErrors()
    handleClearAllPhotoFiles()
    photoForm.setData({
      title: p.title || '',
      galeryId: p.galeryId,
      date: p.date ? p.date.split('T')[0] : '',
      file: null,
      files: [],
    })
    setManagedPreview(sanitizeMediaUrl(p.url) || '')
    setPhotoModalOpen(true)
  }

  function submitPhoto(e: React.FormEvent) {
    e.preventDefault()
    if (photoForm.processing) return

    if (selectedPhoto) {
      photoForm.post(`/admin/galerie/photos/${selectedPhoto.id}?_method=PUT`, {
        forceFormData: true,
        onSuccess: () => closePhotoModal(),
      })
    } else {
      if (selectedPhotoFiles.length === 0) {
        photoForm.setError('files', 'Veuillez sélectionner au moins une image.')
        return
      }
      photoForm.post('/admin/galerie/photos', {
        forceFormData: true,
        onSuccess: () => closePhotoModal(),
      })
    }
  }

  function confirmDeletePhoto() {
    if (!selectedPhoto || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/galerie/photos/${selectedPhoto.id}`, {
      onSuccess: () => {
        setDeleteModal(null)
        setSelectedPhoto(null)
      },
      onFinish: () => setIsDeleting(false),
    })
  }

  // --- Catégories ---
  function closeCatModal() {
    setCatModalOpen(false)
    setSelectedCat(null)
    setConfirmDeleteCatId(null)
    catForm.clearErrors()
    catForm.reset()
  }

  function openCatModal() {
    setSelectedCat(null)
    setConfirmDeleteCatId(null)
    catForm.reset()
    catForm.clearErrors()
    setCatModalOpen(true)
  }

  function startEditCategory(c: CatGalery) {
    setConfirmDeleteCatId(null)
    setSelectedCat(c)
    catForm.setData('name', c.name)
    catForm.clearErrors()
  }

  function submitCategory(e: React.FormEvent) {
    e.preventDefault()
    if (catForm.processing) return

    if (selectedCat) {
      catForm.put(`/admin/galerie/categories/${selectedCat.id}`, {
        onSuccess: () => {
          setSelectedCat(null)
          catForm.reset()
          catForm.clearErrors()
        },
      })
    } else {
      catForm.post('/admin/galerie/categories', {
        onSuccess: () => {
          catForm.reset()
          catForm.clearErrors()
        },
      })
    }
  }

  function confirmDeleteCategory(catId: number) {
    if (deletingCatId !== null) return
    setDeletingCatId(catId)
    router.delete(`/admin/galerie/categories/${catId}`, {
      onSuccess: () => {
        if (selectedCat?.id === catId) {
          setSelectedCat(null)
          catForm.reset()
          catForm.clearErrors()
        }
      },
      onFinish: () => {
        setDeletingCatId(null)
        setConfirmDeleteCatId(null)
      },
    })
  }

  const hasActiveFilters = Boolean(search || catFilter !== 'all' || galeryFilter !== 'all')
  const multiFileErr = getFirstMultiFileError(
    photoForm.errors as Record<string, string | undefined>
  )
  const albumFileErr = (albumForm.errors as Record<string, string | undefined>).file
  const lightboxSafeUrl = sanitizeMediaUrl(lightboxPhoto?.url)

  return (
    <>
      <Head title="Galerie — Admin Phila MDT" />
      <AdminLayout title="Gestion de la galerie">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Barre onglets & actions principales ── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#222732]">
            <div
              role="tablist"
              aria-label="Vues de la galerie"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#262B36] bg-[#161920] p-1 self-start"
            >
              <button
                id={`${uid}-tab-albums`}
                type="button"
                role="tab"
                aria-selected={activeTab === 'albums'}
                aria-controls={`${uid}-panel-albums`}
                onClick={() => switchTab('albums')}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault()
                    switchTab('photos')
                    document.getElementById(`${uid}-tab-photos`)?.focus()
                  }
                }}
                className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                  activeTab === 'albums'
                    ? 'bg-[#C35100] text-white'
                    : 'text-[#B5BCCB] hover:text-white hover:bg-[#1E232E]'
                }`}
              >
                <FolderOpen size={15} aria-hidden="true" />
                <span>Albums</span>
                <span className="tabular-nums opacity-85">({allGaleries.length})</span>
              </button>

              <button
                id={`${uid}-tab-photos`}
                type="button"
                role="tab"
                aria-selected={activeTab === 'photos'}
                aria-controls={`${uid}-panel-photos`}
                onClick={() => switchTab('photos')}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault()
                    switchTab('albums')
                    document.getElementById(`${uid}-tab-albums`)?.focus()
                  }
                }}
                className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                  activeTab === 'photos'
                    ? 'bg-[#C35100] text-white'
                    : 'text-[#B5BCCB] hover:text-white hover:bg-[#1E232E]'
                }`}
              >
                <ImageIcon size={15} aria-hidden="true" />
                <span>Photos</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openCatModal}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Tag size={15} aria-hidden="true" />
                <span>Catégories</span>
                <span className="text-[#A1A1AA] tabular-nums">({categories.length})</span>
              </button>

              {activeTab === 'albums' ? (
                <button
                  type="button"
                  onClick={openCreateAlbum}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>Créer un album</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreatePhoto}
                  disabled={allGaleries.length === 0}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>Ajouter des photos</span>
                </button>
              )}
            </div>
          </div>

          {/* ── Barre de filtres ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B93A7] pointer-events-none"
              />
              <input
                id={`${uid}-search`}
                type="search"
                name="gallery-search"
                autoComplete="off"
                aria-label={
                  activeTab === 'albums'
                    ? 'Rechercher un album par titre ou catégorie'
                    : 'Rechercher une photo par titre'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'albums'
                    ? 'Rechercher un album par titre ou catégorie…'
                    : 'Rechercher une photo par titre…'
                }
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              />
            </div>

            <select
              id={`${uid}-cat-filter`}
              name="catFilter"
              aria-label="Filtrer par catégorie d'album"
              value={catFilter}
              onChange={(e) => {
                const next = e.target.value
                setCatFilter(next)
                applyFilters({ catId: next, page: 1 })
              }}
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

            {activeTab === 'photos' && (
              <select
                id={`${uid}-album-filter`}
                name="galeryFilter"
                aria-label="Filtrer par album"
                value={galeryFilter}
                onChange={(e) => {
                  const next = e.target.value
                  setGaleryFilter(next)
                  applyFilters({ galeryId: next, page: 1 })
                }}
                className="min-h-[44px] min-w-[190px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="all" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les albums
                </option>
                {allGaleries.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#0F1115] text-[#F4F4F5]">
                    {g.title}
                  </option>
                ))}
              </select>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <X size={14} aria-hidden="true" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          {/* ── VUE ALBUMS ── */}
          {activeTab === 'albums' && (
            <div role="tabpanel" id={`${uid}-panel-albums`} aria-labelledby={`${uid}-tab-albums`}>
              {galeries.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#2E3442] bg-[#161920] px-6 py-14 text-center flex flex-col items-center gap-2">
                  <FolderOpen size={28} aria-hidden="true" className="text-[#8B93A7]" />
                  <p className="text-[14px] font-medium text-[#F4F4F5]">Aucun album trouvé.</p>
                  <p className="text-[13px] text-[#A1A1AA]">
                    Ajustez vos filtres ou créez un premier album photo.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {galeries.map((g) => {
                    const safeCover = sanitizeMediaUrl(g.coverImg)
                    return (
                      <article
                        key={g.id}
                        className="rounded-xl border border-[#262B36] bg-[#161920] hover:border-[#3A4252] overflow-hidden flex flex-col h-full transition-colors"
                      >
                        <div className="relative aspect-[4/3] bg-[#0F1115] border-b border-[#222732] flex items-center justify-center overflow-hidden shrink-0">
                          {safeCover ? (
                            <CloudinaryImage
                              src={safeCover}
                              width={400}
                              height={300}
                              alt={g.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center gap-1.5 text-[#8B93A7]">
                              <FolderOpen size={30} aria-hidden="true" />
                              <span className="text-[12px]">Aucune couverture</span>
                            </div>
                          )}

                          {g.catGalery && (
                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[11px] font-semibold text-[#F4F4F5]">
                              {g.catGalery.name}
                            </span>
                          )}

                          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[12px] font-medium text-[#F4F4F5] tabular-nums">
                            {g.imgNber} photo{g.imgNber > 1 ? 's' : ''}
                          </span>
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                          <div className="min-w-0">
                            <h3
                              className="text-[15px] font-semibold text-[#F4F4F5] leading-snug line-clamp-2"
                              title={g.title}
                            >
                              {g.title}
                            </h3>
                            <p className="text-[12px] text-[#A1A1AA] mt-1.5 tabular-nums">
                              Créé le {formatFrenchDate(g.createdAt, 'long') || '—'}
                            </p>
                          </div>

                          <div className="flex items-center justify-end gap-1 pt-3 border-t border-[#222732]">
                            <button
                              type="button"
                              onClick={() => openEditAlbum(g)}
                              aria-label={`Modifier l'album ${g.title}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAlbum(g)
                                setDeleteModal('album')
                              }}
                              aria-label={`Supprimer l'album ${g.title}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── VUE PHOTOS ── */}
          {activeTab === 'photos' && (
            <div role="tabpanel" id={`${uid}-panel-photos`} aria-labelledby={`${uid}-tab-photos`}>
              {photos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#2E3442] bg-[#161920] px-6 py-14 text-center flex flex-col items-center gap-2">
                  <ImageIcon size={28} aria-hidden="true" className="text-[#8B93A7]" />
                  <p className="text-[14px] font-medium text-[#F4F4F5]">Aucune photo trouvée.</p>
                  <p className="text-[13px] text-[#A1A1AA]">
                    Ajoutez des photos à vos albums existants ou modifiez les filtres.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                  {photos.map((p) => {
                    const safeUrl = sanitizeMediaUrl(p.url)
                    const label = p.title || 'Photo sans titre'
                    return (
                      <article
                        key={p.id}
                        className="rounded-xl border border-[#262B36] bg-[#161920] hover:border-[#3A4252] overflow-hidden flex flex-col h-full transition-colors"
                      >
                        <button
                          type="button"
                          disabled={!safeUrl}
                          onClick={() => safeUrl && setLightboxPhoto(p)}
                          aria-label={`Agrandir ${label}`}
                          className="group relative aspect-[4/3] w-full bg-[#0F1115] border-b border-[#222732] overflow-hidden flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                        >
                          {safeUrl ? (
                            <CloudinaryImage
                              src={safeUrl}
                              width={400}
                              height={300}
                              alt={label}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[12px] text-[#8B93A7]">Image indisponible</span>
                          )}

                          {safeUrl && (
                            <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[12px] font-medium text-[#F4F4F5] group-hover:border-[#C35100] group-hover:bg-[#C35100] transition-colors">
                              <Eye size={12} aria-hidden="true" />
                              <span>Agrandir</span>
                            </span>
                          )}
                        </button>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <h3
                              className="text-[14px] font-semibold text-[#F4F4F5] truncate"
                              title={label}
                            >
                              {p.title || 'Sans titre'}
                            </h3>
                            {p.galery && (
                              <p className="text-[12px] text-[#A1A1AA] flex items-center gap-1.5 truncate">
                                <FolderOpen size={12} aria-hidden="true" className="shrink-0" />
                                <span className="truncate">{p.galery.title}</span>
                              </p>
                            )}
                            {p.date && (
                              <p className="text-[12px] text-[#A1A1AA] flex items-center gap-1.5 tabular-nums">
                                <Calendar size={12} aria-hidden="true" className="shrink-0" />
                                <span>{formatFrenchDate(p.date) || p.date}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-end gap-1 pt-2.5 border-t border-[#222732]">
                            <button
                              type="button"
                              onClick={() => openEditPhoto(p)}
                              aria-label={`Modifier ${label}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPhoto(p)
                                setDeleteModal('photo')
                              }}
                              aria-label={`Supprimer ${label}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {meta && meta.lastPage > 1 && (
            <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden [&>div]:border-t-0">
              <Pagination meta={meta} onPageChange={(page) => applyFilters({ page })} />
            </div>
          )}
        </div>

        {/* ── Modale : Créer / Modifier Album ── */}
        <AdminModal
          isOpen={albumModalOpen}
          onClose={() => !albumForm.processing && closeAlbumModal()}
          title={selectedAlbum ? "Modifier l'album" : 'Créer un album'}
          subtitle="Définissez le titre, la catégorie et la photo de couverture."
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={closeAlbumModal}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="submit"
                form={albumFormId}
                disabled={albumForm.processing || categories.length === 0}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {albumForm.processing ? (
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
                    <span>{selectedAlbum ? 'Enregistrer' : 'Créer'}</span>
                  </>
                )}
              </button>
            </>
          }
        >
          <form id={albumFormId} onSubmit={submitAlbum} className="space-y-4">
            <div>
              <label
                htmlFor={`${uid}-album-title`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Titre de l'album{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <input
                id={`${uid}-album-title`}
                name="title"
                type="text"
                autoComplete="off"
                required
                minLength={3}
                maxLength={300}
                value={albumForm.data.title}
                onChange={(e) => albumForm.setData('title', e.target.value)}
                aria-invalid={Boolean(albumForm.errors.title)}
                aria-describedby={albumForm.errors.title ? `${uid}-album-title-err` : undefined}
                placeholder="Ex. Culte d'action de grâce…"
                className={getFieldClass(albumForm.errors.title)}
              />
              {albumForm.errors.title && (
                <p
                  id={`${uid}-album-title-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{albumForm.errors.title}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${uid}-album-cat`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Catégorie d'album{' '}
                <span aria-hidden="true" className="text-[#F87171]">
                  *
                </span>
              </label>
              <select
                id={`${uid}-album-cat`}
                name="catGaleryId"
                value={albumForm.data.catGaleryId}
                onChange={(e) => albumForm.setData('catGaleryId', Number(e.target.value))}
                aria-invalid={Boolean(albumForm.errors.catGaleryId)}
                aria-describedby={albumForm.errors.catGaleryId ? `${uid}-album-cat-err` : undefined}
                className={`${getFieldClass(albumForm.errors.catGaleryId)} cursor-pointer`}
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
              {albumForm.errors.catGaleryId && (
                <p
                  id={`${uid}-album-cat-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{albumForm.errors.catGaleryId}</span>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  id={`${uid}-album-cover-label`}
                  className="text-[13px] font-medium text-[#D4D4D8]"
                >
                  Image de couverture
                </span>
                {albumForm.data.file && (
                  <button
                    type="button"
                    onClick={() => {
                      albumForm.setData('file', null)
                      setManagedPreview(sanitizeMediaUrl(selectedAlbum?.coverImg) || '')
                      if (coverInputRef.current) coverInputRef.current.value = ''
                    }}
                    className="inline-flex items-center min-h-[32px] px-2 -mr-2 rounded-md text-[12px] text-[#FCA5A5] hover:text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                  >
                    Retirer la sélection
                  </button>
                )}
              </div>

              <input
                id={`${uid}-album-cover`}
                ref={coverInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => handleFileChange(e, 'album')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                aria-labelledby={`${uid}-album-cover-label`}
                aria-describedby={albumFileErr ? `${uid}-album-file-err` : undefined}
                className={`w-full rounded-xl border border-dashed p-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                  albumFileErr
                    ? 'border-[#F87171] bg-[#DC2626]/10'
                    : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                }`}
              >
                {previewUrl ? (
                  <div className="w-full h-40 rounded-lg overflow-hidden border border-[#2E3442]">
                    {previewUrl.startsWith('blob:') || previewUrl.startsWith('data:') ? (
                      <img
                        src={previewUrl}
                        alt="Aperçu de la couverture"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CloudinaryImage
                        src={previewUrl}
                        width={400}
                        height={300}
                        alt="Aperçu de la couverture"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                ) : (
                  <>
                    <Upload size={22} aria-hidden="true" className="text-[#FDBA74]" />
                    <span className="text-[13px] font-medium text-[#F4F4F5]">
                      Cliquez pour choisir une couverture
                    </span>
                    <span className="text-[12px] text-[#A1A1AA]">JPG, PNG ou WEBP · Max 35 Mo</span>
                  </>
                )}
              </button>
              {albumFileErr && (
                <p
                  id={`${uid}-album-file-err`}
                  role="alert"
                  className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{albumFileErr}</span>
                </p>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale : Créer / Modifier Photo(s) ── */}
        <AdminModal
          isOpen={photoModalOpen}
          onClose={() => !photoForm.processing && closePhotoModal()}
          title={selectedPhoto ? 'Modifier la photo' : 'Ajouter des photos'}
          subtitle={
            selectedPhoto
              ? 'Modifiez la légende, la date ou remplacez le fichier.'
              : 'Sélection multiple disponible pour un enregistrement groupé.'
          }
          size={selectedPhoto ? 'md' : 'lg'}
          footer={
            <>
              <button
                type="button"
                onClick={closePhotoModal}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="submit"
                form={photoFormId}
                disabled={
                  photoForm.processing || (!selectedPhoto && selectedPhotoFiles.length === 0)
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                {photoForm.processing ? (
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
                    <Check size={15} aria-hidden="true" />
                    <span>
                      {selectedPhoto
                        ? 'Enregistrer'
                        : selectedPhotoFiles.length > 1
                          ? `Enregistrer (${selectedPhotoFiles.length} photos)`
                          : 'Enregistrer la photo'}
                    </span>
                  </>
                )}
              </button>
            </>
          }
        >
          <form id={photoFormId} onSubmit={submitPhoto} className="space-y-4">
            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`${uid}-photo-title`}
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Titre / Légende
                </label>
                <span className="text-[12px] text-[#A1A1AA]">
                  {selectedPhoto ? 'Optionnel' : 'Optionnel · appliqué au lot'}
                </span>
              </div>
              <input
                id={`${uid}-photo-title`}
                name="title"
                type="text"
                autoComplete="off"
                maxLength={300}
                value={photoForm.data.title}
                onChange={(e) => photoForm.setData('title', e.target.value)}
                aria-invalid={Boolean(photoForm.errors.title)}
                aria-describedby={photoForm.errors.title ? `${uid}-photo-title-err` : undefined}
                placeholder="Ex. Culte de louange et d'adoration…"
                className={getFieldClass(photoForm.errors.title)}
              />
              {photoForm.errors.title && (
                <p
                  id={`${uid}-photo-title-err`}
                  role="alert"
                  className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  {photoForm.errors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-photo-album`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Album de destination{' '}
                  <span aria-hidden="true" className="text-[#F87171]">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-photo-album`}
                  name="galeryId"
                  value={photoForm.data.galeryId}
                  onChange={(e) => photoForm.setData('galeryId', Number(e.target.value))}
                  aria-invalid={Boolean(photoForm.errors.galeryId)}
                  aria-describedby={
                    photoForm.errors.galeryId ? `${uid}-photo-album-err` : undefined
                  }
                  className={`${getFieldClass(photoForm.errors.galeryId)} cursor-pointer`}
                >
                  {categories.map((cat) => {
                    const catAlbums = allGaleries.filter((g) => g.catGaleryId === cat.id)
                    if (catAlbums.length === 0) return null
                    return (
                      <optgroup
                        key={cat.id}
                        label={cat.name}
                        className="bg-[#0F1115] text-[#A1A1AA]"
                      >
                        {catAlbums.map((g) => (
                          <option key={g.id} value={g.id} className="bg-[#0F1115] text-[#F4F4F5]">
                            {g.title}
                          </option>
                        ))}
                      </optgroup>
                    )
                  })}
                  {allGaleries
                    .filter((g) => !categories.some((c) => c.id === g.catGaleryId))
                    .map((g) => (
                      <option key={g.id} value={g.id} className="bg-[#0F1115] text-[#F4F4F5]">
                        {g.title}
                      </option>
                    ))}
                </select>
                {photoForm.errors.galeryId && (
                  <p
                    id={`${uid}-photo-album-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {photoForm.errors.galeryId}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <label
                    htmlFor={`${uid}-photo-date`}
                    className="block text-[13px] font-medium text-[#D4D4D8]"
                  >
                    Date de prise
                  </label>
                  <span className="text-[12px] text-[#A1A1AA]">Optionnel</span>
                </div>
                <input
                  id={`${uid}-photo-date`}
                  name="date"
                  type="date"
                  value={photoForm.data.date}
                  onChange={(e) => photoForm.setData('date', e.target.value)}
                  aria-invalid={Boolean(photoForm.errors.date)}
                  aria-describedby={photoForm.errors.date ? `${uid}-photo-date-err` : undefined}
                  className={`${getFieldClass(photoForm.errors.date)} cursor-pointer`}
                />
                {photoForm.errors.date && (
                  <p
                    id={`${uid}-photo-date-err`}
                    role="alert"
                    className="mt-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    {photoForm.errors.date}
                  </p>
                )}
              </div>
            </div>

            {selectedPhoto ? (
              <div className="space-y-2">
                <span
                  id={`${uid}-photo-single-label`}
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Remplacer l'image
                </span>
                <input
                  id={`${uid}-photo-single-file`}
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => handleFileChange(e, 'photo')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-labelledby={`${uid}-photo-single-label`}
                  aria-describedby={multiFileErr ? `${uid}-photo-file-err` : undefined}
                  className={`w-full rounded-xl border border-dashed p-4 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                    multiFileErr
                      ? 'border-[#F87171] bg-[#DC2626]/10'
                      : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                  }`}
                >
                  {previewUrl ? (
                    <div className="w-full h-44 rounded-lg overflow-hidden border border-[#2E3442]">
                      {previewUrl.startsWith('blob:') || previewUrl.startsWith('data:') ? (
                        <img
                          src={previewUrl}
                          alt="Aperçu de la photo"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CloudinaryImage
                          src={previewUrl}
                          width={400}
                          height={300}
                          alt="Aperçu de la photo"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  ) : (
                    <>
                      <Upload size={22} aria-hidden="true" className="text-[#FDBA74]" />
                      <span className="text-[13px] font-medium text-[#F4F4F5]">
                        Cliquez pour remplacer la photo
                      </span>
                      <span className="text-[12px] text-[#A1A1AA]">
                        JPG, PNG ou WEBP · Max 35 Mo
                      </span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    id={`${uid}-photo-multi-label`}
                    className="text-[13px] font-medium text-[#D4D4D8]"
                  >
                    Images à téléverser{' '}
                    <span aria-hidden="true" className="text-[#F87171]">
                      *
                    </span>
                  </span>
                  {selectedPhotoFiles.length > 0 && (
                    <span className="text-[12px] font-medium text-[#FDBA74] tabular-nums">
                      {selectedPhotoFiles.length} photo{selectedPhotoFiles.length > 1 ? 's' : ''}{' '}
                      prête{selectedPhotoFiles.length > 1 ? 's' : ''}
                    </span>
                  )}
                </div>

                <input
                  id={`${uid}-photo-multi-file`}
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleAddPhotoFiles(e.target.files)
                      e.target.value = ''
                    }
                  }}
                  className="hidden"
                />

                {selectedPhotoFiles.length === 0 ? (
                  <button
                    type="button"
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragging(true)
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      setIsDragging(false)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragging(false)
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        handleAddPhotoFiles(e.dataTransfer.files)
                      }
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    aria-labelledby={`${uid}-photo-multi-label`}
                    aria-describedby={multiFileErr ? `${uid}-photo-file-err` : undefined}
                    className={`w-full rounded-xl border border-dashed px-4 py-8 flex flex-col items-center justify-center gap-2.5 text-center cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                      isDragging
                        ? 'border-[#C35100] bg-[#C35100]/10'
                        : multiFileErr
                          ? 'border-[#F87171] bg-[#DC2626]/10'
                          : 'border-[#2E3442] bg-[#0F1115] hover:border-[#C35100]/70 hover:bg-[#12151B]'
                    }`}
                  >
                    <Images size={26} aria-hidden="true" className="text-[#FDBA74]" />
                    <span className="text-[14px] font-medium text-[#F4F4F5]">
                      Glissez-déposez vos photos ou cliquez pour parcourir
                    </span>
                    <span className="text-[12px] text-[#A1A1AA]">
                      Sélection multiple · JPG, PNG ou WEBP · Max 35 Mo par envoi
                    </span>
                  </button>
                ) : (
                  <div className="space-y-3 rounded-xl border border-[#262B36] bg-[#0F1115] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#222732]">
                      <div className="flex items-center gap-2 text-[12px] text-[#A1A1AA] tabular-nums">
                        <span className="px-2 py-0.5 rounded-md border border-[#C35100]/40 bg-[#C35100]/12 text-[#FDBA74] font-semibold">
                          {selectedPhotoFiles.length} photo
                          {selectedPhotoFiles.length > 1 ? 's' : ''}
                        </span>
                        <span>
                          Total :{' '}
                          {formatFileSize(selectedPhotoFiles.reduce((acc, f) => acc + f.size, 0))}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border border-[#2E3442] bg-[#161920] text-[12px] font-medium text-[#F4F4F5] hover:border-[#C35100] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                        >
                          <Plus size={13} aria-hidden="true" />
                          <span>Ajouter</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleClearAllPhotoFiles}
                          className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-[36px] px-3 rounded-lg border border-[#DC2626]/35 bg-[#DC2626]/10 text-[12px] font-medium text-[#FCA5A5] hover:bg-[#DC2626]/20 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                          <span>Tout retirer</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-0.5">
                      {photoPreviews.map((p, idx) => (
                        <div
                          key={p.id}
                          className="relative aspect-square rounded-lg border border-[#2E3442] bg-[#161920] overflow-hidden"
                        >
                          <img src={p.url} alt={p.name} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemovePhotoFile(idx)}
                            aria-label={`Retirer ${p.name}`}
                            className="absolute top-1.5 right-1.5 inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#0F1115]/90 border border-[#2E3442] text-[#F4F4F5] hover:bg-[#DC2626] hover:border-[#DC2626] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                          <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#0F1115]/85 text-[10px] text-[#E4E4E7] tabular-nums">
                            {p.size}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {multiFileErr && (
              <p
                id={`${uid}-photo-file-err`}
                role="alert"
                className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{multiFileErr}</span>
              </p>
            )}
          </form>
        </AdminModal>

        {/* ── Modale : Catégories d'albums (avec confirmation inline sans double modale) ── */}
        <AdminModal
          isOpen={catModalOpen}
          onClose={() => !catForm.processing && deletingCatId === null && closeCatModal()}
          title="Catégories d'albums"
          subtitle="Ajoutez, renommez ou supprimez les catégories de la galerie."
          size="sm"
        >
          <div className="space-y-5">
            <form onSubmit={submitCategory} className="space-y-1.5">
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <label htmlFor={`${uid}-cat-name`} className="sr-only">
                    Nom de la catégorie
                  </label>
                  <input
                    id={`${uid}-cat-name`}
                    name="categoryName"
                    type="text"
                    autoComplete="off"
                    required
                    minLength={3}
                    maxLength={150}
                    value={catForm.data.name}
                    onChange={(e) => catForm.setData('name', e.target.value)}
                    aria-invalid={Boolean(catForm.errors.name)}
                    aria-describedby={catForm.errors.name ? `${uid}-cat-name-err` : undefined}
                    placeholder={selectedCat ? 'Renommer la catégorie…' : 'Nouvelle catégorie…'}
                    className={getFieldClass(catForm.errors.name)}
                  />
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
              </div>
              {catForm.errors.name && (
                <p
                  id={`${uid}-cat-name-err`}
                  role="alert"
                  className="text-[12px] font-medium text-[#FCA5A5]"
                >
                  {catForm.errors.name}
                </p>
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
                        className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md bg-[#DC2626] text-white text-[12px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                      >
                        {deletingCatId === cat.id ? 'Suppression…' : 'Confirmer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCatId(null)}
                        disabled={deletingCatId === cat.id}
                        className="inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] px-3 rounded-md border border-[#2E3442] text-[#D4D4D8] text-[12px] font-medium hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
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
                  Aucune catégorie enregistrée.
                </p>
              )}
            </div>
          </div>
        </AdminModal>

        {/* ── Modale : Aperçu photo plein cadre ── */}
        <AdminModal
          isOpen={Boolean(lightboxPhoto)}
          onClose={() => setLightboxPhoto(null)}
          title={lightboxPhoto?.title || 'Aperçu de la photo'}
          subtitle={
            lightboxPhoto
              ? [
                  lightboxPhoto.galery?.title,
                  lightboxPhoto.date ? formatFrenchDate(lightboxPhoto.date, 'long') : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : undefined
          }
          size="xl"
        >
          {lightboxPhoto && lightboxSafeUrl && (
            <div className="rounded-xl overflow-hidden bg-[#0A0C10] border border-[#262B36] flex items-center justify-center">
              <CloudinaryImage
                src={lightboxSafeUrl}
                width={1600}
                alt={lightboxPhoto.title || 'Photo de la galerie'}
                className="max-w-full max-h-[70vh] w-auto object-contain"
              />
            </div>
          )}
        </AdminModal>

        {/* ── Modale : Suppression Album / Photo ── */}
        <AdminModal
          isOpen={Boolean(deleteModal)}
          onClose={() => {
            if (isDeleting) return
            setDeleteModal(null)
            setSelectedAlbum(null)
            setSelectedPhoto(null)
          }}
          title={deleteModal === 'album' ? "Supprimer l'album" : 'Supprimer la photo'}
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => {
                  setDeleteModal(null)
                  setSelectedAlbum(null)
                  setSelectedPhoto(null)
                }}
                disabled={isDeleting}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={deleteModal === 'album' ? confirmDeleteAlbum : confirmDeletePhoto}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {deleteModal === 'album' && selectedAlbum && (
            <div className="space-y-3 text-[14px] text-[#D4D4D8] leading-relaxed">
              <p>
                Voulez-vous vraiment supprimer l'album{' '}
                <strong className="font-semibold text-[#F4F4F5]">« {selectedAlbum.title} »</strong>{' '}
                ?
              </p>
              <div className="rounded-lg border border-[#DC2626]/35 bg-[#DC2626]/10 p-3 flex items-start gap-2.5 text-[12px] text-[#FCA5A5]">
                <AlertCircle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                <p className="leading-snug">
                  Cette action supprimera également toutes les photos rattachées à cet album sur
                  Cloudinary.
                </p>
              </div>
            </div>
          )}

          {deleteModal === 'photo' && selectedPhoto && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous supprimer définitivement cette photo de la galerie et de Cloudinary ?
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
