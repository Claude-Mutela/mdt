import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Link, Head } from '@inertiajs/react'
import { ArrowRight, User, Users, Search, X, Pause, Play } from 'lucide-react'
import CloudinaryImage from '~/components/CloudinaryImage'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import { formatTitle, handleThumbnailError, sanitizeEmail, sanitizeMediaUrl } from '~/utils/media'

interface Ministry {
  id: number
  name: string
  slug: string | null
  tag: string | null
  desc: string | null
  content: string | null
  img: string | null
  color: string | null
}

interface Responsible {
  id: number
  firstname: string
  lastname: string
  email: string | null
  phone: string | null
  gender: 'M' | 'F' | null
  coverImg: string | null
  typeMember: string | null
  ministry: { id: number; name: string; slug?: string | null } | null
}

interface Props {
  ministries?: Ministry[]
  responsibles?: Responsible[]
}

const Activities: React.FC<Props> = ({ ministries = [], responsibles = [] }) => {
  const [activeTag, setActiveTag] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState<string>('')
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [isVideoPaused, setIsVideoPaused] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    if (mq.matches) {
      videoRef.current?.pause()
      setIsVideoPaused(true)
    }
    const onChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches)
      if (e.matches) {
        videoRef.current?.pause()
        setIsVideoPaused(true)
      }
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggleVideoPlayback = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      void el.play()
      setIsVideoPaused(false)
    } else {
      el.pause()
      setIsVideoPaused(true)
    }
  }

  // Derive distinct non-empty tags for clean filtering
  const availableTags = useMemo(() => {
    const map = new Map<string, number>()
    for (const min of ministries) {
      const tag = min.tag?.trim()
      if (tag) {
        map.set(tag, (map.get(tag) ?? 0) + 1)
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'fr'))
  }, [ministries])

  const filteredMinistries = useMemo(() => {
    const q = searchTerm.trim().toLocaleLowerCase('fr-FR')
    return ministries.filter((min) => {
      if (activeTag !== 'all' && (min.tag?.trim() || '') !== activeTag) return false
      if (!q) return true
      const haystack = [min.name, min.tag ?? '', min.desc ?? '']
        .join(' ')
        .toLocaleLowerCase('fr-FR')
      return haystack.includes(q)
    })
  }, [ministries, activeTag, searchTerm])

  const hasActiveFilters = activeTag !== 'all' || searchTerm.trim().length > 0
  const showToolbar = availableTags.length > 1 || ministries.length > 6

  const resetFilters = () => {
    setActiveTag('all')
    setSearchTerm('')
  }

  return (
    <>
      <Head title="Nos Ministères — Phila MDT">
        <meta
          name="description"
          content="Découvrez les ministères de Phila Maison de Témoignages (MDT) et trouvez votre place pour servir et grandir dans la foi."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Compact 2-Column Editorial Hero (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Vie de l'église
                  </span>
                </div>

                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.875rem, 1.35rem + 2vw, 2.875rem)' }}
                >
                  Nos ministères
                </h1>

                <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.55] max-w-[46ch]">
                  Chaque ministère rassemble des membres qui servent l'église selon leurs dons.
                  Parcourez nos équipes et trouvez où vous engager.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="#liste-ministeres"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span>Explorer les ministères</span>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </a>
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    Rejoindre une équipe
                  </Link>
                </div>
              </div>

              {/* Right column: 16:9 church life preview */}
              <div className="lg:col-span-6">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  {prefersReducedMotion ? (
                    <img
                      src="/mardi-malakisi-mdt.jpeg"
                      alt="Les ministères en action à Phila Maison de Témoignages"
                      width={1280}
                      height={720}
                      fetchPriority="high"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        muted
                        loop
                        playsInline
                        poster="/mardi-malakisi-mdt.jpeg"
                        aria-label="Aperçu des ministères de Phila Maison de Témoignages"
                        className="w-full h-full object-cover"
                      >
                        <source src="/mardi-malakisi-ministeres.mp4" type="video/mp4" />
                      </video>
                      <button
                        type="button"
                        onClick={toggleVideoPlayback}
                        aria-label={isVideoPaused ? 'Lire la vidéo' : 'Mettre la vidéo en pause'}
                        aria-pressed={isVideoPaused}
                        className="absolute bottom-3 right-3 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg bg-[#1C1917]/80 text-white hover:bg-[#C35100] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        {isVideoPaused ? (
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

        {/* Ministries Grid Section (warm neutral #F8F6F2) */}
        <section
          id="liste-ministeres"
          className="scroll-mt-20 py-12 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E3DDD3]">
            <div className="space-y-1">
              <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                Départements &amp; équipes
              </h2>
              <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                Sélectionnez un ministère pour consulter sa mission et ses repères pratiques.
              </p>
            </div>

            <p aria-live="polite" className="text-[14px] text-[#57534E] tabular-nums shrink-0">
              {filteredMinistries.length === 0
                ? '0 ministère'
                : `${filteredMinistries.length} ministère${filteredMinistries.length > 1 ? 's' : ''}`}
            </p>
          </div>

          {/* Optional filter & search toolbar */}
          {showToolbar && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {availableTags.length > 1 && (
                <div
                  role="group"
                  aria-label="Filtrer par domaine"
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 lg:flex-wrap"
                >
                  <button
                    type="button"
                    onClick={() => setActiveTag('all')}
                    aria-pressed={activeTag === 'all'}
                    className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                      activeTag === 'all'
                        ? 'border-[#C35100] bg-[#C35100] text-white'
                        : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                    }`}
                  >
                    <span>Tous</span>
                    <span
                      className={`text-[13px] tabular-nums ${
                        activeTag === 'all' ? 'text-white' : 'text-[#57534E]'
                      }`}
                    >
                      {ministries.length}
                    </span>
                  </button>

                  {availableTags.map(([tag, count]) => {
                    const isActive = activeTag === tag
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setActiveTag(tag)}
                        aria-pressed={isActive}
                        className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] ${
                          isActive
                            ? 'border-[#C35100] bg-[#C35100] text-white'
                            : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
                        }`}
                      >
                        <span>{tag}</span>
                        <span
                          className={`text-[13px] tabular-nums ${
                            isActive ? 'text-white' : 'text-[#57534E]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {ministries.length > 6 && (
                <div className="w-full lg:w-72 shrink-0">
                  <label htmlFor="ministries-search" className="sr-only">
                    Rechercher un ministère
                  </label>
                  <div className="relative flex items-center">
                    <Search
                      size={18}
                      strokeWidth={2}
                      aria-hidden="true"
                      className="absolute left-3.5 text-[#57534E] pointer-events-none"
                    />
                    <input
                      id="ministries-search"
                      name="q"
                      type="search"
                      autoComplete="off"
                      placeholder="Nom de ministère…"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-lg border border-[#D6CEC2] bg-white text-[15px] text-[#1C1917] placeholder:text-[#57534E] focus:border-[#C35100] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]/30 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        aria-label="Effacer la recherche"
                        className="absolute right-0 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-md text-[#57534E] hover:text-[#1C1917] hover:bg-[#ECE7DF] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                      >
                        <X size={16} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ministries Grid or Empty State */}
          {ministries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100]">
                <Users size={22} strokeWidth={1.6} aria-hidden="true" />
              </div>
              <h3 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun ministère publié pour le moment
              </h3>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                La présentation de nos équipes sera disponible prochainement.
              </p>
            </div>
          ) : filteredMinistries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D6CEC2] bg-white py-16 px-6 text-center">
              <h3 className="text-[1.125rem] font-bold text-[#1C1917]">
                Aucun ministère ne correspond à cette sélection
              </h3>
              <p className="mt-2 mx-auto max-w-md text-[15px] text-[#57534E] leading-[1.55]">
                Essayez un autre mot-clé ou affichez l'ensemble des ministères.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
              >
                Afficher tous les ministères
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredMinistries.map((min, idx) => {
                const formattedName = formatTitle(min.name)
                const safeImg = sanitizeMediaUrl(min.img)
                const isEager = idx < 3

                const cardBody = (
                  <>
                    {/* 4:3 Image — strictly no text overlay */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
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
                          loading={isEager ? 'eager' : 'lazy'}
                          onError={handleThumbnailError}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:transform-none"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-[#F2ECE3] text-[#9A3412] text-3xl font-bold">
                          {formattedName.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    {/* Text block */}
                    <div className="flex flex-col flex-1 p-5 min-w-0">
                      {min.tag && (
                        <div className="mb-3">
                          <span className="inline-flex items-center whitespace-nowrap rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412] leading-[1.35]">
                            {min.tag}
                          </span>
                        </div>
                      )}

                      <h3 className="text-[1.125rem] font-bold text-[#1C1917] leading-[1.3] tracking-[-0.01em] line-clamp-2 group-hover:text-[#9A3412] transition-colors">
                        {formattedName}
                      </h3>

                      <p className="mt-2.5 mb-5 text-[15px] text-[#57534E] leading-[1.55] line-clamp-3">
                        {min.desc?.trim() || 'Découvrez le rôle et les activités de cette équipe.'}
                      </p>

                      <div className="mt-auto pt-3.5 border-t border-[#ECE7DF] flex items-center justify-between gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[14px] font-semibold transition-colors ${
                            min.slug
                              ? 'text-[#9A3412] group-hover:text-[#1C1917]'
                              : 'text-[#57534E]'
                          }`}
                        >
                          <span>{min.slug ? 'Découvrir le ministère' : 'Fiche à venir'}</span>
                          {min.slug && <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />}
                        </span>
                      </div>
                    </div>
                  </>
                )

                return (
                  <article key={min.id} className="h-full">
                    {min.slug ? (
                      <Link
                        href={`/ministeres/${encodeURIComponent(min.slug)}`}
                        className="group flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden transition-colors duration-200 hover:border-[#C35100]/55 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                      >
                        {cardBody}
                      </Link>
                    ) : (
                      <div className="flex flex-col h-full rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
                        {cardBody}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}

          {hasActiveFilters && filteredMinistries.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                Afficher tous les ministères
              </button>
            </div>
          )}
        </section>

        {/* Responsibles Section (white block) */}
        {responsibles.length > 0 && (
          <section className="py-14 sm:py-20 bg-white border-t border-[#E6E0D6]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="space-y-1.5 max-w-2xl pb-5 border-b border-[#ECE7DF]">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Leadership
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Les responsables
                </h2>
                <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                  Les serviteurs qui coordonnent et accompagnent nos différents ministères.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 items-stretch">
                {responsibles.map((person) => {
                  const fullName = `${person.firstname} ${person.lastname}`.trim()
                  const safeAvatar = sanitizeMediaUrl(person.coverImg)
                  const safeEmail = sanitizeEmail(person.email)

                  return (
                    <article
                      key={person.id}
                      className="flex flex-col gap-4 h-full rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] p-6"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full overflow-hidden border border-[#E6E0D6] bg-[#EAE4DA] shrink-0">
                          {safeAvatar ? (
                            <CloudinaryImage
                              src={safeAvatar}
                              alt={fullName}
                              width={128}
                              height={128}
                              crop="fill"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                              <User size={26} strokeWidth={1.6} aria-hidden="true" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-[1rem] font-bold text-[#1C1917] leading-snug truncate">
                            {fullName}
                          </h3>
                          {person.ministry ? (
                            person.ministry.slug ? (
                              <Link
                                href={`/ministeres/${encodeURIComponent(person.ministry.slug)}`}
                                className="inline-block mt-0.5 text-[13px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors truncate max-w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-sm"
                              >
                                {person.ministry.name}
                              </Link>
                            ) : (
                              <p className="mt-0.5 text-[13px] font-medium text-[#9A3412] truncate">
                                {person.ministry.name}
                              </p>
                            )
                          ) : (
                            <p className="mt-0.5 text-[13px] text-[#57534E]">Responsable</p>
                          )}
                        </div>
                      </div>

                      {safeEmail && (
                        <div className="mt-auto pt-4 border-t border-[#ECE7DF]">
                          <a
                            href={`mailto:${safeEmail}`}
                            className="text-[13px] text-[#57534E] hover:text-[#9A3412] transition-colors truncate block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                            title={safeEmail}
                          >
                            {safeEmail}
                          </a>
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

export default Activities
