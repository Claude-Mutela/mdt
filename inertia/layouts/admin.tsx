import { useEffect, useRef, useState } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { toast, Toaster } from 'sonner'
import SettingsModal from '../components/SettingsModal'
import {
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  Church,
  Coins,
  ExternalLink,
  Grid3X3,
  HeartHandshake,
  Images,
  Layers,
  LayoutDashboard,
  LogOut,
  MailCheck,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Ticket,
  UserCog,
  UserPlus,
  Users,
  X,
} from 'lucide-react'

const navGroups = [
  {
    id: 'pilotage',
    label: 'Pilotage',
    items: [
      { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
      { label: 'Utilisateurs', href: '/admin/users', icon: UserCog },
    ],
  },
  {
    id: 'communaute',
    label: 'Communauté',
    items: [
      { label: 'Membres', href: '/admin/membres', icon: Users },
      { label: 'Nouveaux venus', href: '/admin/nouveaux-venus', icon: UserPlus },
      { label: 'Rendez-vous', href: '/admin/rendez-vous', icon: CalendarCheck },
      { label: 'Ministères', href: '/admin/ministeres', icon: Church },
      { label: 'Cellules', href: '/admin/cellules', icon: Grid3X3 },
    ],
  },
  {
    id: 'programmation',
    label: 'Contenus & agenda',
    items: [
      { label: 'Agenda', href: '/admin/agenda', icon: CalendarDays },
      { label: 'Événements', href: '/admin/evenements', icon: Ticket },
      { label: 'Médias', href: '/admin/medias', icon: PlayCircle },
      { label: 'Galerie', href: '/admin/galerie', icon: Images },
      { label: 'Assets', href: '/admin/assets', icon: Layers },
      { label: 'Newsletter', href: '/admin/newsletter', icon: MailCheck },
    ],
  },
  {
    id: 'finances',
    label: 'Trésorerie',
    items: [
      { label: 'Dons', href: '/admin/donations', icon: HeartHandshake },
      { label: 'Finances', href: '/admin/finances', icon: Coins },
    ],
  },
] as const

interface User {
  id: number
  fullName: string
  firstname?: string
  lastname?: string
  email: string
  role:
    | 'superadmin'
    | 'admin'
    | 'pasteur'
    | 'user'
    | 'tresorier'
    | 'financier'
    | 'mdtcom'
    | 'administration'
    | 'porte_integration'
  initials: string
}

interface AdminLayoutProps {
  children: React.ReactNode
  title?: string
}

const ROLE_LABELS: Record<User['role'], string> = {
  superadmin: 'Super Administrateur',
  admin: 'Administrateur',
  pasteur: 'Pasteur',
  tresorier: 'Trésorier',
  financier: 'Financier',
  mdtcom: 'Communication MDT',
  administration: 'Administration',
  porte_integration: "Porte d'Intégration",
  user: 'Utilisateur',
}

export default function AdminLayout({ children, title = 'Dashboard' }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const mobileMenuBtnRef = useRef<HTMLButtonElement>(null)
  const mobileCloseBtnRef = useRef<HTMLButtonElement>(null)
  const profileBtnRef = useRef<HTMLButtonElement>(null)

  const { url, props } = usePage()
  const pathname = url.split('?')[0]
  const flash = (props.flash as { success?: string; error?: string } | undefined) ?? {}
  const user = props.user as User

  useEffect(() => {
    if (flash.success) {
      toast.success(flash.success)
    }
    if (flash.error) {
      toast.error(flash.error)
    }
  }, [flash.success, flash.error])

  // Fermer le tiroir mobile et le menu profil lors d'une navigation
  useEffect(() => {
    setMobileNavOpen(false)
    setDropdownOpen(false)
  }, [url])

  // Placer le focus sur le bouton de fermeture à l'ouverture du tiroir mobile
  useEffect(() => {
    if (mobileNavOpen) {
      mobileCloseBtnRef.current?.focus()
    }
  }, [mobileNavOpen])

  const closeMobileDrawer = () => {
    setMobileNavOpen(false)
    mobileMenuBtnRef.current?.focus()
  }

  const closeDropdown = (restoreFocus = false) => {
    setDropdownOpen(false)
    if (restoreFocus) {
      profileBtnRef.current?.focus()
    }
  }

  // Fermer le tiroir mobile ou le popover profil avec Échap et restaurer le focus
  useEffect(() => {
    if (!mobileNavOpen && !dropdownOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileNavOpen) {
          setMobileNavOpen(false)
          mobileMenuBtnRef.current?.focus()
        }
        if (dropdownOpen) {
          setDropdownOpen(false)
          profileBtnRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileNavOpen, dropdownOpen])

  // Vérification d'accès par rôle (strictement identique aux droits serveur)
  const canAccess = (href: string) => {
    if (!user) return false

    if (user.role === 'superadmin' || user.role === 'pasteur') {
      return true
    }

    if (user.role === 'admin') {
      return href !== '/admin/users'
    }

    if (user.role === 'tresorier' || user.role === 'financier') {
      const allowed = ['/admin/donations', '/admin/finances']
      return allowed.includes(href)
    }

    if (user.role === 'mdtcom') {
      const allowed = [
        '/admin/assets',
        '/admin/galerie',
        '/admin/medias',
        '/admin/agenda',
        '/admin/cellules',
        '/admin/ministeres',
        '/admin/evenements',
        '/admin/newsletter',
      ]
      return allowed.includes(href)
    }

    if (user.role === 'administration') {
      const allowed = ['/admin/nouveaux-venus', '/admin/membres', '/admin/rendez-vous']
      return allowed.includes(href)
    }

    if (user.role === 'porte_integration') {
      const allowed = ['/admin/nouveaux-venus']
      return allowed.includes(href)
    }

    if (user.role === 'user') {
      const allowed = [
        '/admin/membres',
        '/admin/nouveaux-venus',
        '/admin/ministeres',
        '/admin/cellules',
        '/admin/donations',
      ]
      return allowed.includes(href)
    }

    return false
  }

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccess(item.href)),
    }))
    .filter((group) => group.items.length > 0)

  const displayName =
    user?.firstname && user?.lastname
      ? `${user.firstname} ${user.lastname}`
      : user?.fullName || 'Utilisateur'

  const roleLabel = user?.role ? (ROLE_LABELS[user.role] ?? user.role) : 'Inconnu'

  const renderNavList = (expanded: boolean, isMobile: boolean) => (
    <nav
      aria-label="Navigation administration"
      className={`flex-1 overflow-y-auto no-scrollbar overscroll-contain px-2.5 ${
        isMobile ? 'py-3 space-y-3' : 'py-2 space-y-2'
      }`}
    >
      {visibleGroups.map((group, groupIdx) => (
        <div key={group.id} className={groupIdx > 0 ? 'pt-2 border-t border-[#222732]' : undefined}>
          {expanded && (
            <p className="px-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8B93A7]">
              {group.label}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map(({ label, href, icon: Icon }) => {
              const active = pathname === href || (href !== '/admin' && pathname.startsWith(href))
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    aria-label={!expanded ? label : undefined}
                    title={!expanded ? label : undefined}
                    className={`flex items-center gap-2.5 rounded-lg text-[13px] font-medium transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
                      isMobile ? 'min-h-[44px] px-3 py-2' : 'min-h-[30px] px-2.5 py-1'
                    } ${expanded ? '' : 'justify-center px-0'} ${
                      active
                        ? 'bg-[#C35100]/18 text-[#FDBA74] border border-[#C35100]/35'
                        : 'text-[#B5BCCB] border border-transparent hover:bg-[#1E232E] hover:text-[#F4F4F5]'
                    }`}
                  >
                    <Icon
                      size={15}
                      aria-hidden="true"
                      className={`shrink-0 ${active ? 'text-[#FDBA74]' : 'text-[#8B93A7]'}`}
                    />
                    {expanded && <span className="truncate">{label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )

  return (
    <div className="flex h-dvh bg-[#0F1115] text-[#F4F4F5] overflow-hidden font-sans [color-scheme:dark]">
      {/* Skip to main content link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:inline-flex focus:items-center focus:min-h-[44px] focus:px-4 focus:rounded-lg focus:bg-[#C35100] focus:text-white focus:text-[13px] focus:font-semibold focus:outline-none focus:ring-2 focus:ring-white"
      >
        Aller au contenu principal
      </a>

      <Toaster
        richColors
        position="top-right"
        toastOptions={{
          style: {
            background: '#161920',
            color: '#F4F4F5',
            border: '1px solid #262B36',
          },
        }}
      />

      {/* ── Mobile Drawer Overlay ─────────────────────────────── */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label="Menu administration"
        >
          <div
            className="fixed inset-0 bg-black/70"
            onClick={closeMobileDrawer}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-[#161920] border-r border-[#262B36] overscroll-contain">
            <div className="flex h-14 items-center justify-between px-4 border-b border-[#262B36] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/log-phila-mdt.webp"
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <span className="block text-[14px] font-bold text-[#F4F4F5] leading-tight truncate">
                    Phila MDT
                  </span>
                  <span className="block text-[11px] text-[#A1A1AA] leading-tight">
                    Administration
                  </span>
                </div>
              </div>
              <button
                ref={mobileCloseBtnRef}
                type="button"
                onClick={closeMobileDrawer}
                aria-label="Fermer le menu de navigation"
                className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 rounded-lg text-[#B5BCCB] hover:bg-[#1E232E] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {renderNavList(true, true)}

            <div className="border-t border-[#262B36] p-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] space-y-1 shrink-0">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between w-full min-h-[44px] px-3 rounded-lg text-[13px] font-medium text-[#D4D4D8] hover:bg-[#1E232E] hover:text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <span>
                  Voir le site <span className="sr-only">(ouvre un nouvel onglet)</span>
                </span>
                <ExternalLink size={14} aria-hidden="true" className="text-[#8B93A7]" />
              </a>
              <Link
                href="/logout"
                method="post"
                as="button"
                className="flex items-center gap-2.5 w-full min-h-[44px] px-3 rounded-lg text-[13px] font-medium text-[#FCA5A5] hover:bg-[#7F1D1D]/25 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <LogOut size={16} aria-hidden="true" className="shrink-0" />
                <span>Déconnexion</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* ── Desktop Sidebar ───────────────────────────────────── */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#161920] border-r border-[#262B36] transition-[width] duration-200 motion-reduce:transition-none ${
          sidebarOpen ? 'w-60' : 'w-[68px]'
        }`}
      >
        {/* Logo */}
        <div
          className={`flex h-14 items-center gap-2.5 border-b border-[#262B36] shrink-0 ${
            sidebarOpen ? 'px-4' : 'justify-center px-2'
          }`}
        >
          <img
            src="/log-phila-mdt.webp"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 object-contain"
          />
          {sidebarOpen && (
            <div className="min-w-0">
              <span className="block text-[14px] font-bold text-[#F4F4F5] leading-tight truncate">
                Phila MDT
              </span>
              <span className="block text-[11px] text-[#A1A1AA] leading-tight">Administration</span>
            </div>
          )}
        </div>

        {/* Nav */}
        {renderNavList(sidebarOpen, false)}

        {/* Footer sidebar */}
        <div className="border-t border-[#262B36] p-2 shrink-0">
          <Link
            href="/logout"
            method="post"
            as="button"
            aria-label={!sidebarOpen ? 'Déconnexion' : undefined}
            title={!sidebarOpen ? 'Déconnexion' : undefined}
            className={`flex items-center gap-2.5 w-full min-h-[36px] rounded-lg text-[13px] font-medium text-[#B5BCCB] hover:bg-[#7F1D1D]/25 hover:text-[#FCA5A5] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] ${
              sidebarOpen ? 'px-2.5' : 'justify-center px-0'
            }`}
          >
            <LogOut size={15} aria-hidden="true" className="shrink-0" />
            {sidebarOpen && <span>Déconnexion</span>}
          </Link>
        </div>
      </aside>

      {/* ── Main Column ───────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 bg-[#161920] border-b border-[#262B36] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile drawer button */}
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={mobileNavOpen}
              className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 rounded-lg text-[#B5BCCB] hover:bg-[#1E232E] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <Menu size={20} aria-hidden="true" />
            </button>

            {/* Desktop collapse button (clear panel icon, never an ambiguous X) */}
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Réduire le menu latéral' : 'Déplier le menu latéral'}
              aria-expanded={sidebarOpen}
              className="hidden lg:inline-flex items-center justify-center min-w-[40px] min-h-[40px] -ml-1.5 rounded-lg text-[#B5BCCB] hover:bg-[#1E232E] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              {sidebarOpen ? (
                <PanelLeftClose size={18} aria-hidden="true" />
              ) : (
                <PanelLeftOpen size={18} aria-hidden="true" />
              )}
            </button>

            <h1 className="text-[15px] sm:text-[16px] font-semibold text-[#F4F4F5] tracking-[-0.01em] truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#2E3442] bg-[#0F1115] text-[12px] font-medium text-[#D4D4D8] hover:border-[#C35100]/60 hover:text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
            >
              <span>
                Voir le site <span className="sr-only">(ouvre un nouvel onglet)</span>
              </span>
              <ExternalLink size={13} aria-hidden="true" />
            </a>

            <div className="relative">
              <button
                ref={profileBtnRef}
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-controls="admin-account-popover"
                aria-label={`Menu du compte : ${displayName}`}
                className="flex items-center gap-2.5 min-h-[44px] pl-2.5 pr-2 rounded-lg hover:bg-[#1E232E] cursor-pointer transition-colors text-left touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
              >
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg bg-[#C35100] flex items-center justify-center text-[12px] font-bold text-white shrink-0"
                >
                  {user?.initials || '??'}
                </div>
                <div className="hidden sm:block min-w-0">
                  <p className="text-[13px] font-semibold text-[#F4F4F5] leading-tight truncate max-w-[160px]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA] leading-tight truncate max-w-[160px]">
                    {roleLabel}
                  </p>
                </div>
                <ChevronDown
                  size={14}
                  aria-hidden="true"
                  className="hidden sm:block text-[#8B93A7] shrink-0"
                />
              </button>

              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => closeDropdown(false)}
                    aria-hidden="true"
                  />
                  <div
                    id="admin-account-popover"
                    className="absolute right-0 mt-1.5 w-52 bg-[#161920] border border-[#2E3442] rounded-xl shadow-lg py-1.5 z-20"
                  >
                    <div className="px-3.5 py-2 border-b border-[#222732] sm:hidden">
                      <p className="text-[13px] font-semibold text-[#F4F4F5] truncate">
                        {displayName}
                      </p>
                      <p className="text-[12px] text-[#A1A1AA] truncate">{roleLabel}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        closeDropdown(false)
                        setSettingsOpen(true)
                      }}
                      className="flex items-center gap-2.5 w-full min-h-[44px] px-3.5 text-[13px] font-medium text-[#E4E4E7] hover:bg-[#1E232E] hover:text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                    >
                      <UserCog size={15} aria-hidden="true" className="text-[#A1A1AA]" />
                      <span>Mon profil</span>
                    </button>
                    <Link
                      href="/logout"
                      method="post"
                      as="button"
                      className="flex items-center gap-2.5 w-full min-h-[44px] px-3.5 text-[13px] font-medium text-[#FCA5A5] hover:bg-[#7F1D1D]/25 cursor-pointer transition-colors border-t border-[#222732] mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E06514]"
                    >
                      <LogOut size={15} aria-hidden="true" />
                      <span>Déconnexion</span>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" className="flex-1 overflow-y-auto bg-[#0F1115] p-4 sm:p-6">
          {children}
        </main>
      </div>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} user={user} />
    </div>
  )
}
