import { FC, useEffect, useRef, useState, useCallback } from 'react'
import { Head, Link, router } from '@inertiajs/react'
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Mail,
  Play,
  Pause,
  Images,
  BookOpen,
  Users,
  ExternalLink,
  X,
} from 'lucide-react'
import {
  isYoutubeUrl,
  getYoutubeVideoId,
  getYoutubeEmbedUrl,
  getYoutubeThumbnailUrl,
  isImageUrl,
} from '~/utils/youtube'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import {
  formatFrenchDate,
  formatSpeaker,
  formatTitle,
  handleThumbnailError,
  sanitizeMediaUrl,
} from '~/utils/media'

/* ── Types globaux reCAPTCHA ─────────────────────────────────────── */
declare global {
  interface Window {
    grecaptcha: {
      render: (container: string | HTMLElement, params: object) => number
      reset: (widgetId?: number) => void
      getResponse: (widgetId?: number) => string
      execute: (widgetId?: number) => void
    }
    onRecaptchaLoad: () => void
  }
}

interface HeroAsset {
  id: number
  name: string
  filePath: string
  type: 'image' | 'video'
  status: 'active' | 'inactive'
}

interface LastPreach {
  id: number
  title: string
  format: 'audio' | 'video' | 'texte' | 'podcast'
  orateur: string | null
  duree: number | null
  url: string | null
  file?: string | null
  date: string | null
}

interface AgendaItem {
  id: number
  day: string
  title: string
  hourStart: string | null
  hourEnd: string | null
  place: string | null
  category: { id: number; name: string } | null
}

interface Ministry {
  id: number
  name: string
  slug?: string | null
  description: string | null
  urlImg: string | null
  badgeColor: string | null
  tag: string | null
}

interface UpcomingEvent {
  id: number
  title: string
  slug: string | null
  status: 'ongoing' | 'upcoming'
  dateLabel: string
  timeLabel: string
  dateIso: string | null
  location: string
  description: string
  tag: string
  image: string
}

interface LatestAlbum {
  id: number
  title: string
  slug: string
  coverImg: string | null
  imgNber: number
  createdAt: string | null
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const WEEKLY_CULTES = [
  {
    day: 'Dimanche',
    tag: 'Culte principal',
    title: 'Culte dominical',
    subtitle: 'Adoration, louange et prédication',
    time: '08h00 – 10h00',
    location: DEFAULT_PLACE,
    featured: true,
  },
  {
    day: 'Mardi',
    tag: 'Enseignement',
    title: 'Mardi Malakisi',
    subtitle: 'Étude et enseignements bibliques',
    time: '17h30 – 19h30',
    location: "Temple de l'Église & direct YouTube",
    featured: false,
  },
  {
    day: 'Jeudi',
    tag: 'Intercession',
    title: 'Jeudi Etoko',
    subtitle: 'Temps de prière et d’intercession',
    time: '17h30 – 19h30',
    location: "Temple de l'Église & direct YouTube",
    featured: false,
  },
] as const

const CLUB_365_STATS = [
  { value: '66', label: 'Livres' },
  { value: '1 189', label: 'Chapitres' },
  { value: '365', label: 'Jours' },
] as const

function formatDurationSeconds(seconds: number | null): string {
  if (!seconds || seconds <= 0) return ''
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}h${String(m).padStart(2, '0')}`
  if (m > 0) return `${m} min`
  return `${s} s`
}

function formatAgendaHour(raw: string | null | undefined): string {
  if (!raw) return ''
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (!match) return raw.trim()
  return `${match[1].padStart(2, '0')}h${match[2]}`
}

function getCloudinaryTransformUrl(url: string, transformations: string): string {
  if (!url || !url.includes('cloudinary.com')) return url
  const uploadIndex = url.indexOf('/upload/')
  if (uploadIndex === -1) return url
  return `${url.substring(0, uploadIndex + 8)}${transformations}/${url.substring(uploadIndex + 8)}`
}

/* ── Façade YouTube légère (aucun appel iframe avant clic) ── */
const YoutubeFacade: FC<{
  url: string
  title: string
  customThumbnail?: string | null
}> = ({ url, title, customThumbnail }) => {
  const [playing, setPlaying] = useState(false)
  const defaultThumbnail = getYoutubeThumbnailUrl(url, 'maxres')
  const safeCustom =
    customThumbnail && isImageUrl(customThumbnail) ? sanitizeMediaUrl(customThumbnail) : null

  const [thumbnailSrc, setThumbnailSrc] = useState<string>(() => safeCustom || defaultThumbnail)
  const embedSrc = getYoutubeEmbedUrl(url, true)

  useEffect(() => {
    setThumbnailSrc(safeCustom || defaultThumbnail)
  }, [safeCustom, defaultThumbnail])

  const handleImageError = () => {
    if (safeCustom && thumbnailSrc === safeCustom) {
      setThumbnailSrc(defaultThumbnail)
    } else if (thumbnailSrc.includes('maxresdefault.jpg')) {
      setThumbnailSrc(getYoutubeThumbnailUrl(url, 'hq'))
    } else {
      setThumbnailSrc('/mdt-banner.jpg')
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#1C1917]">
      {playing && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/10 bg-[#1C1917]">
          <p className="text-[13px] font-semibold text-white truncate min-w-0">{title}</p>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Ouvrir sur YouTube (ouvre un nouvel onglet)"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white text-[13px] font-semibold transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="hidden sm:inline">Ouvrir sur YouTube</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setPlaying(false)}
              aria-label="Fermer le lecteur vidéo"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-white/20 bg-white/5 hover:bg-[#C35100] hover:border-[#C35100] text-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="relative aspect-video w-full bg-[#1C1917]">
        {playing ? (
          <iframe
            className="absolute inset-0 w-full h-full"
            src={embedSrc}
            title={title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Regarder sur YouTube : ${title}`}
            className="group absolute inset-0 w-full h-full text-left touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C35100]"
          >
            {thumbnailSrc ? (
              <img
                src={thumbnailSrc}
                alt={title}
                width={1280}
                height={720}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handleImageError}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:transform-none"
              />
            ) : (
              <div className="w-full h-full bg-[#1C1917]" />
            )}

            <span
              aria-hidden="true"
              className="absolute bottom-4 left-4 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#1C1917]/85 text-white text-[14px] font-semibold transition-colors group-hover:bg-[#C35100]"
            >
              <Play size={16} className="fill-current" />
              <span>Regarder le message</span>
            </span>
          </button>
        )}
      </div>

      {playing && (
        <div className="px-3.5 py-2.5 border-t border-white/10 bg-[#1C1917] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#D6CEC2]">
          <span>Un souci de lecture sur mobile ?</span>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#FDBA74] hover:text-white underline underline-offset-4 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-sm"
          >
            <span>Ouvrir dans l'app YouTube</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  )
}

interface HomeProps {
  activeHero?: HeroAsset | null
  lastPreach?: LastPreach | null
  weekAgendas?: AgendaItem[]
  allMinistries?: Ministry[]
  upcomingEvents?: UpcomingEvent[]
  latestAlbums?: LatestAlbum[]
  currentWeekLabel?: string
  todayIso?: string
  recaptchaSiteKey?: string
}

const Home: FC<HomeProps> = ({
  activeHero = null,
  lastPreach = null,
  weekAgendas = [],
  allMinistries = [],
  upcomingEvents = [],
  latestAlbums = [],
  currentWeekLabel = '',
  todayIso = '',
  recaptchaSiteKey = '',
}) => {
  /* ── Hero Video Playback & Reduced Motion ── */
  const heroVideoRef = useRef<HTMLVideoElement>(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [isHeroVideoPaused, setIsHeroVideoPaused] = useState(false)
  const [videoReady, setVideoReady] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    if (mq.matches) {
      heroVideoRef.current?.pause()
      setIsHeroVideoPaused(true)
    }
    const onChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches)
      if (e.matches) {
        heroVideoRef.current?.pause()
        setIsHeroVideoPaused(true)
      }
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const loadVideo = () => setVideoReady(true)
    const idleWin = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof idleWin.requestIdleCallback === 'function') {
      const id = idleWin.requestIdleCallback(loadVideo, { timeout: 1000 })
      return () => idleWin.cancelIdleCallback?.(id)
    }
    const timer = globalThis.setTimeout(loadVideo, 600)
    return () => globalThis.clearTimeout(timer)
  }, [])

  const toggleHeroVideo = () => {
    const el = heroVideoRef.current
    if (!el) return
    if (el.paused) {
      el.play().catch(() => setIsHeroVideoPaused(true))
    } else {
      el.pause()
    }
  }

  /* ── Newsletter reCAPTCHA ── */
  const newsletterSectionRef = useRef<HTMLElement>(null)
  const newsletterRecaptchaRef = useRef<HTMLDivElement>(null)
  const newsletterWidgetRef = useRef<number | null>(null)
  const [loadRecaptcha, setLoadRecaptcha] = useState(false)
  const [newsletterToken, setNewsletterToken] = useState('')
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterSent, setNewsletterSent] = useState(false)
  const [newsletterError, setNewsletterError] = useState<string | null>(null)
  const [newsletterLoading, setNewsletterLoading] = useState(false)

  const renderNewsletterWidget = useCallback(() => {
    if (
      !newsletterRecaptchaRef.current ||
      !recaptchaSiteKey ||
      newsletterWidgetRef.current !== null ||
      typeof window.grecaptcha?.render !== 'function'
    ) {
      return
    }
    try {
      newsletterWidgetRef.current = window.grecaptcha.render(newsletterRecaptchaRef.current, {
        'sitekey': recaptchaSiteKey,
        'theme': 'light',
        'callback': (token: string) => {
          setNewsletterToken(token)
          setNewsletterError(null)
        },
        'expired-callback': () => setNewsletterToken(''),
        'error-callback': () => {
          setNewsletterToken('')
          setNewsletterError('La vérification anti-robot a échoué. Rechargez la page et réessayez.')
        },
      })
    } catch {
      setNewsletterError('Impossible de charger la vérification anti-robot. Réessayez plus tard.')
    }
  }, [recaptchaSiteKey])

  useEffect(() => {
    if (loadRecaptcha) return
    const el = newsletterSectionRef.current
    if (!el || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setLoadRecaptcha(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadRecaptcha])

  useEffect(() => {
    if (!loadRecaptcha || newsletterSent || !recaptchaSiteKey) return
    if (typeof window.grecaptcha?.render === 'function') {
      renderNewsletterWidget()
      return
    }
    const grecaptchaWithReady = window.grecaptcha as
      | { ready?: (cb: () => void) => void }
      | undefined
    if (typeof grecaptchaWithReady?.ready === 'function') {
      grecaptchaWithReady.ready(renderNewsletterWidget)
      return
    }
    window.onRecaptchaLoad = renderNewsletterWidget
    const existing = document.querySelector('script[src*="recaptcha"]')
    if (!existing) {
      const script = document.createElement('script')
      script.src = 'https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoad&render=explicit'
      script.async = true
      script.defer = true
      script.onerror = () => {
        setNewsletterError(
          "Le module anti-robot n'a pas pu se charger. Désactivez votre bloqueur ou réessayez."
        )
      }
      document.head.appendChild(script)
    }
    return () => {
      delete (window as unknown as { onRecaptchaLoad?: () => void }).onRecaptchaLoad
    }
  }, [loadRecaptcha, newsletterSent, recaptchaSiteKey, renderNewsletterWidget])

  function handleNewsletterSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!newsletterEmail || newsletterLoading) return

    setNewsletterError(null)
    setNewsletterLoading(true)

    router.post(
      '/newsletter',
      { email: newsletterEmail, recaptchaToken: newsletterToken },
      {
        preserveState: true,
        preserveScroll: true,
        onSuccess: (page) => {
          const flash = (page.props as { flash?: { error?: string; success?: string } }).flash
          if (flash?.error) {
            setNewsletterError(flash.error)
            if (recaptchaSiteKey && newsletterWidgetRef.current !== null) {
              window.grecaptcha?.reset(newsletterWidgetRef.current)
              setNewsletterToken('')
            }
            return
          }
          setNewsletterSent(true)
        },
        onError: () => {
          setNewsletterError(
            "L'inscription n'a pas pu aboutir. Vérifiez votre adresse et réessayez."
          )
          if (recaptchaSiteKey && newsletterWidgetRef.current !== null) {
            window.grecaptcha?.reset(newsletterWidgetRef.current)
            setNewsletterToken('')
          }
        },
        onFinish: () => setNewsletterLoading(false),
      }
    )
  }

  const safeHeroPath = activeHero ? sanitizeMediaUrl(activeHero.filePath) : null
  const heroPoster =
    activeHero && activeHero.type === 'video' && safeHeroPath?.includes('cloudinary.com')
      ? getCloudinaryTransformUrl(
          safeHeroPath.replace(/\.[^/.]+$/, '.jpg'),
          'so_0,w_960,q_auto,f_auto'
        ) || '/mdt-banner.webp'
      : '/mdt-banner.webp'

  const featuredMinistries = allMinistries.slice(0, 6)
  const safePreachUrl = lastPreach ? sanitizeMediaUrl(lastPreach.url) : null
  const isYoutubePreach = Boolean(
    lastPreach &&
    lastPreach.format === 'video' &&
    safePreachUrl &&
    isYoutubeUrl(safePreachUrl) &&
    getYoutubeVideoId(safePreachUrl)
  )

  return (
    <>
      <Head title="Phila Maison de Témoignages">
        <meta
          name="description"
          content="Bienvenue à Phila Maison de Témoignages (MDT) à Kinshasa : cultes hebdomadaires, enseignements, ministères, événements et vie de la communauté."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* 1. Compact 2-Column Editorial Hero (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Kinshasa · Matonge
                  </span>
                </div>

                <h1
                  className="font-bold text-[#1C1917] leading-[1.08] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(2rem, 1.4rem + 2.4vw, 3.25rem)' }}
                >
                  Bienvenue à la Maison de Témoignages
                </h1>

                <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.6] max-w-[48ch]">
                  Une communauté locale ancrée dans la Parole, où Dieu transforme des vies en
                  témoignages vivants.
                </p>

                <div className="flex flex-nowrap items-center gap-2.5 sm:gap-3 pt-1">
                  <a
                    href="#cultes"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  >
                    <span>Culte</span>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </a>
                  <Link
                    href="/a-propos"
                    className="inline-flex items-center justify-center min-h-[44px] px-4 sm:px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    À propos de nous
                  </Link>
                </div>
              </div>

              {/* Right column: Active Hero Media 16:9 */}
              <div className="lg:col-span-6">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  {activeHero && activeHero.type === 'image' && safeHeroPath ? (
                    <img
                      src={getOptimizedCloudinaryUrl(safeHeroPath, {
                        width: 1280,
                        height: 720,
                        crop: 'fill',
                      })}
                      alt={activeHero.name || 'Phila Maison de Témoignages'}
                      width={1280}
                      height={720}
                      fetchPriority="high"
                      decoding="async"
                      onError={handleThumbnailError}
                      className="w-full h-full object-cover"
                    />
                  ) : prefersReducedMotion ? (
                    <img
                      src={heroPoster}
                      alt={activeHero?.name || 'Culte à Phila Maison de Témoignages'}
                      width={1280}
                      height={720}
                      fetchPriority="high"
                      decoding="async"
                      onError={handleThumbnailError}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <video
                        ref={heroVideoRef}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="none"
                        poster={heroPoster}
                        onPlay={() => setIsHeroVideoPaused(false)}
                        onPause={() => setIsHeroVideoPaused(true)}
                        aria-label={activeHero?.name || 'Aperçu de Phila Maison de Témoignages'}
                        className="w-full h-full object-cover"
                        key={activeHero?.id ?? 'default-hero-video'}
                      >
                        {videoReady &&
                          (activeHero && activeHero.type === 'video' && safeHeroPath ? (
                            <>
                              <source
                                src={getCloudinaryTransformUrl(
                                  safeHeroPath,
                                  'w_1280,q_auto,f_auto'
                                )}
                                media="(min-width: 1024px)"
                              />
                              <source
                                src={getCloudinaryTransformUrl(safeHeroPath, 'w_854,q_auto,f_auto')}
                                media="(min-width: 640px)"
                              />
                              <source
                                src={getCloudinaryTransformUrl(safeHeroPath, 'w_480,q_auto,f_auto')}
                              />
                            </>
                          ) : (
                            <source src="/mardi-malakisi-ministeres.mp4" type="video/mp4" />
                          ))}
                      </video>

                      <button
                        type="button"
                        onClick={toggleHeroVideo}
                        aria-label={
                          isHeroVideoPaused ? 'Lire la vidéo' : 'Mettre la vidéo en pause'
                        }
                        aria-pressed={isHeroVideoPaused}
                        className="absolute bottom-3 right-3 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg bg-[#1C1917]/80 text-white hover:bg-[#C35100] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        {isHeroVideoPaused ? (
                          <Play size={16} className="fill-current ml-0.5" aria-hidden="true" />
                        ) : (
                          <Pause size={16} aria-hidden="true" />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Programme des cultes & Agenda de la semaine (warm neutral #F8F6F2) */}
        <section id="cultes" className="scroll-mt-24 py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E3DDD3]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Nos rendez-vous
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Programme des cultes
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  {currentWeekLabel || 'Rejoignez-nous chaque semaine au temple ou en direct.'}
                </p>
              </div>

              <Link
                href="/agenda"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <CalendarDays size={16} aria-hidden="true" />
                <span>Voir l'agenda complet</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {WEEKLY_CULTES.map((culte) => (
                <article
                  key={culte.day}
                  className={`flex flex-col h-full rounded-xl border bg-white p-6 ${
                    culte.featured
                      ? 'border-[#C35100]/50 border-t-2 border-t-[#C35100]'
                      : 'border-[#E6E0D6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#9A3412]">{culte.day}</span>
                    <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                      {culte.tag}
                    </span>
                  </div>

                  <h3 className="mt-3 text-[1.25rem] font-bold text-[#1C1917] leading-snug">
                    {culte.title}
                  </h3>
                  <p className="mt-1.5 mb-6 text-[14px] text-[#57534E] leading-[1.55]">
                    {culte.subtitle}
                  </p>

                  <div className="mt-auto pt-4 border-t border-[#ECE7DF] space-y-2">
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1C1917] tabular-nums">
                      <Clock size={14} aria-hidden="true" className="text-[#C35100] shrink-0" />
                      <span>{culte.time}</span>
                    </div>
                    <div className="flex items-start gap-2 text-[13px] text-[#57534E] leading-snug">
                      <MapPin
                        size={14}
                        aria-hidden="true"
                        className="text-[#8C8278] shrink-0 mt-0.5"
                      />
                      <span>{culte.location}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Dynamic weekly agenda strip (only when items exist this week) */}
            {weekAgendas.length > 0 && (
              <div className="rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE7DF]">
                  <h3 className="text-[1rem] font-bold text-[#1C1917]">
                    Au programme cette semaine
                  </h3>
                  <span className="text-[13px] text-[#57534E] tabular-nums">
                    {weekAgendas.length} rendez-vous
                  </span>
                </div>

                <ul className="divide-y divide-[#ECE7DF]">
                  {weekAgendas.slice(0, 5).map((item) => {
                    const isToday = Boolean(todayIso && item.day === todayIso)
                    const fStart = formatAgendaHour(item.hourStart)
                    const fEnd = formatAgendaHour(item.hourEnd)
                    const timeStr = fStart && fEnd ? `${fStart} – ${fEnd}` : fStart

                    return (
                      <li
                        key={item.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                          <time
                            dateTime={item.day}
                            className={`text-[13px] font-semibold tabular-nums whitespace-nowrap ${
                              isToday ? 'text-[#C35100]' : 'text-[#57534E]'
                            }`}
                          >
                            {isToday ? "Aujourd'hui" : formatFrenchDate(item.day)}
                          </time>
                          <span className="text-[15px] font-semibold text-[#1C1917] truncate">
                            {formatTitle(item.title)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[13px] text-[#57534E] tabular-nums shrink-0">
                          {timeStr && <span className="font-medium text-[#1C1917]">{timeStr}</span>}
                          <span className="truncate max-w-[220px]">
                            {item.place?.trim() || "Temple de l'Église"}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                {weekAgendas.length > 5 && (
                  <div className="pt-2 border-t border-[#ECE7DF]">
                    <Link
                      href="/agenda"
                      className="inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
                    >
                      <span>
                        Et {weekAgendas.length - 5} autre{weekAgendas.length - 5 > 1 ? 's' : ''} sur
                        l'agenda
                      </span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 3. Dernière prédication (white block) */}
        <section className="py-14 sm:py-20 bg-white border-y border-[#E6E0D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#ECE7DF]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Médiathèque
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Dernière prédication
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  Revivez notre dernier culte dominical et accédez à tous nos enseignements.
                </p>
              </div>

              <Link
                href="/allContent"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <span>Tous les contenus</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {lastPreach ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-8">
                  {isYoutubePreach && safePreachUrl ? (
                    <YoutubeFacade
                      url={safePreachUrl}
                      title={formatTitle(lastPreach.title)}
                      customThumbnail={lastPreach.file}
                    />
                  ) : safePreachUrl && lastPreach.format === 'video' ? (
                    <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-black">
                      <video
                        controls
                        className="w-full h-full object-contain"
                        preload="metadata"
                        poster={
                          lastPreach.file && isImageUrl(lastPreach.file)
                            ? sanitizeMediaUrl(lastPreach.file) || undefined
                            : undefined
                        }
                      >
                        <source src={getCloudinaryTransformUrl(safePreachUrl, 'q_auto,f_auto')} />
                        Votre navigateur ne supporte pas la lecture vidéo.
                      </video>
                    </div>
                  ) : safePreachUrl &&
                    (lastPreach.format === 'audio' || lastPreach.format === 'podcast') ? (
                    <div className="rounded-xl border border-[#E6E0D6] bg-[#1C1917] p-8 sm:p-10 flex flex-col items-center gap-5 text-center">
                      <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#FDBA74]">
                        {lastPreach.format === 'podcast' ? 'Podcast' : 'Audio'}
                      </span>
                      <p className="text-[1.25rem] font-bold text-white">
                        {formatTitle(lastPreach.title)}
                      </p>
                      <audio controls className="w-full max-w-md" preload="metadata">
                        <source src={safePreachUrl} />
                        Votre navigateur ne supporte pas la lecture audio.
                      </audio>
                    </div>
                  ) : (
                    <div className="aspect-video w-full rounded-xl border border-dashed border-[#D6CEC2] bg-[#FAF8F5] flex flex-col items-center justify-center p-6 text-center">
                      <p className="text-[1rem] font-semibold text-[#1C1917]">
                        {formatTitle(lastPreach.title)}
                      </p>
                      <Link
                        href="/allContent"
                        className="mt-4 inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                      >
                        Consulter la médiathèque
                      </Link>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] p-6 space-y-5">
                  <div className="space-y-2">
                    <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                      Culte dominical
                    </span>
                    <h3 className="text-[1.25rem] font-bold text-[#1C1917] leading-snug">
                      {formatTitle(lastPreach.title)}
                    </h3>
                  </div>

                  <dl className="space-y-3 pt-4 border-t border-[#ECE7DF] text-[14px]">
                    <div>
                      <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                        Orateur
                      </dt>
                      <dd className="mt-0.5 font-semibold text-[#1C1917]">
                        {formatSpeaker(lastPreach.orateur)}
                      </dd>
                    </div>

                    {lastPreach.date && (
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Date
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#44403C] tabular-nums">
                          <time dateTime={lastPreach.date}>
                            {formatFrenchDate(lastPreach.date)}
                          </time>
                        </dd>
                      </div>
                    )}

                    {lastPreach.duree != null && lastPreach.duree > 0 && (
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Durée
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#44403C] tabular-nums">
                          {formatDurationSeconds(lastPreach.duree)}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="pt-2 flex flex-col gap-2.5">
                    <Link
                      href="/media"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <span>Ouvrir la médiathèque</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-[#FAF8F5] py-12 px-6 text-center space-y-3">
                <p className="text-[1rem] font-semibold text-[#1C1917]">
                  Aucune prédication publiée pour le moment
                </p>
                <Link
                  href="/media"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                >
                  Accéder à la médiathèque
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 4. Événements à venir (warm neutral #F8F6F2) */}
        <section className="py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E3DDD3]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Temps forts
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Événements à venir
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  Séminaires, conférences et rassemblements spéciaux de l'église.
                </p>
              </div>

              <Link
                href="/evenements"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <span>Tous les événements</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                {upcomingEvents.map((ev) => {
                  const safeImg = sanitizeMediaUrl(ev.image)
                  const formattedTitle = formatTitle(ev.title)
                  const cardContent = (
                    <>
                      <div className="aspect-video w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                        {safeImg ? (
                          <img
                            src={getOptimizedCloudinaryUrl(safeImg, {
                              width: 640,
                              height: 360,
                              crop: 'fill',
                            })}
                            alt={formattedTitle}
                            width={640}
                            height={360}
                            loading="lazy"
                            decoding="async"
                            onError={handleThumbnailError}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                            <CalendarDays size={30} strokeWidth={1.5} aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col flex-1 p-5 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                            {ev.tag}
                          </span>
                          <span className="text-[12px] font-semibold text-[#57534E]">
                            {ev.status === 'ongoing' ? 'En cours' : 'À venir'}
                          </span>
                        </div>
                        <h3 className="mt-3 mb-4 text-[1.0625rem] font-bold text-[#1C1917] leading-snug line-clamp-2 group-hover:text-[#9A3412] transition-colors">
                          {formattedTitle}
                        </h3>
                        <div className="mt-auto pt-4 border-t border-[#ECE7DF] space-y-1 text-[13px] text-[#57534E] tabular-nums">
                          {ev.dateLabel && (
                            <p className="font-semibold text-[#1C1917]">{ev.dateLabel}</p>
                          )}
                          {ev.timeLabel && <p>{ev.timeLabel}</p>}
                        </div>
                      </div>
                    </>
                  )

                  return (
                    <article key={ev.id} className="h-full">
                      {ev.slug ? (
                        <Link
                          href={`/evenements/${encodeURIComponent(ev.slug)}`}
                          className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                        >
                          {cardContent}
                        </Link>
                      ) : (
                        <div className="flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
                          {cardContent}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-12 px-6 text-center space-y-3">
                <p className="text-[1rem] font-semibold text-[#1C1917]">
                  Aucun événement spécial programmé pour le moment
                </p>
                <p className="text-[14px] text-[#57534E] max-w-md mx-auto">
                  Parcourez nos archives d'événements ou consultez l'agenda hebdomadaire.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Link
                    href="/evenements"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  >
                    Voir les événements
                  </Link>
                  <Link
                    href="/agenda"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  >
                    Agenda de la semaine
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 5. Nos ministères (white block — replaces auto-scroll slider) */}
        <section className="py-14 sm:py-20 bg-white border-y border-[#E6E0D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#ECE7DF]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Servir ensemble
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Nos ministères
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  Chaque membre peut s'engager dans une équipe selon ses dons.
                </p>
              </div>

              <Link
                href="/ministries"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <span>Tous les ministères</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {featuredMinistries.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {featuredMinistries.map((min) => {
                  const formattedName = formatTitle(min.name)
                  const safeImg = sanitizeMediaUrl(min.urlImg)
                  const href = min.slug
                    ? `/ministeres/${encodeURIComponent(min.slug)}`
                    : '/ministries'

                  return (
                    <article key={min.id} className="h-full">
                      <Link
                        href={href}
                        className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                          {safeImg ? (
                            <img
                              src={getOptimizedCloudinaryUrl(safeImg, {
                                width: 640,
                                height: 480,
                                crop: 'fill',
                              })}
                              alt={formattedName}
                              width={640}
                              height={480}
                              loading="lazy"
                              decoding="async"
                              onError={handleThumbnailError}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className="w-full h-full flex items-center justify-center bg-[#F2ECE3] text-[#9A3412] text-2xl font-bold"
                            >
                              {formattedName.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col flex-1 p-5 min-w-0">
                          {min.tag && (
                            <span className="self-start mb-2.5 inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                              {min.tag}
                            </span>
                          )}
                          <h3 className="text-[1.0625rem] font-bold text-[#1C1917] leading-snug line-clamp-2 group-hover:text-[#9A3412] transition-colors">
                            {formattedName}
                          </h3>
                          <p className="mt-2 mb-5 text-[14px] text-[#57534E] leading-[1.55] line-clamp-2">
                            {min.description?.trim() || 'Découvrez le rôle de cette équipe.'}
                          </p>
                          <span className="mt-auto pt-3 border-t border-[#ECE7DF] inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A3412] group-hover:text-[#1C1917] transition-colors">
                            <span>Découvrir</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-[#FAF8F5] py-12 px-6 text-center space-y-3">
                <p className="text-[1rem] font-semibold text-[#1C1917]">
                  Découvrez les équipes de service de l'église
                </p>
                <Link
                  href="/ministries"
                  className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                >
                  Voir la page Ministères
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* 6. Vie de l'église : Club 365 & Cellules de maison (warm neutral #F8F6F2) */}
        <section className="py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-1.5 pb-5 border-b border-[#E3DDD3]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                Grandir ensemble
              </p>
              <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                Vie de la communauté
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Club 365 */}
              <article className="flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                  <img
                    src="/club.webp"
                    alt="Club 365 — lecture intégrale de la Bible en un an"
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col flex-1 p-6 sm:p-8 space-y-5">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A3412]">
                      <BookOpen size={15} aria-hidden="true" />
                      <span>Lecture biblique annuelle</span>
                    </span>
                    <h3 className="text-[1.375rem] font-bold text-[#1C1917]">Club 365</h3>
                    <p className="text-[15px] text-[#44403C] leading-[1.6]">
                      Un parcours structuré pour lire les 66 livres de la Bible en une année, jour
                      après jour, seul ou en groupe.
                    </p>
                  </div>

                  <dl className="grid grid-cols-3 gap-3 pt-1">
                    {CLUB_365_STATS.map((s) => (
                      <div
                        key={s.label}
                        className="flex flex-col-reverse rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] px-3 py-2.5 text-center"
                      >
                        <dt className="text-[12px] font-medium text-[#57534E]">{s.label}</dt>
                        <dd className="text-[1.125rem] font-bold text-[#1C1917] tabular-nums">
                          {s.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-auto pt-2">
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <span>Rejoindre le Club 365</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>

              {/* Cellules de maison */}
              <article className="flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                  <img
                    src="/hospitalite-mdt.webp"
                    alt="Cellules de maison de Phila Maison de Témoignages"
                    width={800}
                    height={500}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-col flex-1 p-6 sm:p-8 space-y-5">
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A3412]">
                      <Users size={15} aria-hidden="true" />
                      <span>Communion fraternelle</span>
                    </span>
                    <h3 className="text-[1.375rem] font-bold text-[#1C1917]">
                      Nos cellules de maison
                    </h3>
                    <p className="text-[15px] text-[#44403C] leading-[1.6]">
                      Des rencontres en semaine dans les quartiers de Kinshasa pour partager la
                      Parole, prier ensemble et bâtir des relations fraternelles durables.
                    </p>
                  </div>

                  <div className="mt-auto pt-2">
                    <Link
                      href="/cellules"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <span>Trouver une cellule</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 7. Aperçu Galerie (white block — rendered only when albums exist) */}
        {latestAlbums.length > 0 && (
          <section className="py-14 sm:py-20 bg-white border-t border-[#E6E0D6]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#ECE7DF]">
                <div className="space-y-1.5">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    En images
                  </p>
                  <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                    Galerie photo
                  </h2>
                </div>

                <Link
                  href="/gallery"
                  className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
                >
                  <span>Toute la galerie</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {latestAlbums.map((album) => {
                  const safeCover = sanitizeMediaUrl(album.coverImg)
                  const formattedTitle = formatTitle(album.title)

                  return (
                    <article key={album.id} className="h-full">
                      <Link
                        href={`/gallery/${encodeURIComponent(album.slug)}`}
                        className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                          {safeCover ? (
                            <img
                              src={getOptimizedCloudinaryUrl(safeCover, {
                                width: 640,
                                height: 480,
                                crop: 'fill',
                              })}
                              alt={formattedTitle}
                              width={640}
                              height={480}
                              loading="lazy"
                              decoding="async"
                              onError={handleThumbnailError}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                              <Images size={28} strokeWidth={1.5} aria-hidden="true" />
                            </div>
                          )}
                        </div>
                        <div className="p-5 flex items-center justify-between gap-3">
                          <h3 className="text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate">
                            {formattedTitle}
                          </h3>
                          <span className="text-[13px] text-[#57534E] tabular-nums shrink-0">
                            {album.imgNber} photo{album.imgNber !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </Link>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* 8. Newsletter (warm neutral #F8F6F2, clean editorial card) */}
        <section
          ref={newsletterSectionRef}
          className="py-14 sm:py-20 border-t border-[#E6E0D6] bg-[#F8F6F2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-xl border border-[#E6E0D6] bg-white p-4 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-3">
                <span className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  <Mail size={15} aria-hidden="true" />
                  <span>Lettre d'information</span>
                </span>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Restez informé de la vie de l'église
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.6] max-w-[46ch]">
                  Recevez nos annonces, les dates des prochains séminaires et nos mots
                  d'encouragement par e-mail.
                </p>
              </div>

              <div className="lg:col-span-6 w-full max-w-md lg:ml-auto">
                {newsletterSent ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="rounded-xl border border-[#EED2BE] bg-[#FDF3EC] p-6 space-y-2"
                  >
                    <p className="text-[1rem] font-bold text-[#1C1917]">Inscription enregistrée</p>
                    <p className="text-[14px] text-[#44403C] leading-[1.55]">
                      Vérifiez votre boîte de réception pour confirmer votre abonnement à notre
                      newsletter.
                    </p>
                  </div>
                ) : (
                  <form className="space-y-4" onSubmit={handleNewsletterSubmit}>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="newsletter-email"
                        className="block text-[14px] font-semibold text-[#1C1917]"
                      >
                        Adresse e-mail
                      </label>
                      <input
                        id="newsletter-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        spellCheck={false}
                        value={newsletterEmail}
                        onChange={(e) => setNewsletterEmail(e.target.value)}
                        onFocus={() => setLoadRecaptcha(true)}
                        placeholder="prenom.nom@exemple.com…"
                        required
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#D6CEC2] bg-[#FAF8F5] text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:bg-white focus:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/30 transition-colors"
                      />
                    </div>

                    {recaptchaSiteKey && (
                      <div className="space-y-1.5">
                        <div className="overflow-x-auto">
                          <div
                            ref={newsletterRecaptchaRef}
                            id="newsletter-recaptcha-widget"
                            className="inline-block max-[360px]:scale-[0.94] origin-left"
                          />
                        </div>
                        {!newsletterToken && (
                          <p className="text-[13px] text-[#57534E]">
                            Cochez la case ci-dessus avant de valider votre inscription.
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={
                        (Boolean(recaptchaSiteKey) && !newsletterToken) || newsletterLoading
                      }
                      className="w-full min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      {newsletterLoading ? 'Inscription en cours…' : "S'inscrire à la newsletter"}
                    </button>

                    {newsletterError && (
                      <p role="alert" className="text-[13px] font-medium text-[#9A3412]">
                        {newsletterError}
                      </p>
                    )}

                    <p className="text-[13px] text-[#57534E]">
                      Désinscription possible à tout moment en un clic.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}

export default Home
