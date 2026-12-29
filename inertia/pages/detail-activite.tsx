import { Head, Link } from '@inertiajs/react'
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, MessageCircle, User } from 'lucide-react'
import CloudinaryImage from '~/components/CloudinaryImage'
import { getOptimizedCloudinaryUrl } from '~/utils/cloudinary'
import { formatTitle, handleThumbnailError, sanitizeEmail, sanitizeMediaUrl } from '~/utils/media'

interface Activity {
  id?: number
  name: string
  slug: string | null
  tag: string | null
  desc: string | null
  content: string | null
  img: string | null
  color: string | null
}

interface MinistryResponsible {
  id: number
  firstname: string
  lastname: string
  email: string | null
  coverImg: string | null
}

interface SiblingMinistry {
  name: string
  slug: string | null
}

interface Props {
  activity: Activity
  responsibles?: MinistryResponsible[]
  prevMinistry?: SiblingMinistry | null
  nextMinistry?: SiblingMinistry | null
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

export default function DetailActivite({
  activity,
  responsibles = [],
  prevMinistry = null,
  nextMinistry = null,
}: Props) {
  const formattedName = formatTitle(activity.name)
  const trimmedDesc = activity.desc?.trim() || ''
  const safeImg = sanitizeMediaUrl(activity.img)
  const paragraphs = (activity.content || '')
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  return (
    <>
      <Head title={`${formattedName} — Ministères — Phila MDT`}>
        <meta
          name="description"
          content={
            trimmedDesc
              ? trimmedDesc.slice(0, 160)
              : `Découvrez le ministère « ${formattedName} » de Phila Maison de Témoignages.`
          }
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Editorial Header (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <nav aria-label="Fil d'Ariane">
              <Link
                href="/ministries"
                className="inline-flex items-center gap-2 min-h-[44px] -ml-1 px-1 text-[14px] font-semibold text-[#57534E] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] rounded-md"
              >
                <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
                <span>Tous les ministères</span>
              </Link>
            </nav>

            <div className="space-y-3 max-w-3xl">
              {activity.tag && (
                <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[13px] font-semibold text-[#9A3412]">
                  {activity.tag}
                </span>
              )}

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(1.875rem, 1.3rem + 2.2vw, 3rem)' }}
              >
                {formattedName}
              </h1>

              {activity.desc && (
                <p className="text-[1.0625rem] sm:text-[1.125rem] text-[#44403C] leading-[1.6] max-w-[60ch]">
                  {activity.desc}
                </p>
              )}
            </div>

            {safeImg && (
              <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                <img
                  src={getOptimizedCloudinaryUrl(safeImg, { width: 1280, crop: 'limit' })}
                  alt={formattedName}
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

        {/* Main Reading Area + Practical Info Sidebar (warm neutral #F8F6F2) */}
        <section className="py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Reading Column */}
              <div className="lg:col-span-8 space-y-8">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-5">
                  <h2 className="text-[1.25rem] sm:text-[1.5rem] font-bold text-[#1C1917] leading-[1.25] pb-4 border-b border-[#ECE7DF]">
                    Vision &amp; mission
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
                      La présentation détaillée de ce ministère sera ajoutée prochainement. Vous
                      pouvez nous contacter directement pour en savoir plus ou rejoindre l'équipe.
                    </p>
                  )}
                </div>

                {/* Attached Responsibles (only rendered when present) */}
                {responsibles.length > 0 && (
                  <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-5">
                    <h2 className="text-[1.125rem] sm:text-[1.25rem] font-bold text-[#1C1917] pb-3 border-b border-[#ECE7DF]">
                      Responsable{responsibles.length > 1 ? 's' : ''} du ministère
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {responsibles.map((person) => {
                        const fullName = `${person.firstname} ${person.lastname}`.trim()
                        const safeAvatar = sanitizeMediaUrl(person.coverImg)
                        const safeEmail = sanitizeEmail(person.email)

                        return (
                          <div
                            key={person.id}
                            className="flex items-center gap-3.5 rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] p-3.5"
                          >
                            <div className="w-12 h-12 rounded-full overflow-hidden border border-[#E6E0D6] bg-[#EAE4DA] shrink-0">
                              {safeAvatar ? (
                                <CloudinaryImage
                                  src={safeAvatar}
                                  alt={fullName}
                                  width={96}
                                  height={96}
                                  crop="fill"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#8C8278]">
                                  <User size={20} strokeWidth={1.6} aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[15px] font-semibold text-[#1C1917] truncate">
                                {fullName}
                              </p>
                              {safeEmail && (
                                <a
                                  href={`mailto:${safeEmail}`}
                                  title={safeEmail}
                                  className="text-[13px] text-[#57534E] hover:text-[#9A3412] transition-colors truncate block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                                >
                                  {safeEmail}
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Practical Info Sidebar */}
              <aside className="lg:col-span-4 lg:sticky lg:top-24">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-6">
                  <h2 className="text-[1.125rem] font-bold text-[#1C1917] pb-3 border-b border-[#ECE7DF]">
                    Repères pratiques
                  </h2>

                  <dl className="space-y-4">
                    <div className="flex items-start gap-3">
                      <MapPin
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[13px] font-semibold text-[#1C1917]">Lieu</dt>
                        <dd className="mt-0.5 text-[14px] text-[#57534E] leading-snug">
                          {DEFAULT_PLACE}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <CalendarDays
                        size={18}
                        strokeWidth={1.75}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[13px] font-semibold text-[#1C1917]">
                          Horaires &amp; rencontres
                        </dt>
                        <dd className="mt-0.5 text-[14px] text-[#57534E] leading-snug">
                          <Link
                            href="/agenda"
                            className="font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                          >
                            Consulter l'agenda de la semaine
                          </Link>
                        </dd>
                      </div>
                    </div>
                  </dl>

                  <div className="pt-5 border-t border-[#ECE7DF] space-y-3">
                    <p className="text-[14px] text-[#57534E] leading-[1.55]">
                      Vous souhaitez servir dans ce ministère ou poser une question à l'équipe ?
                    </p>
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                      <span>Rejoindre ce ministère</span>
                    </Link>
                  </div>
                </div>
              </aside>
            </div>

            {/* Previous / Next Ministry Navigation */}
            {(prevMinistry?.slug || nextMinistry?.slug) && (
              <nav
                aria-label="Navigation entre ministères"
                className="mt-12 pt-8 border-t border-[#E3DDD3] grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {prevMinistry?.slug ? (
                  <Link
                    href={`/ministeres/${encodeURIComponent(prevMinistry.slug)}`}
                    className="group min-w-0 flex flex-col justify-center min-h-[72px] rounded-xl border border-[#E6E0D6] bg-white px-5 py-4 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#57534E]">
                      <ArrowLeft size={14} aria-hidden="true" />
                      <span>Ministère précédent</span>
                    </span>
                    <span className="mt-1 text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate">
                      {formatTitle(prevMinistry.name)}
                    </span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextMinistry?.slug && (
                  <Link
                    href={`/ministeres/${encodeURIComponent(nextMinistry.slug)}`}
                    className="group min-w-0 flex flex-col justify-center sm:items-end min-h-[72px] rounded-xl border border-[#E6E0D6] bg-white px-5 py-4 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#57534E]">
                      <span>Ministère suivant</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                    <span className="mt-1 text-[1rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors truncate max-w-full">
                      {formatTitle(nextMinistry.name)}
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
