import React, { useState, useEffect } from 'react'
import { Link, Head } from '@inertiajs/react'
import { Play, ExternalLink, ArrowRight, X, Film, Images } from 'lucide-react'
import { DateTime } from 'luxon'
import {
  isYoutubeUrl,
  getYoutubeEmbedUrl,
  getVideoPlayUrl,
  getVideoThumbnail,
} from '~/utils/youtube'

interface Video {
  id: string
  title: string
  category: string
  date: string
  duration: string
  speaker: string | null
  thumbnail: string
  url: string
}

interface GalleryImage {
  id: string
  url: string
  title: string
  date: string
}

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@phila_maison_de_temoignages'

/** Parse backend dates (ex: "06 Dec 2026" from Luxon default locale or ISO) into French (ex: "6 déc. 2026") */
function formatFrenchDate(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''

  let dt = DateTime.fromFormat(trimmed, 'dd LLL yyyy', { locale: 'en' })
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'd LLL yyyy', { locale: 'en' })
  if (!dt.isValid) dt = DateTime.fromFormat(trimmed, 'dd LLL yyyy', { locale: 'fr' })
  if (!dt.isValid) dt = DateTime.fromISO(trimmed)
  if (!dt.isValid) return trimmed

  return dt.setLocale('fr').toFormat('d LLL yyyy')
}

/** Format HH:MM:SS duration into compact M:SS / MM:SS / H:MM:SS */
function formatDuration(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed || trimmed === '00:00:00') return ''
  if (trimmed.startsWith('00:')) {
    return trimmed.slice(3)
  }
  return trimmed
}

/** Gently harmonize ALL-CAPS or messy whitespace video titles */
function formatTitle(raw: string | null | undefined): string {
  if (!raw) return 'Sans titre'
  const cleaned = raw.replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Sans titre'

  const letters = cleaned.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []
  const upperCount = cleaned.match(/[A-ZÀ-ÖØ-Þ]/g)?.length ?? 0

  if (letters.length > 4 && upperCount / letters.length > 0.75) {
    const lower = cleaned.toLocaleLowerCase('fr-FR')
    return lower.replace(
      /(^|[:?!.—–-]\s*)([a-zà-öø-ÿ])/g,
      (_, prefix: string, char: string) => prefix + char.toLocaleUpperCase('fr-FR')
    )
  }

  return cleaned
}

/** Uniformly format speaker names (trim, normalize casing if ALL-CAPS or all-lowercase) */
function formatSpeaker(raw: string | null | undefined): string {
  if (!raw) return 'Phila MDT'
  const cleaned = raw.replace(/\s+/g, ' ').trim()
  if (!cleaned) return 'Phila MDT'

  const letters = cleaned.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) ?? []
  const upperCount = cleaned.match(/[A-ZÀ-ÖØ-Þ]/g)?.length ?? 0
  const isUniformCase = letters.length > 2 && (upperCount === 0 || upperCount === letters.length)

  if (!isUniformCase) return cleaned

  const minorWords = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'd', 'l'])
  return cleaned
    .toLocaleLowerCase('fr-FR')
    .split(' ')
    .map((word, index) => {
      if (index > 0 && minorWords.has(word)) return word
      return word.replace(/(^|[-'])([a-zà-öø-ÿ])/g, (_, sep: string, char: string) => {
        if (sep === "'" && index > 0 && word.startsWith("d'")) return sep + char
        return sep + char.toLocaleUpperCase('fr-FR')
      })
    })
    .join(' ')
}

function handleThumbnailError(e: React.SyntheticEvent<HTMLImageElement>) {
  const target = e.currentTarget
  if (target.src.includes('maxresdefault.jpg')) {
    target.src = target.src.replace('maxresdefault.jpg', 'hqdefault.jpg')
  }
}

const Media: React.FC<{ videos?: Video[]; galleryImages?: GalleryImage[] }> = ({
  videos = [],
  galleryImages = [],
}) => {
  const [activeVideo, setActiveVideo] = useState<string | null>(null)

  const featuredVideo = videos[0] ?? null

  useEffect(() => {
    if (!activeVideo) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveVideo(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeVideo])

  const openVideo = (vid: Video) => {
    setActiveVideo(getVideoPlayUrl(vid.thumbnail, vid.url))
  }

  return (
    <>
      <Head title="Médias — Phila MDT">
        <meta
          name="description"
          content="Découvrez nos enseignements en vidéo, cultes enregistrés et reportages photo pour nourrir votre vie spirituelle."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Hero — 2 columns on desktop (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-8 lg:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left column: editorial intro */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Médiathèque
                  </span>
                </div>

                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em]"
                  style={{ fontSize: 'clamp(2rem, 1.4rem + 2.2vw, 3.25rem)' }}
                >
                  Ressources &amp; Inspirations
                </h1>

                <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.55] max-w-[46ch]">
                  Revivez nos cultes, écoutez nos enseignements et parcourez la vie de la communauté
                  en images.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/allContent"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/50"
                  >
                    <span>Tous les contenus</span>
                    <ArrowRight size={16} strokeWidth={2} />
                  </Link>
                  <Link
                    href="/gallery"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/50"
                  >
                    <span>Galerie photo</span>
                  </Link>
                </div>
              </div>

              {/* Right column: latest sermon 16:9 preview */}
              <div className="lg:col-span-6">
                {featuredVideo ? (
                  <button
                    type="button"
                    onClick={() => openVideo(featuredVideo)}
                    className="group block w-full text-left rounded-xl border border-[#E6E0D6] bg-[#F8F6F2] p-2.5 sm:p-3 transition-colors hover:border-[#C35100]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    aria-label={`Regarder le dernier culte : ${formatTitle(featuredVideo.title)}`}
                  >
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#EAE4DA]">
                      <img
                        src={getVideoThumbnail(featuredVideo.thumbnail, featuredVideo.url)}
                        alt={formatTitle(featuredVideo.title)}
                        onError={handleThumbnailError}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <span
                        className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#1C1917]/85 px-2.5 py-1.5 text-[13px] font-semibold text-white transition-colors group-hover:bg-[#C35100]"
                        aria-hidden="true"
                      >
                        <Play size={14} className="fill-current" />
                        <span>Regarder</span>
                      </span>
                      {formatDuration(featuredVideo.duration) && (
                        <span className="absolute bottom-3 right-3 rounded-md bg-[#1C1917]/85 px-2 py-1 text-[13px] font-medium text-white tabular-nums">
                          {formatDuration(featuredVideo.duration)}
                        </span>
                      )}
                    </div>

                    <div className="pt-3 px-1 space-y-1">
                      <p className="text-[13px] font-semibold text-[#9A3412] uppercase tracking-[0.08em]">
                        Dernier culte
                      </p>
                      <h2 className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[#1C1917] leading-[1.3] line-clamp-2 group-hover:text-[#9A3412] transition-colors">
                        {formatTitle(featuredVideo.title)}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#57534E] leading-[1.5]">
                        <span className="font-medium text-[#44403C]">
                          {formatSpeaker(featuredVideo.speaker)}
                        </span>
                        {formatFrenchDate(featuredVideo.date) && (
                          <>
                            <span className="text-[#C7BEB2]" aria-hidden="true">
                              ·
                            </span>
                            <time className="tabular-nums">
                              {formatFrenchDate(featuredVideo.date)}
                            </time>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                ) : (
                  <div className="aspect-video w-full rounded-xl border border-dashed border-[#D6CEC2] bg-[#F8F6F2] flex flex-col items-center justify-center p-6 text-center">
                    <Film size={28} strokeWidth={1.5} className="text-[#9A3412] mb-3" />
                    <p className="text-[1rem] font-semibold text-[#1C1917]">
                      Aucun culte publié pour le moment
                    </p>
                    <p className="mt-1 text-[14px] text-[#57534E] max-w-xs leading-[1.55]">
                      Les prochains enregistrements apparaîtront ici dès leur mise en ligne.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Latest Videos Section — warm neutral #F8F6F2 */}
        <section className="py-12 sm:py-14 bg-[#F8F6F2]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E3DDD3]">
              <div className="space-y-1.5">
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Dernières Vidéos
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  Cultes, enseignements et moments de louange.
                </p>
              </div>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                <span>Voir toute la chaîne</span>
                <ExternalLink size={15} strokeWidth={2} />
              </a>
            </div>

            {videos.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {videos.map((vid) => (
                  <VideoCard key={vid.id} video={vid} onPlay={() => openVideo(vid)} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-14 px-6 text-center">
                <p className="text-[1rem] font-semibold text-[#1C1917]">
                  Aucune vidéo disponible pour le moment
                </p>
                <p className="mt-1.5 text-[14px] text-[#57534E] leading-[1.55]">
                  Retrouvez nos diffusions sur la chaîne YouTube officielle de l'église.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <Link
                href="/allContent"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors"
              >
                <span>Accéder à tous nos contenus</span>
                <ArrowRight size={15} strokeWidth={2} />
              </Link>
            </div>
          </div>
        </section>

        {/* Featured Gallery Section — white block */}
        <section className="py-16 sm:py-20 bg-white border-t border-[#E6E0D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#ECE7DF]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Aperçu Galerie
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Vie de la Communauté
                </h2>
              </div>
              <Link
                href="/gallery"
                className="inline-flex items-center gap-2 min-h-[44px] self-start sm:self-auto text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors whitespace-nowrap"
              >
                <span>Tout voir</span>
                <ArrowRight size={15} strokeWidth={2} />
              </Link>
            </div>

            {galleryImages.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {galleryImages.map((img) => (
                  <GalleryCard key={img.id} image={img} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-[#F8F6F2] py-14 px-6 text-center">
                <Images size={26} strokeWidth={1.5} className="mx-auto text-[#9A3412] mb-3" />
                <p className="text-[1rem] font-semibold text-[#1C1917]">
                  Aucune image disponible pour le moment
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Video Lightbox Modal */}
        {activeVideo && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Lecture vidéo"
            onClick={() => setActiveVideo(null)}
            className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-4 cursor-pointer"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#1C1917] rounded-xl overflow-hidden cursor-default border border-white/15"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-[#1C1917]">
                <span className="text-[14px] font-semibold text-white">Lecture vidéo</span>
                <div className="flex items-center gap-2 shrink-0">
                  {isYoutubeUrl(activeVideo) && (
                    <a
                      href={activeVideo}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ouvrir sur YouTube (ouvre un nouvel onglet)"
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3.5 rounded-lg bg-white/5 hover:bg-[#C35100] text-white text-[13px] font-semibold border border-white/20 hover:border-[#C35100] transition-colors whitespace-nowrap touch-manipulation"
                    >
                      <span className="hidden sm:inline">Ouvrir sur YouTube</span>
                      <ExternalLink size={15} aria-hidden="true" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg bg-white/5 hover:bg-[#C35100] text-white border border-white/20 hover:border-[#C35100] transition-colors touch-manipulation"
                    aria-label="Fermer la vidéo"
                  >
                    <X size={20} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="aspect-video w-full bg-black">
                {isYoutubeUrl(activeVideo) ? (
                  <iframe
                    className="w-full h-full"
                    src={getYoutubeEmbedUrl(activeVideo, true)}
                    title="Lecture vidéo"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <video controls autoPlay className="w-full h-full object-contain">
                    <source src={activeVideo} />
                    Votre navigateur ne supporte pas la lecture de cette vidéo.
                  </video>
                )}
              </div>

              {isYoutubeUrl(activeVideo) && (
                <div className="px-4 py-2.5 border-t border-white/10 bg-[#1C1917] flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#D6CEC2]">
                  <span>Un souci de lecture sur mobile ?</span>
                  <a
                    href={activeVideo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[#FDBA74] hover:text-white underline underline-offset-4 touch-manipulation"
                  >
                    <span>Ouvrir dans l'app YouTube</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

const VideoCard: React.FC<{ video: Video; onPlay: () => void }> = ({ video, onPlay }) => {
  const displayThumbnail = getVideoThumbnail(video.thumbnail, video.url)
  const formattedTitle = formatTitle(video.title)
  const formattedDate = formatFrenchDate(video.date)
  const formattedSpeaker = formatSpeaker(video.speaker)
  const formattedDuration = formatDuration(video.duration)

  return (
    <article className="h-full">
      <button
        type="button"
        onClick={onPlay}
        className="group flex flex-col h-full w-full text-left rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
        aria-label={`Lire la vidéo : ${formattedTitle}`}
      >
        {/* 16:9 Thumbnail — discrete bottom-left Play icon only */}
        <div className="relative aspect-video w-full overflow-hidden bg-[#EAE4DA] shrink-0">
          <img
            src={displayThumbnail}
            alt={formattedTitle}
            onError={handleThumbnailError}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <span
            className="absolute bottom-3 left-3 inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#1C1917]/80 text-white transition-colors group-hover:bg-[#C35100]"
            aria-hidden="true"
          >
            <Play size={15} className="fill-current ml-0.5" />
          </span>
          {formattedDuration && (
            <span className="absolute bottom-3 right-3 rounded-md bg-[#1C1917]/80 px-2 py-1 text-[13px] font-medium text-white tabular-nums leading-none">
              {formattedDuration}
            </span>
          )}
        </div>

        {/* Metadata block */}
        <div className="flex flex-col flex-1 p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center shrink-0 whitespace-nowrap rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412] leading-[1.35]">
              {video.category || 'Média'}
            </span>
            {formattedDate && (
              <time className="text-[13px] text-[#57534E] tabular-nums whitespace-nowrap shrink-0">
                {formattedDate}
              </time>
            )}
          </div>

          <h3
            className="mt-3.5 mb-5 text-[1.0625rem] font-bold text-[#1C1917] leading-[1.35] tracking-[-0.01em] line-clamp-2 group-hover:text-[#9A3412] transition-colors"
            title={formattedTitle}
          >
            {formattedTitle}
          </h3>

          <div className="mt-auto pt-3.5 border-t border-[#ECE7DF]">
            <p className="text-[13px] font-medium text-[#44403C] truncate" title={formattedSpeaker}>
              {formattedSpeaker}
            </p>
          </div>
        </div>
      </button>
    </article>
  )
}

const GalleryCard: React.FC<{ image: GalleryImage }> = ({ image }) => {
  const formattedDate = formatFrenchDate(image.date)
  const formattedTitle = formatTitle(image.title)

  return (
    <Link
      href="/gallery"
      className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
    >
      {/* 4:3 Image — strictly no text overlay */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
        <img
          src={image.url}
          alt={formattedTitle}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      {/* Caption strictly below image */}
      <div className="flex flex-col flex-1 justify-between gap-1.5 p-4 sm:p-5">
        <h3
          className="text-[1rem] font-semibold text-[#1C1917] leading-[1.4] line-clamp-2 group-hover:text-[#9A3412] transition-colors"
          title={formattedTitle}
        >
          {formattedTitle}
        </h3>
        {formattedDate && (
          <time className="text-[13px] text-[#57534E] tabular-nums">{formattedDate}</time>
        )}
      </div>
    </Link>
  )
}

export default Media
