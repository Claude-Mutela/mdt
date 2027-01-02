import { Head, useForm } from '@inertiajs/react'
import { useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'

type Role =
  | 'admin'
  | 'superadmin'
  | 'user'
  | 'pasteur'
  | 'tresorier'
  | 'financier'
  | 'mdtcom'
  | 'administration'
  | 'porte_integration'

type Statut = 'en_attente' | 'actif' | 'inactif' | 'suspendu'

interface Utilisateur {
  id: number
  firstname: string
  lastname: string
  email: string
  role: Role
  status: Statut
}

interface UsersProps {
  users: {
    meta: any
    links?: any[]
    data: Utilisateur[]
  }
}

const ROLE_OPTIONS: Array<{ value: Role; label: string }> = [
  { value: 'superadmin', label: 'Super Administrateur' },
  { value: 'admin', label: 'Administrateur' },
  { value: 'pasteur', label: 'Pasteur' },
  { value: 'administration', label: 'Administration' },
  { value: 'tresorier', label: 'Trésorier' },
  { value: 'financier', label: 'Financier' },
  { value: 'mdtcom', label: 'Communication MDT' },
  { value: 'porte_integration', label: "Porte d'Intégration" },
  { value: 'user', label: 'Utilisateur' },
]

const ROLE_LABELS: Record<string, string> = Object.fromEntries(
  ROLE_OPTIONS.map((r) => [r.value, r.label])
)

const STATUT_OPTIONS: Array<{ value: Statut; label: string }> = [
  { value: 'en_attente', label: 'En attente' },
  { value: 'actif', label: 'Actif' },
  { value: 'inactif', label: 'Inactif' },
  { value: 'suspendu', label: 'Suspendu' },
]

const STATUT_LABELS: Record<string, string> = Object.fromEntries(
  STATUT_OPTIONS.map((s) => [s.value, s.label])
)

function getRoleBadgeClass(role: Role): string {
  if (role === 'superadmin' || role === 'admin' || role === 'pasteur') {
    return 'border-[#C35100]/40 bg-[#C35100]/12 text-[#FDBA74]'
  }
  if (role === 'user') {
    return 'border-[#262B36] bg-[#12151B] text-[#B5BCCB]'
  }
  return 'border-[#2E3442] bg-[#1E232E] text-[#E4E4E7]'
}

function getStatutBadgeClass(statut: Statut): string {
  switch (statut) {
    case 'actif':
      return 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]'
    case 'en_attente':
      return 'border-[#D97706]/35 bg-[#D97706]/12 text-[#FCD34D]'
    case 'suspendu':
      return 'border-[#DC2626]/35 bg-[#DC2626]/12 text-[#FCA5A5]'
    default:
      return 'border-[#3F4654] bg-[#1E232E] text-[#B5BCCB]'
  }
}

function getFieldClass(hasError?: string): string {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

export default function AdminUsers({ users }: UsersProps) {
  const uid = useId()
  const formId = `${uid}-user-form`
  const [search, setSearch] = useState('')
  const [filtreRole, setFiltreRole] = useState('Tous')
  const [filtreStatut, setFiltreStatut] = useState('Tous')
  const [modal, setModal] = useState<'add' | 'edit' | 'delete' | null>(null)
  const [selected, setSelected] = useState<Utilisateur | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const {
    data,
    setData,
    post,
    put,
    delete: destroy,
    processing,
    errors,
    reset,
    clearErrors,
  } = useForm({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    role: 'user' as Role,
    status: 'en_attente' as Statut,
  })

  const usersList = users?.data || []

  const filtered = usersList.filter((u) => {
    const fullName = `${u.firstname || ''} ${u.lastname || ''}`.toLowerCase()
    const q = search.trim().toLowerCase()
    const matchSearch = !q || fullName.includes(q) || (u.email || '').toLowerCase().includes(q)
    const matchRole = filtreRole === 'Tous' || u.role === filtreRole
    const matchStatut = filtreStatut === 'Tous' || u.status === filtreStatut
    return matchSearch && matchRole && matchStatut
  })

  const hasActiveFilters = Boolean(search || filtreRole !== 'Tous' || filtreStatut !== 'Tous')

  function resetFilters() {
    setSearch('')
    setFiltreRole('Tous')
    setFiltreStatut('Tous')
  }

  function openAdd() {
    clearErrors()
    reset()
    setSelected(null)
    setShowPassword(false)
    setModal('add')
  }

  function openEdit(u: Utilisateur) {
    clearErrors()
    setSelected(u)
    setShowPassword(false)
    setData({
      firstname: u.firstname || '',
      lastname: u.lastname || '',
      email: u.email || '',
      password: '',
      role: u.role,
      status: u.status,
    })
    setModal('edit')
  }

  function openDelete(u: Utilisateur) {
    setSelected(u)
    setModal('delete')
  }

  function closeModal() {
    setModal(null)
    setSelected(null)
    setShowPassword(false)
    clearErrors()
    reset()
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (processing) return
    if (modal === 'add') {
      post('/admin/users', {
        onSuccess: () => closeModal(),
      })
    } else if (modal === 'edit' && selected) {
      put(`/admin/users/${selected.id}`, {
        onSuccess: () => closeModal(),
      })
    }
  }

  function handleDelete() {
    if (!selected || processing) return
    destroy(`/admin/users/${selected.id}`, {
      onSuccess: () => closeModal(),
    })
  }

  return (
    <>
      <Head title="Utilisateurs — Admin Phila MDT" />
      <AdminLayout title="Gestion des utilisateurs">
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
                  name="user-search"
                  autoComplete="off"
                  aria-label="Rechercher un utilisateur par nom ou e-mail"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par nom ou e-mail…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                aria-label="Filtrer par rôle"
                value={filtreRole}
                onChange={(e) => setFiltreRole(e.target.value)}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="Tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les rôles
                </option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value} className="bg-[#0F1115] text-[#F4F4F5]">
                    {r.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrer par statut"
                value={filtreStatut}
                onChange={(e) => setFiltreStatut(e.target.value)}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="Tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les statuts
                </option>
                {STATUT_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value} className="bg-[#0F1115] text-[#F4F4F5]">
                    {s.label}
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

            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161920]"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Ajouter un utilisateur</span>
            </button>
          </div>

          {/* ── Tableau des utilisateurs ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <ShieldCheck size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Comptes utilisateurs</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({filtered.length})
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
                      Utilisateur
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Adresse e-mail
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Rôle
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
                  {filtered.map((u) => {
                    const displayName = `${u.firstname || ''} ${u.lastname || ''}`.trim() || u.email
                    const initials = `${u.firstname?.[0] ?? ''}${u.lastname?.[0] ?? ''}` || '?'
                    return (
                      <tr key={u.id} className="hover:bg-[#1E232E]/60 transition-colors">
                        <td className="px-4 sm:px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="w-9 h-9 rounded-full bg-[#1E232E] border border-[#2E3442] flex items-center justify-center text-[#E4E4E7] text-[12px] font-semibold shrink-0 uppercase"
                            >
                              {initials}
                            </div>
                            <span className="text-[14px] font-medium text-[#F4F4F5] whitespace-nowrap">
                              {displayName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-[13px] text-[#B5BCCB] whitespace-nowrap">
                          {u.email}
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${getRoleBadgeClass(u.role)}`}
                          >
                            {ROLE_LABELS[u.role] ?? u.role}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${getStatutBadgeClass(u.status)}`}
                          >
                            {STATUT_LABELS[u.status] ?? u.status}
                          </span>
                        </td>
                        <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(u)}
                              aria-label={`Modifier ${displayName}`}
                              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-white hover:bg-[#1E232E] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                            >
                              <Pencil size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDelete(u)}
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

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-[14px] text-[#A1A1AA]">
                        Aucun utilisateur ne correspond aux filtres sélectionnés.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination meta={users?.meta} links={users?.links} />
          </div>
        </div>

        {/* ── Modale Ajout / Modification ── */}
        <AdminModal
          isOpen={modal === 'add' || modal === 'edit'}
          onClose={closeModal}
          title={modal === 'add' ? 'Nouvel utilisateur' : "Modifier l'utilisateur"}
          subtitle={
            modal === 'add'
              ? 'Créez un accès nominatif et attribuez un rôle.'
              : 'Mettez à jour les informations ou le statut du compte.'
          }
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
                disabled={processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151B]"
              >
                {processing ? (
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`${uid}-firstname`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Prénom
                </label>
                <input
                  id={`${uid}-firstname`}
                  name="firstname"
                  type="text"
                  autoComplete="given-name"
                  value={data.firstname}
                  onChange={(e) => setData('firstname', e.target.value)}
                  aria-invalid={Boolean(errors.firstname)}
                  aria-describedby={errors.firstname ? `${uid}-firstname-err` : undefined}
                  placeholder="Ex. Jean…"
                  className={getFieldClass(errors.firstname)}
                  required
                />
                {errors.firstname && (
                  <p
                    id={`${uid}-firstname-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{errors.firstname}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`${uid}-lastname`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Nom
                </label>
                <input
                  id={`${uid}-lastname`}
                  name="lastname"
                  type="text"
                  autoComplete="family-name"
                  value={data.lastname}
                  onChange={(e) => setData('lastname', e.target.value)}
                  aria-invalid={Boolean(errors.lastname)}
                  aria-describedby={errors.lastname ? `${uid}-lastname-err` : undefined}
                  placeholder="Ex. Kabanga…"
                  className={getFieldClass(errors.lastname)}
                  required
                />
                {errors.lastname && (
                  <p
                    id={`${uid}-lastname-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{errors.lastname}</span>
                  </p>
                )}
              </div>
            </div>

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
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? `${uid}-email-err` : undefined}
                placeholder="prenom.nom@philamdt.church…"
                className={getFieldClass(errors.email)}
                required
              />
              {errors.email && (
                <p
                  id={`${uid}-email-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  htmlFor={`${uid}-password`}
                  className="block text-[13px] font-medium text-[#D4D4D8]"
                >
                  Mot de passe
                </label>
                {modal === 'edit' && (
                  <span className="text-[12px] text-[#A1A1AA]">Laisser vide si inchangé</span>
                )}
              </div>
              <div className="relative">
                <input
                  id={`${uid}-password`}
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  spellCheck={false}
                  value={data.password}
                  onChange={(e) => setData('password', e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? `${uid}-password-err` : undefined}
                  placeholder={
                    modal === 'add' ? 'Minimum 8 caractères…' : 'Laisser vide si inchangé…'
                  }
                  className={`${getFieldClass(errors.password)} pr-12`}
                  required={modal === 'add'}
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Afficher le mot de passe"
                  aria-pressed={showPassword}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-inset"
                >
                  {showPassword ? (
                    <EyeOff size={17} aria-hidden="true" />
                  ) : (
                    <Eye size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p
                  id={`${uid}-password-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            <div className={modal === 'edit' ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : 'block'}>
              <div>
                <label
                  htmlFor={`${uid}-role`}
                  className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                >
                  Rôle
                </label>
                <select
                  id={`${uid}-role`}
                  name="role"
                  value={data.role}
                  onChange={(e) => setData('role', e.target.value as Role)}
                  aria-invalid={Boolean(errors.role)}
                  aria-describedby={errors.role ? `${uid}-role-err` : undefined}
                  className={`${getFieldClass(errors.role)} cursor-pointer`}
                >
                  {ROLE_OPTIONS.map((r) => (
                    <option key={r.value} value={r.value} className="bg-[#0F1115] text-[#F4F4F5]">
                      {r.label}
                    </option>
                  ))}
                </select>
                {errors.role && (
                  <p
                    id={`${uid}-role-err`}
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                    <span>{errors.role}</span>
                  </p>
                )}
              </div>

              {modal === 'edit' && (
                <div>
                  <label
                    htmlFor={`${uid}-status`}
                    className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
                  >
                    Statut du compte
                  </label>
                  <select
                    id={`${uid}-status`}
                    name="status"
                    value={data.status}
                    onChange={(e) => setData('status', e.target.value as Statut)}
                    aria-invalid={Boolean(errors.status)}
                    aria-describedby={errors.status ? `${uid}-status-err` : undefined}
                    className={`${getFieldClass(errors.status)} cursor-pointer`}
                  >
                    {STATUT_OPTIONS.map((s) => (
                      <option key={s.value} value={s.value} className="bg-[#0F1115] text-[#F4F4F5]">
                        {s.label}
                      </option>
                    ))}
                  </select>
                  {errors.status && (
                    <p
                      id={`${uid}-status-err`}
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                    >
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>{errors.status}</span>
                    </p>
                  )}
                </div>
              )}
            </div>
          </form>
        </AdminModal>

        {/* ── Modale Suppression ── */}
        <AdminModal
          isOpen={modal === 'delete' && Boolean(selected)}
          onClose={closeModal}
          title="Supprimer l'utilisateur"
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
                disabled={processing}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {processing ? 'Suppression…' : 'Supprimer définitivement'}
              </button>
            </>
          }
        >
          {selected && (
            <div className="space-y-3 text-[14px] text-[#D4D4D8] leading-relaxed">
              <p>
                Voulez-vous supprimer le compte de{' '}
                <strong className="font-semibold text-[#F4F4F5]">
                  {selected.firstname} {selected.lastname}
                </strong>{' '}
                ({selected.email}) ?
              </p>
              <p className="text-[13px] text-[#A1A1AA]">
                Cette action est irréversible et révoque immédiatement l'accès à l'administration.
              </p>
            </div>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
