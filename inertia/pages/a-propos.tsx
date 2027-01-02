import { useState } from 'react'
import { Head, Link } from '@inertiajs/react'
import {
  ArrowRight,
  CalendarDays,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Users,
  Images,
  MessageCircle,
  Sparkles,
} from 'lucide-react'

const KEY_FIGURES = [
  { value: '2025', label: 'Année de fondation' },
  { value: '500+', label: 'Membres actifs' },
  { value: '3', label: 'Cultes par semaine' },
  { value: '8', label: 'Ministères actifs' },
] as const

const SECTION_ANCHORS = [
  { href: '#histoire', label: 'Histoire' },
  { href: '#filiation', label: 'Filiation' },
  { href: '#identite', label: 'Vision & valeurs' },
  { href: '#pastoral', label: 'Couple pastoral' },
  { href: '#infos', label: 'Lieu & horaires' },
  { href: '#faq', label: 'Questions' },
] as const

const LINEAGE = [
  {
    step: '01',
    generation: 'Église mère',
    name: 'Centre Missionnaire Philadelphie',
    shortName: 'CMP',
    photo: '/rolland-viviane.webp',
    alt: 'Couple pastoral Roland et Viviane Dalo',
    description:
      "L'histoire commence au Centre Missionnaire Philadelphie (CMP), sous la conduite de l'Apôtre Roland Dalo. C'est l'église fondatrice de la vision, où les fondements et la doctrine ont été posés.",
    website: 'https://eglisecmp.com/',
    websiteLabel:
      'Visiter le site officiel du Centre Missionnaire Philadelphie (ouvre un nouvel onglet)',
  },
  {
    step: '02',
    generation: 'Filiation directe',
    name: "Phila Cité d'Exaucement",
    shortName: 'Phila CE',
    photo: '/athoms-nadege.webp',
    alt: 'Couple pastoral Athoms et Nadège Mbuma',
    description:
      "De la vision du CMP est née Phila Cité d'Exaucement (Phila CE), conduite par le couple pastoral Athoms et Nadège Mbuma. C'est au sein de cette assemblée que notre église locale a puisé son élan direct.",
    website: 'https://ce.church/',
    websiteLabel: "Visiter le site officiel de Phila Cité d'Exaucement (ouvre un nouvel onglet)",
  },
  {
    step: '03',
    generation: 'Notre communauté',
    name: 'Phila Maison de Témoignages',
    shortName: 'Phila MDT',
    photo: '/couple-blonsky-mbala.webp',
    alt: 'Couple pastoral Blonsky et Lydia Mbala',
    description:
      "Dernière-née de cette lignée spirituelle, notre église locale s'établit à Kinshasa pour annoncer l'Évangile et accompagner chaque croyant vers une foi vivante et enracinée.",
    website: null,
    websiteLabel: null,
  },
] as const

const VALUES = [
  {
    title: 'Chaque personne compte',
    desc: "À Phila Maison de Témoignages, nous accompagnons chacun dans sa marche avec Dieu, la découverte de son identité en Christ et l'activation de ses dons au service de l'église.",
  },
  {
    title: 'Une croissance spirituelle ancrée',
    desc: 'Nos cultes, enseignements et groupes de maison sont pensés pour bâtir une foi solide et pratique, visible dans la famille, le travail et la cité.',
  },
  {
    title: 'La famille au centre',
    desc: "Nous encourageons le service en couple, l'unité des foyers et l'accompagnement de chaque génération, des enfants aux jeunes adultes.",
  },
  {
    title: 'Un accueil simple et fraternel',
    desc: "Que vous découvriez la foi ou cherchiez une assemblée locale, notre équipe d'accueil vous oriente dès votre première visite.",
  },
] as const

const WEEKLY_SCHEDULE = [
  { day: 'Dimanche', title: 'Culte dominical', time: '08h00' },
  { day: 'Mardi', title: 'Enseignement Malakisi', time: '17h30' },
  { day: 'Jeudi', title: 'Réunion de prière', time: '17h30' },
] as const

const GATEWAYS = [
  {
    href: '/ministries',
    title: 'Nos ministères',
    desc: 'Découvrir les départements et trouver où servir.',
    Icon: Users,
  },
  {
    href: '/evenements',
    title: 'Événements',
    desc: 'Séminaires, conférences et temps forts à venir.',
    Icon: Sparkles,
  },
  {
    href: '/gallery',
    title: 'Galerie photo',
    desc: "Parcourir les albums et la vie de l'église en images.",
    Icon: Images,
  },
  {
    href: '/contact',
    title: 'Nous contacter',
    desc: 'Poser une question ou planifier une première visite.',
    Icon: MessageCircle,
  },
] as const

const FAQS = [
  {
    question: 'Qui peut rejoindre Phila Maison de Témoignages ?',
    reponse:
      'Tout le monde est le bienvenu. Quel que soit votre parcours ou votre niveau de foi, nos portes sont ouvertes à toute personne désireuse de rencontrer Dieu et de grandir spirituellement.',
  },
  {
    question: 'À quelle fréquence ont lieu les cultes ?',
    reponse:
      "Nous tenons un culte chaque dimanche matin à 08h00, un temps d'enseignement (Malakisi) le mardi à 17h30, et une réunion de prière le jeudi à 17h30. Des cellules de maison se réunissent également en semaine dans différents quartiers.",
  },
  {
    question: 'Y a-t-il des activités pour les enfants et les jeunes ?',
    reponse:
      'Oui. Nous avons un département jeunesse actif avec des programmes adaptés aux enfants, aux adolescents et aux jeunes adultes : études bibliques, camps et rencontres fraternelles.',
  },
  {
    question: "Comment puis-je m'impliquer dans l'église ?",
    reponse:
      "Vous pouvez servir dans la louange, l'accueil, les cellules de maison, les médias ou les actions sociales. Rencontrez un responsable après un culte ou consultez la page de nos ministères.",
  },
  {
    question: "L'église propose-t-elle un accompagnement pastoral ?",
    reponse:
      "Oui. L'équipe pastorale est disponible pour un entretien, un temps de prière personnelle ou un suivi spirituel. Vous pouvez demander un rendez-vous directement en ligne.",
  },
  {
    question: "Comment faire un don à l'église ?",
    reponse:
      'Vous pouvez contribuer lors de nos cultes, par Mobile Money, virement bancaire ou via notre page dédiée aux dons, ainsi que pour des dons en nature en contactant le secrétariat.',
  },
] as const

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

export default function About() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <>
      <Head title="À propos — Phila Maison de Témoignages">
        <meta
          name="description"
          content="Découvrez l'histoire, la filiation spirituelle, la vision, le couple pastoral et les horaires de Phila Maison de Témoignages (MDT) à Kinshasa."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* 1. Compact 2-Column Editorial Hero (white block) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                  <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Qui sommes-nous
                  </span>
                </div>

                <h1
                  className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                  style={{ fontSize: 'clamp(1.875rem, 1.35rem + 2vw, 3rem)' }}
                >
                  Phila Maison de Témoignages
                </h1>

                <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.55] max-w-[48ch]">
                  Une église locale ancrée dans la Parole, passionnée par Dieu et engagée pour la
                  transformation des vies à Kinshasa.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span>Nous contacter</span>
                    <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/agenda"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    Voir l'agenda
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  <img
                    src="/about-mdt.webp"
                    alt="Culte et assemblée à Phila Maison de Témoignages"
                    width={960}
                    height={540}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Key Figures Strip */}
            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-[#ECE7DF]">
              {KEY_FIGURES.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col-reverse rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] px-4 py-3.5"
                >
                  <dt className="mt-1 text-[13px] font-medium text-[#57534E]">{stat.label}</dt>
                  <dd className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[#1C1917] leading-tight tabular-nums">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Quick Section Anchors */}
            <nav
              aria-label="Sommaire de la page"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
            >
              {SECTION_ANCHORS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex items-center min-h-[44px] px-3.5 rounded-lg border border-[#E6E0D6] bg-white text-[13px] font-semibold text-[#44403C] hover:border-[#C35100] hover:text-[#9A3412] whitespace-nowrap shrink-0 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        {/* 2. Histoire (warm neutral #F8F6F2) */}
        <section id="histoire" className="scroll-mt-24 py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Notre histoire
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  À propos de nous
                </h2>
                <div className="space-y-4 max-w-[60ch] text-[1rem] text-[#44403C] leading-[1.65]">
                  <p>
                    Depuis notre fondation en 2025, Phila Maison de Témoignages a pour vocation de
                    voir des vies transformées. Nous sommes une communauté engagée qui met la Parole
                    en action et cherche à servir sa cité par des témoignages vivants.
                  </p>
                  <p>
                    Vous trouverez au sein de notre assemblée des temps adaptés à chaque âge :
                    cultes hebdomadaires, enseignements bibliques, cellules de maison, formations et
                    actions sociales.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  <img
                    src="/a-propos-mdt.webp"
                    alt="Temps de célébration à Phila Maison de Témoignages"
                    width={800}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Filiation spirituelle (white block) */}
        <section
          id="filiation"
          className="scroll-mt-24 py-14 sm:py-20 bg-white border-y border-[#E6E0D6]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2 pb-5 border-b border-[#ECE7DF]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                Filiation spirituelle
              </p>
              <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                D'où vient Phila Maison de Témoignages ?
              </h2>
              <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                Trois générations d'églises unies par une même vision et un même engagement pour
                l'Évangile.
              </p>
            </div>

            <ol className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {LINEAGE.map((item) => {
                const isCurrent = item.step === '03'
                return (
                  <li
                    key={item.step}
                    className={`flex flex-col h-full rounded-xl border bg-white overflow-hidden ${
                      isCurrent
                        ? 'border-[#C35100]/55 border-t-2 border-t-[#C35100]'
                        : 'border-[#E6E0D6]'
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA] shrink-0">
                      <img
                        src={item.photo}
                        alt={item.alt}
                        width={640}
                        height={480}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover object-top"
                      />
                    </div>

                    <div className="flex flex-col flex-1 p-5 sm:p-6 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#9A3412] tabular-nums">
                          Génération {item.step}
                        </span>
                        <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                          {item.generation}
                        </span>
                      </div>

                      <h3 className="mt-3 text-[1.125rem] font-bold text-[#1C1917] leading-snug">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-[13px] font-medium text-[#57534E]">
                        {item.shortName}
                      </p>

                      <p className="mt-3 mb-5 text-[15px] text-[#44403C] leading-[1.6]">
                        {item.description}
                      </p>

                      <div className="mt-auto pt-4 border-t border-[#ECE7DF]">
                        {item.website && item.websiteLabel ? (
                          <a
                            href={item.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={item.websiteLabel}
                            className="inline-flex items-center gap-1.5 min-h-[44px] text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors touch-manipulation rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                          >
                            <span>Visiter le site officiel</span>
                            <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-[#57534E]">
                            Assemblée locale · Kinshasa
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        {/* 4. Vision, Mission & Valeurs (warm neutral #F8F6F2) */}
        <section id="identite" className="scroll-mt-24 py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl space-y-2 pb-5 border-b border-[#E3DDD3]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                Notre identité
              </p>
              <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                Vision, mission &amp; valeurs
              </h2>
              <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                Les convictions qui guident notre vie d'église au quotidien.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              <div className="rounded-xl border border-[#C35100]/40 border-t-2 border-t-[#C35100] bg-white p-6 sm:p-8 space-y-3">
                <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#9A3412]">
                  Notre vision
                </p>
                <h3 className="text-[1.25rem] font-bold text-[#1C1917]">
                  Des vies transformées en témoignages
                </h3>
                <p className="text-[1rem] text-[#44403C] leading-[1.65] max-w-[55ch]">
                  Voir des vies brisées transformées en témoignages vivants par la puissance de
                  Dieu, afin que ces témoignages deviennent une lumière pour Kinshasa, la RDC et les
                  nations.
                </p>
              </div>

              <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 space-y-3">
                <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[#9A3412]">
                  Notre mission
                </p>
                <h3 className="text-[1.25rem] font-bold text-[#1C1917]">
                  Annoncer, former et équiper
                </h3>
                <p className="text-[1rem] text-[#44403C] leading-[1.65] max-w-[55ch]">
                  Prêcher l'Évangile avec authenticité, faire des disciples engagés et relever des
                  hommes et des femmes qui transforment concrètement leur environnement.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <h3 className="text-[1.25rem] font-bold text-[#1C1917]">Nos valeurs</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {VALUES.map((val) => (
                  <div
                    key={val.title}
                    className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-2"
                  >
                    <h4 className="text-[1rem] font-bold text-[#1C1917]">{val.title}</h4>
                    <p className="text-[15px] text-[#57534E] leading-[1.6]">{val.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Couple Pastoral (white block — portrait separated from text) */}
        <section
          id="pastoral"
          className="scroll-mt-24 py-14 sm:py-20 bg-white border-y border-[#E6E0D6]"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="md:col-span-5">
                <div className="aspect-[4/5] w-full max-w-sm mx-auto md:mx-0 overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  <img
                    src="/couple-blonsky-mbala.webp"
                    alt="Blonsky et Lydia Mbala, couple pastoral de Phila Maison de Témoignages"
                    width={480}
                    height={600}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="md:col-span-7 space-y-4">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Direction pastorale
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Blonsky &amp; Lydia Mbala
                </h2>
                <p className="text-[14px] font-semibold text-[#57534E]">Couple pastoral</p>
                <p className="text-[1rem] text-[#44403C] leading-[1.65] max-w-[55ch]">
                  Ensemble, ils conduisent Phila Maison de Témoignages avec le désir de voir chaque
                  membre grandir dans la Parole, s'épanouir en famille et servir avec simplicité.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/rendez-vous"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    Prendre rendez-vous pastoral
                  </Link>
                  <Link
                    href="/ministries"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                  >
                    <span>Voir les responsables</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Lieu, horaires & passerelles (warm neutral #F8F6F2) */}
        <section id="infos" className="scroll-mt-24 py-14 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Practical location & schedule card */}
              <div className="lg:col-span-5 rounded-xl border border-[#E6E0D6] bg-white p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Nous rendre visite
                  </p>
                  <h2 className="text-[1.375rem] font-bold text-[#1C1917] leading-snug">
                    Lieu &amp; horaires des cultes
                  </h2>

                  <div className="flex items-start gap-3 pt-1">
                    <MapPin
                      size={18}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-[#C35100] shrink-0 mt-0.5"
                    />
                    <p className="text-[15px] text-[#44403C] leading-snug">{DEFAULT_PLACE}</p>
                  </div>
                </div>

                <dl className="divide-y divide-[#ECE7DF] border-t border-[#ECE7DF]">
                  {WEEKLY_SCHEDULE.map((slot) => (
                    <div
                      key={slot.day}
                      className="py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 text-[14px]"
                    >
                      <dt className="font-semibold text-[#1C1917] col-start-1 row-start-1">
                        {slot.day}
                      </dt>
                      <dd className="text-[13px] text-[#57534E] col-start-1 row-start-2">
                        {slot.title}
                      </dd>
                      <dd className="col-start-2 row-start-1 row-span-2 inline-flex items-center gap-1.5 font-semibold text-[#1C1917] tabular-nums shrink-0">
                        <Clock size={14} aria-hidden="true" className="text-[#C35100]" />
                        {slot.time}
                      </dd>
                    </div>
                  ))}
                </dl>

                <Link
                  href="/agenda"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-[#FAF8F5] text-[14px] font-semibold text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                >
                  <CalendarDays size={16} aria-hidden="true" />
                  <span>Consulter le programme de la semaine</span>
                </Link>
              </div>

              {/* Gateways to key sections */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {GATEWAYS.map((item) => {
                  const Icon = item.Icon
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex flex-col justify-between rounded-xl border border-[#E6E0D6] bg-white p-6 hover:border-[#C35100]/55 transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                    >
                      <div className="space-y-3">
                        <div className="w-10 h-10 rounded-lg border border-[#EED2BE] bg-[#FDF3EC] text-[#C35100] flex items-center justify-center">
                          <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                        </div>
                        <h3 className="text-[1.0625rem] font-bold text-[#1C1917] group-hover:text-[#9A3412] transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-[14px] text-[#57534E] leading-[1.55]">{item.desc}</p>
                      </div>

                      <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9A3412] group-hover:text-[#1C1917] transition-colors">
                        <span>Accéder</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ (white block) */}
        <section
          id="faq"
          className="scroll-mt-24 py-14 sm:py-20 bg-white border-t border-[#E6E0D6]"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-2 pb-4 border-b border-[#ECE7DF]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                Questions fréquentes
              </p>
              <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                Foire aux questions
              </h2>
              <p className="text-[1rem] text-[#57534E] leading-[1.55]">
                Les réponses utiles pour préparer votre première visite ou rejoindre l'église.
              </p>
            </div>

            <div className="divide-y divide-[#ECE7DF] rounded-xl border border-[#E6E0D6] bg-white overflow-hidden">
              {FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx
                const panelId = `faq-panel-${idx}`
                const buttonId = `faq-button-${idx}`

                return (
                  <div key={faq.question}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full min-h-[56px] flex items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left hover:bg-[#FAF8F5] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C35100]"
                      >
                        <span className="text-[15px] sm:text-[1rem] font-semibold text-[#1C1917] leading-snug">
                          {faq.question}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-md border transition-colors ${
                            isOpen
                              ? 'border-[#C35100] bg-[#C35100] text-white'
                              : 'border-[#D6CEC2] bg-white text-[#57534E]'
                          }`}
                        >
                          <Plus
                            size={16}
                            strokeWidth={2}
                            className={`transition-transform duration-200 motion-reduce:transition-none ${
                              isOpen ? 'rotate-45' : ''
                            }`}
                          />
                        </span>
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      aria-hidden={!isOpen}
                      inert={!isOpen}
                      className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${
                        isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 sm:px-6 pb-5 text-[15px] text-[#44403C] leading-[1.65]">
                          {faq.reponse}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[14px] text-[#57534E]">
              <p>Vous avez une autre question ?</p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/donation"
                  className="inline-flex items-center min-h-[44px] font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors touch-manipulation rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                >
                  Page des dons
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center min-h-[44px] font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors touch-manipulation rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100]"
                >
                  Nous contacter
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
