import { Head, router, useForm } from '@inertiajs/react'
import { useEffect, useId, useRef, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import CloudinaryImage from '../../components/CloudinaryImage'
import {
  AlertCircle,
  Check,
  ImageIcon,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react'

interface Ministry {
  id: number
  name: string
}

interface Member {
  id: number
  firstname: string
  lastname: string
  email: string | null
  phone: string | null
  gender: 'M' | 'F' | null
  dateIntegration: string | null
  statut: 'actif' | 'inactif'
  typeMember: 'responsable' | 'membre' | 'visiteur' | null
  ministryId: number | null
  ministry: Ministry | null
  createdAt: string
  coverImg: string | null
}

interface Props {
  members: {
    data: Member[]
    meta: any
    links?: any[]
  }
  ministries: Ministry[]
  filters: {
    ministryId: string | number | null
    search: string | null
  }
}

const TYPE_MEMBER_LABELS: Record<string, string> = {
  responsable: 'Responsable',
  membre: 'Membre',
  visiteur: 'Visiteur',
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminMembres({ members, ministries = [], filters }: Props) {
  const uid = useId()
  const formId = `${uid}-member-form`

  const [search, setSearch] = useState(filters?.search || '')
  const [ministryId, setMinistryId] = useState(filters?.ministryId || '')
  const isMounted = useRef(false)

  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true
      return
    }

    const timeoutId = setTimeout(() => {
      router.get(
        '/admin/membres',
        { search, ministryId },
        {
          preserveState: true,
          replace: true,
        }
      )
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [search, ministryId])

  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [printModal, setPrintModal] = useState(false)
  const [printMode, setPrintMode] = useState<'global' | 'ministry'>('global')
  const [printMinistryId, setPrintMinistryId] = useState('')

  const visibleMinistries = ministries.filter((m) => !m.name.toLowerCase().includes('test'))

  const form = useForm({
    firstname: '',
    lastname: '',
    email: '',
    phone: '',
    gender: 'M' as 'M' | 'F',
    dateIntegration: '',
    statut: 'actif' as 'actif' | 'inactif',
    typeMember: 'membre' as 'responsable' | 'membre' | 'visiteur',
    ministryId: '' as number | string,
    coverImg: null as File | null,
  })

  const coverInputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (form.data.coverImg) {
      const url = URL.createObjectURL(form.data.coverImg)
      setPreview(url)
      return () => URL.revokeObjectURL(url)
    } else if (selectedMember?.coverImg) {
      setPreview(selectedMember.coverImg)
    } else {
      setPreview(null)
    }
  }, [form.data.coverImg, selectedMember])

  const handleReset = () => {
    setSearch('')
    setMinistryId('')
  }

  function closeModal() {
    setModal(null)
    setSelectedMember(null)
    form.clearErrors()
    form.reset()
    if (coverInputRef.current) {
      coverInputRef.current.value = ''
    }
  }

  function openAdd() {
    form.reset()
    form.clearErrors()
    setSelectedMember(null)
    setModal('add')
  }

  function openEdit(m: Member) {
    form.reset()
    form.clearErrors()
    form.setData({
      firstname: m.firstname,
      lastname: m.lastname,
      email: m.email || '',
      phone: m.phone || '',
      gender: m.gender || 'M',
      dateIntegration: m.dateIntegration ? m.dateIntegration.split('T')[0] : '',
      statut: m.statut,
      typeMember: m.typeMember || 'membre',
      ministryId: m.ministryId || '',
      coverImg: null,
    })
    setSelectedMember(m)
    setModal('edit')
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (form.processing) return
    if (modal === 'add') {
      form.post('/admin/members', {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    } else if (modal === 'edit' && selectedMember) {
      form.post(`/admin/members/${selectedMember.id}?_method=PUT`, {
        forceFormData: true,
        onSuccess: () => closeModal(),
      })
    }
  }

  function handlePrint() {
    let url = '/admin/membres/print'
    if (printMode === 'ministry' && printMinistryId) {
      url += `?ministryId=${printMinistryId}`
    }
    window.open(url, '_blank', 'noopener,noreferrer')
    setPrintModal(false)
  }

  function destroy() {
    if (!selectedMember || isDeleting) return
    setIsDeleting(true)
    router.delete(`/admin/members/${selectedMember.id}`, {
      onSuccess: () => closeModal(),
      onFinish: () => setIsDeleting(false),
    })
  }

  const membersList = members?.data || []
  const totalCount = members?.meta?.total ?? membersList.length

  return (
    <>
      <Head title="Membres — Admin Phila MDT" />
      <AdminLayout title="Gestion des membres">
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
                  name="member-search"
                  autoComplete="off"
                  aria-label="Rechercher un membre par nom, e-mail ou téléphone"
                  placeholder="Rechercher par nom, e-mail ou téléphone…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                aria-label="Filtrer par ministère"
                value={ministryId}
                onChange={(e) => setMinistryId(e.target.value)}
                className="min-h-[44px] min-w-[180px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les ministères
                </option>
                {visibleMinistries.map((min) => (
                  <option key={min.id} value={min.id} className="bg-[#0F1115] text-[#F4F4F5]">
                    {min.name}
                  </option>
                ))}
              </select>

              {(search || ministryId) && (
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
                onClick={() => {
                  setPrintMode('global')
                  setPrintMinistryId('')
                  setPrintModal(true)
                }}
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
                <span>Ajouter un membre</span>
              </button>
            </div>
          </div>

          {/* ── Tableau des membres ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <Users size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Répertoire des membres</span>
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
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Membre
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Contact
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Ministère
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Catégorie &amp; statut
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
                  {membersList.map((m) => {
                    const displayName = `${m.firstname || ''} ${m.lastname || ''}`.trim()
                    const initials = `${m.firstname?.[0] ?? ''}${m.lastname?.[0] ?? ''}` || '?'
                    const genderLabel =
                      m.gender === 'M' ? 'Homme' : m.gender === 'F' ? 'Femme' : '—'

                    return (
                      <tr key={m.id} className="hover:bg-[#1E232E]/60 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            {m.coverImg ? (
                              <CloudinaryImage
                                src={m.coverImg}
                                width={80}
                                height={80}
                                alt={displayName}
                                className="w-10 h-10 rounded-full object-cover border border-[#2E3442] shrink-0"
                              />
                            ) : (
                              <div
                                aria-hidden="true"
                                className="w-10 h-10 rounded-full bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#E4E4E7] font-semibold uppercase text-[12px] shrink-0"
                              >
                                {initials}
                              </div>
                            )}
                            <div>
                              <div className="text-[14px] font-medium text-[#F4F4F5] whitespace-nowrap">
                                {displayName}
                              </div>
                              <div className="text-[12px] text-[#A1A1AA]">{genderLabel}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="space-y-1">
                            {m.phone && (
                              <div className="flex items-center gap-2 text-[13px] text-[#D4D4D8] tabular-nums whitespace-nowrap">
                                <Phone
                                  size={13}
                                  aria-hidden="true"
                                  className="text-[#8B93A7] shrink-0"
                                />
                                <span>{m.phone}</span>
                              </div>
                            )}
                            {m.email && (
                              <div className="flex items-center gap-2 text-[12px] text-[#A1A1AA] whitespace-nowrap">
                                <Mail
                                  size={12}
                                  aria-hidden="true"
                                  className="text-[#8B93A7] shrink-0"
                                />
                                <span>{m.email}</span>
                              </div>
                            )}
                            {!m.phone && !m.email && (
                              <span className="text-[13px] text-[#8B93A7]">—</span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          {m.ministry ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md border border-[#2E3442] bg-[#1E232E] text-[12px] font-medium text-[#E4E4E7]">
                              {m.ministry.name}
                            </span>
                          ) : (
                            <span className="text-[13px] text-[#A1A1AA] italic">
                              Aucun ministère
                            </span>
                          )}
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[12px] font-medium ${
                                m.statut === 'actif'
                                  ? 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]'
                                  : 'border-[#3F4654] bg-[#1E232E] text-[#B5BCCB]'
                              }`}
                            >
                              {m.statut === 'actif' ? 'Actif' : 'Inactif'}
                            </span>
                            <span className="text-[12px] text-[#B5BCCB]">
                              {m.typeMember
                                ? (TYPE_MEMBER_LABELS[m.typeMember] ?? m.typeMember)
                                : 'Non défini'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(m)}
                              aria-label={`Modifier ${displayName}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMember(m)
                                setModal('delete')
                              }}
                              aria-label={`Supprimer ${displayName}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {membersList.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-[14px] text-[#A1A1AA]">
                        Aucun membre trouvé pour cette sélection.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination meta={members?.meta} links={members?.links} />
          </div>
        </div>

        {/* ── Modale Ajout / Modification ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={closeModal}
          title={modal === 'add' ? 'Ajouter un membre' : 'Modifier le membre'}
          subtitle="Renseignez la fiche du membre et son rattachement à un ministère."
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
          <form id={formId} onSubmit={submit} className="space-y-5">
            {/* Photo de profil */}
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#D4D4D8]">
                <ImageIcon size={14} aria-hidden="true" className="text-[#A1A1AA]" />
                <span>Photo de profil</span>
                <span className="text-[12px] font-normal text-[#A1A1AA]">(optionnelle)</span>
              </span>

              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#262B36] bg-[#0F1115] p-3.5">
                <div className="w-16 h-16 rounded-full border border-[#2E3442] overflow-hidden bg-[#161920] flex items-center justify-center shrink-0">
                  {preview ? (
                    <CloudinaryImage
                      src={preview}
                      width={128}
                      height={128}
                      alt="Aperçu de la photo du membre"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={26} aria-hidden="true" className="text-[#8B93A7]" />
                  )}
                </div>

                <div className="flex-1 min-w-[180px] space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-3.5 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#F4F4F5] hover:border-[#4B5563] hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                    >
                      <Upload size={14} aria-hidden="true" />
                      <span>{form.data.coverImg ? 'Changer la photo' : 'Choisir une photo'}</span>
                    </button>
                    {form.data.coverImg && (
                      <button
                        type="button"
                        onClick={() => {
                          form.setData('coverImg', null)
                          if (coverInputRef.current) {
                            coverInputRef.current.value = ''
                          }
                        }}
                        aria-label="Retirer la photo sélectionnée"
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border border-[#2E3442] text-[#A1A1AA] hover:text-[#FCA5A5] hover:border-[#DC2626]/40 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <input
                    id={`${uid}-coverImg`}
                    name="coverImg"
                    type="file"
                    ref={coverInputRef}
                    className="sr-only"
                    accept="image/*"
                    onChange={(e) =>
                      form.setData('coverImg', e.target.files ? e.target.files[0] : null)
                    }
                  />
                  <p className="text-[12px] text-[#A1A1AA] truncate">
                    {form.data.coverImg ? form.data.coverImg.name : 'JPG, PNG ou WEBP · Max 35 Mo.'}
                  </p>
                </div>
              </div>
              {form.errors.coverImg && (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{form.errors.coverImg}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  placeholder="Ex. Grâce…"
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
                  placeholder="Ex. Mbuyi…"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  placeholder="nom@exemple.com…"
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-gender`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Genre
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
                  htmlFor={`${uid}-statut`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Statut
                </label>
                <select
                  id={`${uid}-statut`}
                  name="statut"
                  value={form.data.statut}
                  onChange={(e) => form.setData('statut', e.target.value as 'actif' | 'inactif')}
                  aria-invalid={Boolean(form.errors.statut)}
                  aria-describedby={form.errors.statut ? `${uid}-statut-err` : undefined}
                  className={`${getFieldClass(form.errors.statut)} cursor-pointer`}
                >
                  <option value="actif" className="bg-[#0F1115] text-[#F4F4F5]">
                    Actif
                  </option>
                  <option value="inactif" className="bg-[#0F1115] text-[#F4F4F5]">
                    Inactif
                  </option>
                </select>
                {form.errors.statut && (
                  <p
                    id={`${uid}-statut-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.statut}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-typeMember`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Catégorie
                </label>
                <select
                  id={`${uid}-typeMember`}
                  name="typeMember"
                  value={form.data.typeMember}
                  onChange={(e) =>
                    form.setData(
                      'typeMember',
                      e.target.value as 'responsable' | 'membre' | 'visiteur'
                    )
                  }
                  aria-invalid={Boolean(form.errors.typeMember)}
                  aria-describedby={form.errors.typeMember ? `${uid}-typeMember-err` : undefined}
                  className={`${getFieldClass(form.errors.typeMember)} cursor-pointer`}
                >
                  <option value="membre" className="bg-[#0F1115] text-[#F4F4F5]">
                    Membre
                  </option>
                  <option value="responsable" className="bg-[#0F1115] text-[#F4F4F5]">
                    Responsable
                  </option>
                  <option value="visiteur" className="bg-[#0F1115] text-[#F4F4F5]">
                    Visiteur
                  </option>
                </select>
                {form.errors.typeMember && (
                  <p
                    id={`${uid}-typeMember-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.typeMember}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-ministryId`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Ministère
                </label>
                <select
                  id={`${uid}-ministryId`}
                  name="ministryId"
                  value={form.data.ministryId}
                  onChange={(e) => form.setData('ministryId', e.target.value)}
                  aria-invalid={Boolean(form.errors.ministryId)}
                  aria-describedby={form.errors.ministryId ? `${uid}-ministryId-err` : undefined}
                  className={`${getFieldClass(form.errors.ministryId)} cursor-pointer`}
                >
                  <option value="" className="bg-[#0F1115] text-[#F4F4F5]">
                    Aucun ministère
                  </option>
                  {ministries.map((min) => (
                    <option key={min.id} value={min.id} className="bg-[#0F1115] text-[#F4F4F5]">
                      {min.name}
                    </option>
                  ))}
                </select>
                {form.errors.ministryId && (
                  <p
                    id={`${uid}-ministryId-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.ministryId}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-dateIntegration`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Date d'intégration
                </label>
                <input
                  id={`${uid}-dateIntegration`}
                  name="dateIntegration"
                  type="date"
                  value={form.data.dateIntegration}
                  onChange={(e) => form.setData('dateIntegration', e.target.value)}
                  aria-invalid={Boolean(form.errors.dateIntegration)}
                  aria-describedby={
                    form.errors.dateIntegration ? `${uid}-dateIntegration-err` : undefined
                  }
                  className={`${getFieldClass(form.errors.dateIntegration)} cursor-pointer`}
                />
                {form.errors.dateIntegration && (
                  <p
                    id={`${uid}-dateIntegration-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{form.errors.dateIntegration}</span>
                  </p>
                )}
              </div>
            </div>
          </form>
        </AdminModal>

        {/* ── Modale Suppression ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selectedMember)}
          onClose={closeModal}
          title="Supprimer le membre"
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
                onClick={destroy}
                disabled={isDeleting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {isDeleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {selectedMember && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment supprimer{' '}
              <strong className="font-semibold text-[#F4F4F5]">
                {selectedMember.firstname} {selectedMember.lastname}
              </strong>{' '}
              du répertoire des membres ? Cette action est irréversible.
            </p>
          )}
        </AdminModal>

        {/* ── Modale Options d'impression ── */}
        <AdminModal
          isOpen={printModal}
          onClose={() => setPrintModal(false)}
          title="Options d'impression"
          subtitle="Choisissez la portée du répertoire A4 paysage à imprimer."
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
                onClick={handlePrint}
                disabled={
                  printMode === 'ministry' && (!printMinistryId || visibleMinistries.length === 0)
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <Printer size={15} aria-hidden="true" />
                <span>Ouvrir l'aperçu</span>
              </button>
            </>
          }
        >
          <div className="space-y-3" role="radiogroup" aria-label="Portée du document à imprimer">
            <label className="flex items-start gap-3 p-3.5 rounded-xl border border-[#2E3442] bg-[#0F1115] hover:border-[#4B5563] cursor-pointer transition-colors">
              <input
                type="radio"
                name="print_type"
                checked={printMode === 'global'}
                onChange={() => setPrintMode('global')}
                className="mt-0.5 h-4 w-4 accent-[#C35100] cursor-pointer"
              />
              <div>
                <div className="text-[14px] font-medium text-[#F4F4F5]">Liste globale</div>
                <div className="text-[12px] text-[#A1A1AA] mt-0.5">
                  Tous les membres enregistrés de l'église.
                </div>
              </div>
            </label>

            <div className="flex flex-col gap-3 p-3.5 rounded-xl border border-[#2E3442] bg-[#0F1115] hover:border-[#4B5563] transition-colors">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="radio"
                  name="print_type"
                  checked={printMode === 'ministry'}
                  onChange={() => {
                    setPrintMode('ministry')
                    if (!printMinistryId && visibleMinistries[0]) {
                      setPrintMinistryId(String(visibleMinistries[0].id))
                    }
                  }}
                  className="mt-0.5 h-4 w-4 accent-[#C35100] cursor-pointer"
                />
                <div>
                  <div className="text-[14px] font-medium text-[#F4F4F5]">Par ministère</div>
                  <div className="text-[12px] text-[#A1A1AA] mt-0.5">
                    Uniquement les membres rattachés à un département.
                  </div>
                </div>
              </label>

              {printMode === 'ministry' && (
                <div className="pl-7">
                  {visibleMinistries.length > 0 ? (
                    <select
                      aria-label="Choisir le ministère à imprimer"
                      value={printMinistryId}
                      onChange={(e) => setPrintMinistryId(e.target.value)}
                      className={`${getFieldClass()} cursor-pointer`}
                    >
                      {visibleMinistries.map((min) => (
                        <option key={min.id} value={min.id} className="bg-[#0F1115] text-[#F4F4F5]">
                          {min.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[12px] text-[#A1A1AA] italic">Aucun ministère disponible.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </AdminModal>
      </AdminLayout>
    </>
  )
}
