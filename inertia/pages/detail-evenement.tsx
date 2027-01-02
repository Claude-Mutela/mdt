import { useState, useEffect, useRef } from 'react'
import { Head, Link, usePage } from '@inertiajs/react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Link2,
  Check,
  Images,
  MessageCircle,
  Share2,
} from 'lucide-react'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import { formatTitle, handleThumbnailError, sanitizeMediaUrl } from '~/utils/media'

type EventStatus = 'ongoing' | 'upcoming' | 'past' | 'cancelled'

interface PublicEvent {
  id?: number
  title: string
  slug: string
  status: EventStatus
  date: string
  dateLabel?: string
  timeLabel?: string
  dateIso?: string | null
  endDateIso?: string | null
  location: string
  description: string
  content: string
  tag: string
  image: string
}

interface RelatedAlbum {
  id: number
  title: string
  slug: string
  coverImg: string | null
  imgNber: number
}

interface SiblingEvent {
  title: string
  slug: string | null
}

interface Props {
  event: PublicEvent
  relatedAlbum?: RelatedAlbum | null
  prevEvent?: SiblingEvent | null
  nextEvent?: SiblingEvent | null
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const STATUS_BADGE: Record<EventStatus, { label: string; className: string }> = {
  ongoing: {
    label: 'En cours',
    className: 'border-[#C35100] bg-[#C35100] text-white',
  },
  upcoming: {
    label: 'À venir',
    className: 'border-[#EED2BE] bg-[#FDF3EC] text-[#9A3412]',
  },
  past: {
    label: 'Passé',
    className: 'border-[#DFD8CE] bg-[#F4F1EC] text-[#57534E]',
  },
  cancelled: {
    label: 'Annulé',
    className: 'border-[#DFD8CE] bg-[#F4F1EC] text-[#57534E]',
  },
}

export default function DetailEvenement({
  event,
  relatedAlbum = null,
  prevEvent = null,
  nextEvent = null,
}: Props) {
  const { props } = usePage<{ appUrl?: string; canonicalUrl?: string }>()
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const formattedTitle = formatTitle(event.title)
  const trimmedDesc = event.description?.trim() || ''
  const safeImg = sanitizeMediaUrl(event.image)
  const statusMeta = STATUS_BADGE[event.status] ?? STATUS_BADGE.past
  const dateText = event.dateLabel || event.date || 'Date à confirmer'
  const timeText = event.timeLabel || 'Horaire à confirmer'
  const placeText = event.location?.trim() || DEFAULT_PLACE
  const isUpcomingOrOngoing = event.status === 'upcoming' || event.status === 'ongoing'

  const paragraphs = (event.content || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  // Canonical URL & absolute OG image
  const baseOrigin = (props.appUrl || 'https://philamdt.church').replace(/\/+$/, '')
  const publicPageUrl = `${baseOrigin}/evenements/${encodeURIComponent(event.slug)}`
  const absoluteImageUrl = safeImg
    ? safeImg.startsWith('http://') || safeImg.startsWith('https://')
      ? safeImg
      : `${baseOrigin}${safeImg.startsWith('/') ? '' : '/'}${safeImg}`
    : `${baseOrigin}/mdt-banner.jpg`

  const shareText = trimmedDesc
    ? `${formattedTitle} — ${trimmedDesc.slice(0, 120)}`
    : formattedTitle

  const shareLinks = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${publicPageUrl}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicPageUrl)}`,
    x: `https://x.com/intent/tweet?url=${encodeURIComponent(publicPageUrl)}&text=${encodeURIComponent(shareText)}`,
  }

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: formattedTitle,
          text: shareText,
          url: publicPageUrl,
        })
        return
      } catch {
        // User cancelled native share sheet
      }
    }
    await handleCopy()
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicPageUrl)
    } catch {
      const el = document.createElement('input')
      el.value = publicPageUrl
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setCopied(true)
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2500)
  }

  const safeAlbumCover = relatedAlbum ? sanitizeMediaUrl(relatedAlbum.coverImg) : null

  return (
    <>
      <Head title={`${formattedTitle} — Événements — Phila MDT`}>
        <meta
          name="description"
          content={
            trimmedDesc
              ? trimmedDesc.slice(0, 160)
              : `Détails de l'événement « ${formattedTitle} » organisé par Phila Maison de Témoignages.`
          }
        />
        <meta property="og:type" content="article" />
        <meta property="og:site_name" content="Phila Maison de Témoignages" />
        <meta property="og:url" content={publicPageUrl} />
        <meta property="og:title" content={formattedTitle} />
        <meta
          property="og:description"
          content={
            trimmedDesc
              ? trimmedDesc.slice(0, 200)
              : 'Événement organisé par Phila Maison de Témoignages.'
          }
        />
        <meta property="og:image" content={absoluteImageUrl} />
        {absoluteImageUrl.startsWith('https://') && (
          <meta property="og:image:secure_url" content={absoluteImageUrl} />
        )}

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={publicPageUrl} />
        <meta name="twitter:title" content={formattedTitle} />
        <meta
          name="twitter:description"
          content={
            trimmedDesc
              ? trimmedDesc.slice(0, 200)
              : 'Événement organisé par Phila Maison de Témoignages.'
          }
        />
        <meta name="twitter:image" content={absoluteImageUrl} />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Header (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <nav aria-label="Fil d'Ariane">
              <Link
                href="/evenements"
                className="inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 text-[14px] font-semibold text-[#57534E] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Tous les événements</span>
              </Link>
            </nav>

            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412]">
                  {event.tag || 'Événement'}
                </span>
                <span
                  className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12px] font-semibold ${statusMeta.className}`}
                >
                  {statusMeta.label}
                </span>
              </div>

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(1.875rem, 1.3rem + 2.2vw, 3rem)' }}
              >
                {formattedTitle}
              </h1>

              {trimmedDesc && (
                <p className="text-[1.0625rem] sm:text-[1.125rem] text-[#44403C] leading-[1.6] max-w-[60ch]">
                  {trimmedDesc}
                </p>
              )}
            </div>

            {safeImg && (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                <img
                  src={getOptimizedCloudinaryUrl(safeImg, { width: 1280, crop: 'limit' })}
                  alt={formattedTitle}
                  width={1280}
                  height={720}
                  fetchPriority="high"
                  onError={handleThumbnailError}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>
        </section>

        {/* Main Content + Practical Info Sidebar (warm neutral #F8F6F2) */}
        <section className="py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Reading Column */}
              <div className="lg:col-span-8 space-y-8">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-5">
                  <h2 className="text-[1.25rem] sm:text-[1.5rem] font-bold text-[#1C1917] leading-[1.25] pb-4 border-b border-[#ECE7DF]">
                    Programme &amp; présentation
                  </h2>

                  {paragraphs.length > 0 ? (
                    <div className="space-y-4 max-w-[65ch] text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.65]">
                      {paragraphs.map((paragraph, index) => (
                        <p key={index} className="whitespace-pre-line">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[1rem] text-[#57534E] leading-[1.6] max-w-[60ch]">
                      {trimmedDesc ||
                        "Les informations détaillées de cet événement seront communiquées prochainement. N'hésitez pas à nous contacter pour toute question."}
                    </p>
                  )}
                </div>

                {/* Linked Photo Gallery (only when matched) */}
                {relatedAlbum && (
                  <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-4">
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#ECE7DF]">
                      <h2 className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[#1C1917]">
                        Album photo associé
                      </h2>
                      <span className="text-[13px] text-[#57534E] tabular-nums">
                        {relatedAlbum.imgNber} photo{relatedAlbum.imgNber !== 1 ? 's' : ''}
                      </span>
                    </div>

                    <Link
                      href={`/gallery/${encodeURIComponent(relatedAlbum.slug)}`}
                      className="group flex flex-col sm:flex-row items-stretch sm:items-center gap-4 rounded-xl border border-[#ECE7DF] bg-[#FAF8F5] p-3 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <div className="aspect-[4/3] sm:w-40 shrink-0 rounded-lg overflow-hidden bg-[#EAE4DA]">
                        {safeAlbumCover ? (
                          <img
                            src={getOptimizedCloudinaryUrl(safeAlbumCover, {
                              width: 400,
                              height: 300,
                              crop: 'fill',
                            })}
                            alt={formatTitle(relatedAlbum.title)}
                            width={400}
                            height={300}
                            loading="lazy"
                            onError={handleThumbnailError}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                            <Images size={24} strokeWidth={1.5} aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 py-1 space-y-1">
                        <p className="text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate">
                          {formatTitle(relatedAlbum.title)}
                        </p>
                        <p className="text-[14px] text-[#57534E]">
                          Revivez cet événement en images dans notre galerie.
                        </p>
                        <span className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-semibold text-[#9A3412]">
                          <span>Ouvrir l'album</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  </div>
                )}

                {/* Sober Share Bar */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[15px] font-bold text-[#1C1917]">Partager cet événement</h2>
                    <span aria-live="polite" className="text-[13px] font-medium text-[#9A3412]">
                      {copied ? 'Lien copié' : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                        copied
                          ? 'border-[#C35100] bg-[#C35100] text-white'
                          : 'border-[#D6CEC2] bg-[#FAF8F5] text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                      }`}
                    >
                      {copied ? (
                        <Check size={16} aria-hidden="true" />
                      ) : (
                        <Link2 size={16} aria-hidden="true" />
                      )}
                      <span>{copied ? 'Lien copié' : 'Copier le lien'}</span>
                    </button>

                    <a
                      href={shareLinks.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Partager sur WhatsApp (ouvre un nouvel onglet)"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      WhatsApp
                    </a>

                    <a
                      href={shareLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Partager sur Facebook (ouvre un nouvel onglet)"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      Facebook
                    </a>

                    <a
                      href={shareLinks.x}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Partager sur X (ouvre un nouvel onglet)"
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      X
                    </a>

                    <button
                      type="button"
                      onClick={handleNativeShare}
                      aria-label="Partager via les applications de l'appareil"
                      className="sm:hidden inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <Share2 size={15} aria-hidden="true" />
                      <span>Plus</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Practical Info Sidebar */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-6">
                  <h2 className="text-[1.125rem] font-bold text-[#1C1917] pb-3 border-b border-[#ECE7DF]">
                    Infos pratiques
                  </h2>

                  <dl className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CalendarDays
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <dt className="text-[13px] font-semibold text-[#1C1917]">Date</dt>
                        <dd className="mt-0.5 text-[14px] text-[#57534E] leading-snug tabular-nums">
                          <time dateTime={event.dateIso ?? undefined}>{dateText}</time>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <dt className="text-[13px] font-semibold text-[#1C1917]">Horaire</dt>
                        <dd className="mt-0.5 text-[14px] text-[#57534E] leading-snug tabular-nums">
                          {timeText}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div className="min-w-0">
                        <dt className="text-[13px] font-semibold text-[#1C1917]">Lieu</dt>
                        <dd className="mt-0.5 text-[14px] text-[#57534E] leading-snug break-words">
                          {placeText}
                        </dd>
                      </div>
                    </div>
                  </dl>

                  <div className="pt-5 border-t border-[#ECE7DF] space-y-3">
                    {isUpcomingOrOngoing ? (
                      <>
                        <p className="text-[14px] text-[#57534E] leading-[1.55]">
                          Une question sur cet événement ou besoin d'un renseignement pratique ?
                        </p>
                        <Link
                          href="/contact"
                          className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                        >
                          <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                          <span>Nous contacter</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <p className="text-[14px] text-[#57534E] leading-[1.55]">
                          {event.status === 'cancelled'
                            ? 'Cet événement a été annulé. Retrouvez les prochains rendez-vous dans notre agenda.'
                            : 'Cet événement est terminé. Retrouvez les prochains rendez-vous dans notre agenda.'}
                        </p>
                        <Link
                          href="/agenda"
                          className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                        >
                          <CalendarDays size={16} strokeWidth={2} aria-hidden="true" />
                          <span>Voir l'agenda</span>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </aside>
            </div>

            {/* Previous / Next Event Navigation */}
            {(prevEvent?.slug || nextEvent?.slug) && (
              <nav
                aria-label="Navigation entre événements"
                className="mt-12 pt-8 border-t border-[#E3DDD3] grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {prevEvent?.slug ? (
                  <Link
                    href={`/evenements/${encodeURIComponent(prevEvent.slug)}`}
                    className="group min-w-0 flex flex-col justify-center min-h-[72px] rounded-xl border border-[#E6E0D6] bg-white px-5 py-4 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#57534E]">
                      <ArrowLeft size={14} aria-hidden="true" />
                      <span>Événement précédent</span>
                    </span>
                    <span className="mt-1 text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate">
                      {formatTitle(prevEvent.title)}
                    </span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextEvent?.slug && (
                  <Link
                    href={`/evenements/${encodeURIComponent(nextEvent.slug)}`}
                    className="group min-w-0 flex flex-col justify-center sm:items-end min-h-[72px] rounded-xl border border-[#E6E0D6] bg-white px-5 py-4 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#57534E]">
                      <span>Événement suivant</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                    <span className="mt-1 text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate max-w-full">
                      {formatTitle(nextEvent.title)}
                    </span>
                  </Link>
                )}
              </nav>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
