import { Head, Link } from '@inertiajs/react'
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Check,
  ChevronDown,
  Copy,
  Gift,
  Globe,
  Info,
  MapPin,
  Smartphone,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface CopyRowProps {
  id: string
  label: string
  displayValue: string
  copyValue: string
  mono?: boolean
  copiedId: string | null
  failedId: string | null
  onCopy: (text: string, id: string, label: string) => void
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const BANK_ACCOUNTS = [
  {
    id: 'equity-name',
    label: 'Intitulé du compte',
    displayValue: 'PHILA MDT',
    copyValue: 'PHILA MDT',
    mono: false,
  },
  {
    id: 'equity-usd',
    label: 'Compte USD ($)',
    displayValue: '5002 0020 4667 272',
    copyValue: '500200204667272',
    mono: true,
  },
  {
    id: 'equity-cdf',
    label: 'Compte CDF (FC)',
    displayValue: '5002 0020 4987 954',
    copyValue: '500200204987954',
    mono: true,
  },
  {
    id: 'equity-eur',
    label: 'Compte EUR (€)',
    displayValue: '5002 0020 4992 804',
    copyValue: '500200204992804',
    mono: true,
  },
  {
    id: 'equity-swift',
    label: 'Code SWIFT / BIC',
    displayValue: 'BCDCCDKI',
    copyValue: 'BCDCCDKI',
    mono: true,
  },
] as const

const MOBILE_MONEY_ACCOUNTS = [
  {
    id: 'mm-mpesa',
    operator: 'M-Pesa (Vodacom)',
    beneficiary: 'Prisca MASSAMBA',
    displayValue: '+243 832 000 083',
    copyValue: '243832000083',
  },
  {
    id: 'mm-orange',
    operator: 'Orange Money',
    beneficiary: 'Prisca MASSAMBA',
    displayValue: '+243 892 100 089',
    copyValue: '243892100089',
  },
  {
    id: 'mm-airtel',
    operator: 'Airtel Money',
    beneficiary: 'Prisca MASSAMBA',
    displayValue: '+243 982 000 089',
    copyValue: '243982000089',
  },
] as const

const INTERNATIONAL_TRANSFER = {
  id: 'wu-beneficiary',
  services: 'Western Union / MoneyGram',
  beneficiary: 'Prisca MASSAMBA MALUENGO',
  destination: 'Kinshasa, RD Congo',
} as const

const FAQS = [
  {
    q: "Quelles sont les différentes façons de soutenir l'église ?",
    a: 'Vous pouvez donner par virement bancaire (Equity BCDC en USD, CDF ou EUR), par Mobile Money (M-Pesa, Orange Money, Airtel Money), par transfert international (Western Union ou MoneyGram), ou par un don en nature déposé au Temple.',
  },
  {
    q: 'Puis-je effectuer un virement depuis un autre pays ?',
    a: 'Oui. Nos comptes Equity BCDC (USD, EUR et CDF) acceptent les virements internationaux avec le code SWIFT BCDCCDKI. Vous pouvez également utiliser Western Union ou MoneyGram au nom du bénéficiaire indiqué ci-dessus.',
  },
  {
    q: 'Que dois-je indiquer comme motif lors de mon transfert ?',
    a: "Mentionnez simplement la nature de votre don dans le libellé du transfert (par exemple : Dîme, Offrande, Actions sociales ou Construction) afin de faciliter l'orientation de votre contribution.",
  },
  {
    q: 'Comment organiser un don en nature ?',
    a: "Écrivez au secrétariat via la page Contact en précisant la nature de votre don (vivres, matériel, équipements) afin que notre équipe convienne avec vous d'un créneau de réception au Temple à Matonge.",
  },
  {
    q: "Que faire si je rencontre une difficulté lors d'un transfert ?",
    a: 'Si vous avez un doute sur un numéro ou un compte, contactez directement le secrétariat depuis la page Contact ou par téléphone avant de valider votre opération.',
  },
] as const

function CopyRow({
  id,
  label,
  displayValue,
  copyValue,
  mono = true,
  copiedId,
  failedId,
  onCopy,
}: CopyRowProps) {
  const isCopied = copiedId === id
  const isFailed = failedId === id

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] px-3.5 py-2.5">
        <div className="min-w-0">
          <span className="block text-[12px] font-semibold uppercase tracking-[0.06em] text-[#57534E]">
            {label}
          </span>
          <span
            translate="no"
            className={`mt-0.5 block text-[15px] font-bold text-[#1C1917] tabular-nums break-all select-all ${
              mono ? 'font-mono tracking-tight' : ''
            }`}
          >
            {displayValue}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onCopy(copyValue, id, label)}
          aria-label={`Copier ${label} : ${displayValue}`}
          className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 rounded-lg border text-[13px] font-semibold shrink-0 cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 ${
            isCopied
              ? 'border-[#15803D] bg-[#15803D] text-white'
              : isFailed
                ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C]'
                : 'border-[#D6CEC2] bg-white text-[#1C1917] hover:border-[#C35100] hover:text-[#9A3412]'
          }`}
        >
          {isCopied ? (
            <>
              <Check size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Copié</span>
            </>
          ) : isFailed ? (
            <>
              <AlertCircle size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Échec</span>
            </>
          ) : (
            <>
              <Copy size={15} aria-hidden="true" />
              <span className="hidden sm:inline">Copier</span>
            </>
          )}
        </button>
      </div>

      {isFailed && (
        <p
          role="alert"
          className="flex items-center gap-1.5 px-1 text-[13px] font-medium text-[#B91C1C]"
        >
          <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
          <span>Copie automatique bloquée : touchez la valeur ci-dessus pour la copier.</span>
        </p>
      )}
    </div>
  )
}

export default function Donation() {
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [failedId, setFailedId] = useState<string | null>(null)
  const [liveStatus, setLiveStatus] = useState('')
  const [activeFaq, setActiveFaq] = useState<number | null>(0)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  const handleCopy = async (text: string, id: string, label: string) => {
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    setCopiedId(null)
    setFailedId(null)
    setLiveStatus('')

    let succeeded = false
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        succeeded = true
      } else {
        throw new Error('Clipboard API unavailable')
      }
    } catch {
      succeeded = false
    }

    if (!isMountedRef.current) return

    if (succeeded) {
      setCopiedId(id)
      setLiveStatus(`${label} copié dans le presse-papiers.`)
      resetTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return
        setCopiedId(null)
        setLiveStatus('')
      }, 2500)
    } else {
      setFailedId(id)
      resetTimerRef.current = setTimeout(() => {
        if (!isMountedRef.current) return
        setFailedId(null)
      }, 6000)
    }
  }

  return (
    <>
      <Head title="Faire un don — Phila Maison de Témoignages">
        <meta
          name="description"
          content="Soutenez la mission et les actions de Phila Maison de Témoignages (Kinshasa) par virement bancaire, Mobile Money, transfert international ou don en nature."
        />
      </Head>

      <div className="min-h-screen bg-[#F8F6F2] text-[#1C1917]">
        {/* Accessible live status for copy feedback */}
        <div role="status" aria-live="polite" className="sr-only">
          {liveStatus}
        </div>

        {/* 1. Compact Editorial Hero (white surface) */}
        <section className="bg-white border-b border-[#E6E0D6] pt-6 pb-8 sm:pt-10 sm:pb-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="max-w-3xl space-y-4">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#C35100]" aria-hidden="true" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Soutenir l'œuvre
                </span>
              </div>

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(2rem, 1.4rem + 2.2vw, 3rem)' }}
              >
                Soutenir la mission de l'église
              </h1>

              <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.6] max-w-[58ch]">
                Chaque offrande et chaque don soutiennent l'annonce de l'Évangile, la vie
                communautaire et les actions sociales de Phila Maison de Témoignages à Kinshasa.
              </p>

              <blockquote className="pt-2 border-l-2 border-[#C35100] pl-4 text-[14px] text-[#57534E] leading-[1.6]">
                « Que chacun donne comme il l'a résolu en son cœur, sans tristesse ni contrainte ;
                car Dieu aime celui qui donne avec joie. »{' '}
                <cite className="not-italic font-semibold text-[#1C1917]">— 2 Corinthiens 9:7</cite>
              </blockquote>
            </div>

            {/* Quick section anchors */}
            <nav aria-label="Moyens de donner" className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="#mobile-money"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
              >
                <Smartphone size={15} aria-hidden="true" />
                <span>Mobile Money</span>
              </a>
              <a
                href="#virement-bancaire"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
              >
                <Banknote size={15} aria-hidden="true" />
                <span>Virement bancaire</span>
              </a>
              <a
                href="#transfert-international"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
              >
                <Globe size={15} aria-hidden="true" />
                <span>Transfert international</span>
              </a>
              <a
                href="#don-en-nature"
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
              >
                <Gift size={15} aria-hidden="true" />
                <span>Don en nature</span>
              </a>
            </nav>
          </div>
        </section>

        {/* 2. Coordonnées de don (warm neutral #F8F6F2) */}
        <section className="py-10 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Honest 1-line status on upcoming FlexPay checkout */}
            <div className="rounded-xl border border-[#EED2BE] bg-[#FDF3EC] px-4 py-3.5 sm:px-5 flex items-start gap-3 text-[14px] text-[#44403C]">
              <Info size={18} aria-hidden="true" className="text-[#9A3412] shrink-0 mt-0.5" />
              <p className="leading-[1.55]">
                <span className="font-semibold text-[#1C1917]">
                  Paiement en ligne bientôt ouvert :
                </span>{' '}
                le lien de paiement sécurisé par carte et Mobile Money (FlexPay) est en cours de
                finalisation. Utilisez dès maintenant nos coordonnées officielles ci-dessous.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Mobile Money + Western Union / MoneyGram */}
              <div className="lg:col-span-6 space-y-6">
                {/* Mobile Money Card */}
                <article
                  id="mobile-money"
                  className="scroll-mt-24 rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-7 space-y-5"
                >
                  <div className="pb-4 border-b border-[#ECE7DF] flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                        Mobile Money · RDC
                      </span>
                      <h2 className="text-[1.25rem] font-bold text-[#1C1917]">
                        M-Pesa, Orange Money &amp; Airtel Money
                      </h2>
                    </div>
                    <Smartphone
                      size={20}
                      aria-hidden="true"
                      className="text-[#C35100] shrink-0 mt-1"
                    />
                  </div>

                  <p className="text-[14px] text-[#57534E] leading-[1.55]">
                    Copiez le numéro correspondant à votre opérateur puis confirmez le nom du
                    bénéficiaire avant de valider votre envoi.
                  </p>

                  <div className="space-y-3">
                    {MOBILE_MONEY_ACCOUNTS.map((acc) => (
                      <CopyRow
                        key={acc.id}
                        id={acc.id}
                        label={`${acc.operator} · ${acc.beneficiary}`}
                        displayValue={acc.displayValue}
                        copyValue={acc.copyValue}
                        copiedId={copiedId}
                        failedId={failedId}
                        onCopy={handleCopy}
                      />
                    ))}
                  </div>
                </article>

                {/* International Transfer Card (Western Union / MoneyGram) */}
                <article
                  id="transfert-international"
                  className="scroll-mt-24 rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-7 space-y-5"
                >
                  <div className="pb-4 border-b border-[#ECE7DF] flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                        Transfert international
                      </span>
                      <h2 className="text-[1.25rem] font-bold text-[#1C1917]">
                        {INTERNATIONAL_TRANSFER.services}
                      </h2>
                    </div>
                    <Globe size={20} aria-hidden="true" className="text-[#C35100] shrink-0 mt-1" />
                  </div>

                  <p className="text-[14px] text-[#57534E] leading-[1.55]">
                    Pour un envoi depuis l'étranger vers {INTERNATIONAL_TRANSFER.destination},
                    libellez le transfert au nom du bénéficiaire ci-dessous puis transmettez la
                    référence de retrait au secrétariat.
                  </p>

                  <CopyRow
                    id={INTERNATIONAL_TRANSFER.id}
                    label="Bénéficiaire"
                    displayValue={INTERNATIONAL_TRANSFER.beneficiary}
                    copyValue={INTERNATIONAL_TRANSFER.beneficiary}
                    mono={false}
                    copiedId={copiedId}
                    failedId={failedId}
                    onCopy={handleCopy}
                  />
                </article>
              </div>

              {/* Right: Bank Transfer (Equity BCDC) */}
              <div className="lg:col-span-6 space-y-6">
                <article
                  id="virement-bancaire"
                  className="scroll-mt-24 rounded-xl border border-[#E6E0D6] bg-white p-5 sm:p-7 space-y-5"
                >
                  <div className="pb-4 border-b border-[#ECE7DF] flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] px-2.5 py-0.5 text-[12px] font-semibold text-[#9A3412]">
                        Virement local &amp; international
                      </span>
                      <h2 className="text-[1.25rem] font-bold text-[#1C1917]">EQUITY BCDC</h2>
                    </div>
                    <Banknote
                      size={20}
                      aria-hidden="true"
                      className="text-[#C35100] shrink-0 mt-1"
                    />
                  </div>

                  <p className="text-[14px] text-[#57534E] leading-[1.55]">
                    Choisissez le compte correspondant à la devise de votre don (USD, CDF ou EUR).
                    Pensez à indiquer le motif dans le libellé du virement (ex. Dîme, Offrande,
                    Actions sociales).
                  </p>

                  <div className="space-y-3">
                    {BANK_ACCOUNTS.map((item) => (
                      <CopyRow
                        key={item.id}
                        id={item.id}
                        label={item.label}
                        displayValue={item.displayValue}
                        copyValue={item.copyValue}
                        mono={item.mono}
                        copiedId={copiedId}
                        failedId={failedId}
                        onCopy={handleCopy}
                      />
                    ))}
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Don en nature (white surface) */}
        <section
          id="don-en-nature"
          className="scroll-mt-24 py-12 sm:py-16 bg-white border-y border-[#E6E0D6]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="space-y-2">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                    Offrande matérielle
                  </p>
                  <h2 className="text-[1.5rem] sm:text-[1.875rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                    Faire un don en nature
                  </h2>
                </div>

                <p className="text-[1rem] text-[#44403C] leading-[1.65] max-w-[54ch]">
                  Vivres, équipements, instruments ou matériel utile à la mission : vos dons en
                  nature participent concrètement à la vie de la communauté et aux actions sociales
                  de l'église.
                </p>

                <div className="flex items-start gap-2.5 text-[14px] text-[#57534E]">
                  <MapPin size={16} aria-hidden="true" className="text-[#C35100] shrink-0 mt-0.5" />
                  <span>Dépôt au {DEFAULT_PLACE}</span>
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <Link
                    href="/contact"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  >
                    <span>Contacter le secrétariat pour un dépôt</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link
                    href="/rendez-vous"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  >
                    Prendre un rendez-vous
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="aspect-[4/5] max-w-sm mx-auto w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
                  <img
                    src="/hospitalite-mdt.webp"
                    alt="Accueil et solidarité à Phila Maison de Témoignages"
                    width={864}
                    height={1080}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. FAQ (warm neutral #F8F6F2) */}
        <section className="py-12 sm:py-16">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="space-y-1.5 pb-5 border-b border-[#E3DDD3]">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                Questions fréquentes
              </p>
              <h2 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                Foire aux questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, index) => {
                const isOpen = activeFaq === index
                const panelId = `donation-faq-panel-${index}`
                const buttonId = `donation-faq-btn-${index}`

                return (
                  <div
                    key={faq.q}
                    className={`rounded-xl border bg-white transition-colors ${
                      isOpen ? 'border-[#C35100]/55' : 'border-[#E6E0D6]'
                    }`}
                  >
                    <h3>
                      <button
                        type="button"
                        id={buttonId}
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => setActiveFaq(isOpen ? null : index)}
                        className="w-full min-h-[52px] px-5 py-4 text-left flex items-center justify-between gap-4 rounded-xl cursor-pointer hover:bg-[#FAF8F5] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                      >
                        <span className="text-[15px] font-semibold text-[#1C1917] leading-snug">
                          {faq.q}
                        </span>
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={`shrink-0 text-[#57534E] transition-transform duration-200 motion-reduce:transition-none ${
                            isOpen ? 'rotate-180 text-[#9A3412]' : ''
                          }`}
                        />
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      hidden={!isOpen}
                      className="px-5 pb-5 pt-0 text-[14px] text-[#44403C] leading-[1.65]"
                    >
                      {faq.a}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
