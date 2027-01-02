import { Head, router } from '@inertiajs/react'
import { useEffect, useId, useState } from 'react'
import AdminLayout from '../../layouts/admin'
import AdminModal from '../../components/AdminModal'
import Pagination from '../../components/Pagination'
import { formatFrenchDate } from '~/utils/media'
import { Clock, Download, Mail, Search, Trash2, UserCheck, Users, X } from 'lucide-react'

type StatutAbonne = 'actif' | 'en_attente'

interface Abonne {
  id: number
  email: string
  status: StatutAbonne
  createdAt: string
  confirmedAt: string | null
}

interface PaginationMeta {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
  firstPage: number
}

interface Stats {
  total: number
  actifs: number
  attente: number
}

interface Filters {
  search: string
  statut: 'Tous' | StatutAbonne
}

function escapeCsvCell(value: string): string {
  const safe = /^[\s]*[=+\-@|\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

function getLocalIsoToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function AdminNewsletter({
  subscribers,
  stats,
  filters,
}: {
  subscribers: { data: Abonne[]; meta: PaginationMeta }
  stats: Stats
  filters: Filters
}) {
  const uid = useId()
  const propSearch = filters?.search ?? ''
  const propStatut: StatutAbonne | 'Tous' = filters?.statut ?? 'Tous'
  const [search, setSearch] = useState(propSearch)
  const [filtreStatut, setFiltreStatut] = useState<StatutAbonne | 'Tous'>(propStatut)
  const [deleteTarget, setDeleteTarget] = useState<Abonne | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const data = subscribers?.data ?? []
  const meta: PaginationMeta = subscribers?.meta ?? {
    total: 0,
    perPage: 15,
    currentPage: 1,
    lastPage: 1,
    firstPage: 1,
  }

  useEffect(() => {
    setSearch(propSearch)
    setFiltreStatut(propStatut)
  }, [propSearch, propStatut])

  useEffect(() => {
    if (search === propSearch && filtreStatut === propStatut) return

    const timer = setTimeout(() => {
      router.get(
        '/admin/newsletter',
        { search, statut: filtreStatut, page: 1 },
        { preserveState: true, preserveScroll: true, replace: true }
      )
    }, 300)

    return () => clearTimeout(timer)
  }, [search, filtreStatut, propSearch, propStatut])

  function resetFilters() {
    setSearch('')
    setFiltreStatut('Tous')
  }

  function confirmDelete() {
    if (!deleteTarget || deletingId !== null) return
    setDeletingId(deleteTarget.id)
    router.delete(`/admin/newsletter/${deleteTarget.id}`, {
      onSuccess: () => setDeleteTarget(null),
      onFinish: () => setDeletingId(null),
    })
  }

  function handleExport() {
    const header = ['Adresse e-mail', 'Statut', "Date d'inscription", 'Confirmation']
      .map(escapeCsvCell)
      .join(',')

    const rows = data.map((a) =>
      [
        a.email,
        a.status === 'actif' ? 'Confirmé' : 'En attente',
        formatFrenchDate(a.createdAt, 'long') || '—',
        a.confirmedAt ? formatFrenchDate(a.confirmedAt, 'long') || '—' : 'Non confirmé',
      ]
        .map(escapeCsvCell)
        .join(',')
    )

    const csv = `\uFEFF${[header, ...rows].join('\r\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `newsletter_${getLocalIsoToday()}.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const totalCount = stats?.total ?? 0
  const activeCount = stats?.actifs ?? 0
  const pendingCount = stats?.attente ?? 0
  const activePct = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0
  const pendingPct = totalCount > 0 ? Math.round((pendingCount / totalCount) * 100) : 0
  const hasActiveFilters = Boolean(search || filtreStatut !== 'Tous')

  return (
    <>
      <Head title="Newsletter — Admin Phila MDT" />
      <AdminLayout title="Gestion de la newsletter">
        <div className="space-y-6 [color-scheme:dark]">
          {/* ── Synthèse KPI sobre (dashboard-design) ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#262B36] bg-[#161920] p-5">
              <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium">
                <span>Total abonnés</span>
                <Users size={16} aria-hidden="true" className="text-[#8B93A7]" />
              </div>
              <p className="mt-2.5 text-[28px] font-semibold text-[#F4F4F5] tabular-nums leading-none">
                {totalCount.toLocaleString('fr-FR')}
              </p>
              <p className="mt-2 text-[12px] text-[#A1A1AA]">Inscriptions enregistrées</p>
            </div>

            <div className="rounded-xl border border-[#262B36] bg-[#161920] p-5">
              <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium">
                <span>Confirmés</span>
                <UserCheck size={16} aria-hidden="true" className="text-[#86EFAC]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <p className="text-[28px] font-semibold text-[#F4F4F5] tabular-nums leading-none">
                  {activeCount.toLocaleString('fr-FR')}
                </p>
                {totalCount > 0 && (
                  <span className="text-[13px] font-medium text-[#86EFAC] tabular-nums">
                    {activePct}&nbsp;%
                  </span>
                )}
              </div>
              <p className="mt-2 text-[12px] text-[#A1A1AA]">Adresses validées par e-mail</p>
            </div>

            <div className="rounded-xl border border-[#262B36] bg-[#161920] p-5">
              <div className="flex items-center justify-between text-[#A1A1AA] text-[13px] font-medium">
                <span>En attente</span>
                <Clock size={16} aria-hidden="true" className="text-[#FCD34D]" />
              </div>
              <div className="mt-2.5 flex items-baseline gap-2.5">
                <p className="text-[28px] font-semibold text-[#F4F4F5] tabular-nums leading-none">
                  {pendingCount.toLocaleString('fr-FR')}
                </p>
                {totalCount > 0 && (
                  <span className="text-[13px] font-medium text-[#FCD34D] tabular-nums">
                    {pendingPct}&nbsp;%
                  </span>
                )}
              </div>
              <p className="mt-2 text-[12px] text-[#A1A1AA]">Confirmation non finalisée</p>
            </div>
          </div>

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
                  name="newsletter-search"
                  autoComplete="off"
                  spellCheck={false}
                  aria-label="Rechercher un abonné par adresse e-mail"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher par adresse e-mail…"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
                />
              </div>

              <select
                id={`${uid}-status`}
                name="statut"
                aria-label="Filtrer par statut d'abonnement"
                value={filtreStatut}
                onChange={(e) => setFiltreStatut(e.target.value as StatutAbonne | 'Tous')}
                className="min-h-[44px] rounded-lg border border-[#2E3442] bg-[#0F1115] px-3.5 py-2 text-[14px] text-[#F4F4F5] cursor-pointer transition-colors focus:border-[#E06514] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]/40"
              >
                <option value="Tous" className="bg-[#0F1115] text-[#F4F4F5]">
                  Tous les statuts
                </option>
                <option value="actif" className="bg-[#0F1115] text-[#F4F4F5]">
                  Confirmés
                </option>
                <option value="en_attente" className="bg-[#0F1115] text-[#F4F4F5]">
                  En attente
                </option>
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
              onClick={handleExport}
              disabled={data.length === 0}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[13px] font-medium text-[#D4D4D8] hover:text-white hover:border-[#4B5563] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <Download size={15} aria-hidden="true" />
              <span>Exporter la page (CSV)</span>
            </button>
          </div>

          {/* ── Tableau ── */}
          <div className="rounded-xl border border-[#262B36] bg-[#161920] overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#222732]">
              <h2 className="text-[15px] font-semibold text-[#F4F4F5] flex items-center gap-2">
                <Mail size={17} aria-hidden="true" className="text-[#FDBA74] shrink-0" />
                <span>Liste des abonnés</span>
                <span className="text-[13px] font-normal text-[#A1A1AA] tabular-nums">
                  ({meta.total})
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
                      Adresse e-mail
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Statut
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Date d'inscription
                    </th>
                    <th
                      scope="col"
                      className="px-4 sm:px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#A1A1AA] whitespace-nowrap"
                    >
                      Confirmation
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
                  {data.map((a) => (
                    <tr key={a.id} className="hover:bg-[#1E232E]/60 transition-colors">
                      <td className="px-4 sm:px-6 py-3.5 text-[14px] font-medium text-[#F4F4F5] whitespace-nowrap">
                        {a.email}
                      </td>

                      <td className="px-4 sm:px-6 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[12px] font-medium ${
                            a.status === 'actif'
                              ? 'border-[#16A34A]/35 bg-[#16A34A]/12 text-[#86EFAC]'
                              : 'border-[#D97706]/35 bg-[#D97706]/12 text-[#FCD34D]'
                          }`}
                        >
                          {a.status === 'actif' ? 'Confirmé' : 'En attente'}
                        </span>
                      </td>

                      <td className="px-4 sm:px-6 py-3.5 text-[13px] text-[#D4D4D8] tabular-nums whitespace-nowrap">
                        {formatFrenchDate(a.createdAt, 'long') || '—'}
                      </td>

                      <td className="px-4 sm:px-6 py-3.5 text-[13px] tabular-nums whitespace-nowrap">
                        {a.confirmedAt ? (
                          <span className="text-[#86EFAC]">
                            {formatFrenchDate(a.confirmedAt, 'long') || '—'}
                          </span>
                        ) : (
                          <span className="text-[#A1A1AA] italic">Non confirmé</span>
                        )}
                      </td>

                      <td className="px-4 sm:px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(a)}
                          disabled={deletingId === a.id}
                          aria-label={`Supprimer l'abonné ${a.email}`}
                          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] lg:min-w-[36px] lg:min-h-[36px] rounded-lg text-[#B5BCCB] hover:text-[#FCA5A5] hover:bg-[#DC2626]/12 disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}

                  {data.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center space-y-2">
                        <p className="text-[14px] text-[#D4D4D8] font-medium">
                          Aucun abonné trouvé.
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-md text-[13px] text-[#FDBA74] hover:text-white font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
                          >
                            <X size={13} aria-hidden="true" />
                            <span>Réinitialiser les filtres</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              meta={meta}
              onPageChange={(p) =>
                router.get(
                  '/admin/newsletter',
                  { search, statut: filtreStatut, page: p },
                  { preserveState: true, preserveScroll: true }
                )
              }
            />
          </div>
        </div>

        {/* ── Modale : Suppression abonné ── */}
        <AdminModal
          isOpen={Boolean(deleteTarget)}
          onClose={() => deletingId === null && setDeleteTarget(null)}
          title="Supprimer cet abonné"
          size="sm"
          footer={
            <>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deletingId !== null}
                className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white disabled:opacity-50 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deletingId !== null}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#DC2626] text-white text-[13px] font-semibold hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F87171]"
              >
                {deletingId !== null ? 'Suppression…' : 'Supprimer'}
              </button>
            </>
          }
        >
          {deleteTarget && (
            <p className="text-[14px] text-[#D4D4D8] leading-relaxed">
              Voulez-vous vraiment retirer{' '}
              <strong className="font-semibold text-[#F4F4F5]">{deleteTarget.email}</strong> de la
              liste newsletter ? Cette action est irréversible.
            </p>
          )}
        </AdminModal>
      </AdminLayout>
    </>
  )
}
