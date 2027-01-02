import { Head, Link } from '@inertiajs/react'
import {
  ArrowRight,
  CalendarDays,
  Clock,
  ExternalLink,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react'

const WhatsAppIcon = ({ size = 18, className = '' }: { size?: number; className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
)

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const INTERCESSION_AREAS = [
  'Les défis de santé et requêtes de guérison.',
  'La restauration des foyers et des familles.',
  'La percée professionnelle, financière et académique.',
  'Le combat spirituel, la paix intérieure et la délivrance.',
] as const

const PRAYER_TIMES = [
  {
    day: 'Jeudi',
    title: 'Jeudi Etoko (Prière & intercession)',
    hours: '17h30 – 19h30',
  },
  {
    day: 'Dimanche',
    title: 'Culte dominical',
    hours: '08h00 – 10h00',
  },
] as const

export default function IntercessionPriere() {
  return (
    <>
      <Head title="Demande de Prière — Phila MDT">
        <meta
          name="description"
          content="Confiez votre sujet de prière à l'équipe d'intercession de Phila Maison de Témoignages (Allô Prière MDT, Kinshasa). Écoute confidentielle et prière continue."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* 1. Compact Editorial Hero (white surface) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-10 sm:pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl space-y-4">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Allô Prière · Intercession
                </span>
              </div>

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(2rem, 1.4rem + 2.2vw, 3rem)' }}
              >
                Confiez-nous votre sujet de prière
              </h1>

              <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.6] max-w-[56ch]">
                Nos équipes d'intercesseurs se relaient 24h/24 pour vous écouter et porter vos
                requêtes devant le Seigneur dans la discrétion.
              </p>

              <blockquote className="pt-2 border-l-2 border-[#C35100] pl-4 text-[14px] text-[#57534E] leading-[1.6]">
                « Car là où deux ou trois sont assemblés en mon nom, je suis au milieu d'eux. »{' '}
                <cite className="not-italic font-semibold text-[#1C1917]">— Matthieu 18:20</cite>
              </blockquote>
            </div>
          </div>
        </section>

        {/* 2. Main 2-Column Content (warm neutral #F8F6F2) */}
        <section className="py-10 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Allô Prière direct channels & confidentiality */}
              <div className="lg:col-span-7 space-y-6">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-8 space-y-6">
                  <div className="space-y-1.5 pb-5 border-b border-[#ECE7DF]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[1.25rem] sm:text-[1.375rem] font-bold text-[#1C1917]">
                        Allô Prière — Écoute directe
                      </h2>
                      <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412] tabular-nums">
                        24h/24 · 7j/7
                      </span>
                    </div>
                    <p className="text-[15px] text-[#44403C] leading-[1.6]">
                      Vous souhaitez parler à un intercesseur ou à un pasteur de garde, ou
                      transmettre directement votre requête ? Choisissez le canal qui vous convient.
                    </p>
                  </div>

                  {/* 3 Direct Channels */}
                  <div className="space-y-3">
                    <a
                      href="tel:+243810004488"
                      className="group flex items-center justify-between gap-4 min-h-[60px] rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] px-4 py-3.5 hover:border-[#C35100] hover:bg-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100] group-hover:bg-[#C35100] group-hover:text-white transition-colors"
                        >
                          <Phone size={18} />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Appel téléphonique
                          </span>
                          <span className="block text-[15px] font-bold text-[#1C1917] tabular-nums">
                            +243 810 004 488
                          </span>
                        </div>
                      </div>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="text-[#57534E] group-hover:text-[#9A3412] shrink-0 transition-colors"
                      />
                    </a>

                    <a
                      href="https://wa.me/243810004488"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Envoyer un message WhatsApp à Allô Prière au +243 810 004 488 (ouvre un nouvel onglet)"
                      className="group flex items-center justify-between gap-4 min-h-[60px] rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] px-4 py-3.5 hover:border-[#C35100] hover:bg-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100] group-hover:bg-[#C35100] group-hover:text-white transition-colors"
                        >
                          <WhatsAppIcon size={18} />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Message WhatsApp (écrit ou vocal)
                          </span>
                          <span className="block text-[15px] font-bold text-[#1C1917] tabular-nums">
                            +243 810 004 488
                          </span>
                        </div>
                      </div>
                      <ExternalLink
                        size={16}
                        aria-hidden="true"
                        className="text-[#57534E] group-hover:text-[#9A3412] shrink-0 transition-colors"
                      />
                    </a>

                    <a
                      href="mailto:min_priere@philamdt.church"
                      className="group flex items-center justify-between gap-4 min-h-[60px] rounded-xl border border-[#E6E0D6] bg-[#FAF8F5] px-4 py-3.5 hover:border-[#C35100] hover:bg-white transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100] group-hover:bg-[#C35100] group-hover:text-white transition-colors"
                        >
                          <Mail size={18} />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Courriel dédié à la prière
                          </span>
                          <span className="block text-[15px] font-bold text-[#1C1917] break-all">
                            min_priere@philamdt.church
                          </span>
                        </div>
                      </div>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="text-[#57534E] group-hover:text-[#9A3412] shrink-0 transition-colors"
                      />
                    </a>
                  </div>

                  {/* Secondary online form & pastoral appointment actions */}
                  <div className="pt-4 border-t border-[#ECE7DF] flex flex-wrap items-center gap-3">
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      <span>Écrire un sujet de prière en ligne</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                    <Link
                      href="/rendez-vous"
                      className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                    >
                      Prendre un rendez-vous pastoral
                    </Link>
                  </div>
                </div>

                {/* Confidentiality & anonymity reassurance */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-6 flex items-start gap-4">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#EED2BE] bg-[#FDF3EC] text-[#9A3412]"
                  >
                    <Lock size={17} />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-[1rem] font-bold text-[#1C1917]">
                      Confidentialité et respect de l'anonymat
                    </h2>
                    <p className="text-[14px] text-[#44403C] leading-[1.6]">
                      Chaque requête transmise est traitée dans la plus stricte confidentialité par
                      l'équipe d'intercession et le corps pastoral. Si vous le préférez, vous pouvez
                      partager votre sujet sans mentionner votre nom complet.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Intercession areas, prayer times & cross-links */}
              <aside className="lg:col-span-5 space-y-6">
                {/* Domains of intercession */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-4">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917] flex items-center gap-2">
                    <HeartHandshake size={17} aria-hidden="true" className="text-[#C35100]" />
                    <span>Une intercession continue</span>
                  </h2>
                  <p className="text-[14px] text-[#44403C] leading-[1.6]">
                    Le ministère d'Intercession &amp; Prière de la Maison de Témoignages vous
                    soutient particulièrement dans :
                  </p>
                  <ul className="space-y-2.5 text-[14px] text-[#1C1917] leading-[1.55]">
                    {INTERCESSION_AREAS.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 rounded-full bg-[#C35100] shrink-0"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Prayer times at the Temple */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[1.0625rem] font-bold text-[#1C1917] flex items-center gap-2">
                      <Clock size={16} aria-hidden="true" className="text-[#C35100]" />
                      <span>Prier au Temple</span>
                    </h2>
                    <span className="text-[12px] font-medium text-[#57534E] tabular-nums">
                      Kinshasa · GMT+1
                    </span>
                  </div>

                  <ul className="divide-y divide-[#ECE7DF]">
                    {PRAYER_TIMES.map((slot) => (
                      <li
                        key={slot.day}
                        className="py-3 first:pt-1 last:pb-0 flex items-baseline justify-between gap-3 text-[14px]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1C1917]">{slot.day}</span>
                          <span className="block text-[13px] text-[#57534E]">{slot.title}</span>
                        </div>
                        <span className="font-semibold text-[#1C1917] tabular-nums whitespace-nowrap shrink-0">
                          {slot.hours}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-[#ECE7DF] flex items-start gap-2.5 text-[13px] text-[#57534E]">
                    <MapPin
                      size={15}
                      aria-hidden="true"
                      className="text-[#C35100] shrink-0 mt-0.5"
                    />
                    <span>{DEFAULT_PLACE}</span>
                  </div>
                </div>

                {/* Cross-links */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-3">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">Voir aussi</h2>
                  <nav aria-label="Liens utiles" className="divide-y divide-[#ECE7DF]">
                    <Link
                      href="/agenda"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} aria-hidden="true" className="text-[#C35100]" />
                        <span>Agenda complet des cultes</span>
                      </span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/rendez-vous"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Prendre un rendez-vous pastoral</span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/contact"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Contacter l'église</span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                  </nav>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
