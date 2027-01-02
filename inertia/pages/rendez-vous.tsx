import { Head, Link, useForm } from '@inertiajs/react'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Phone,
  PhoneCall,
  ShieldCheck,
  Video,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { formatFrenchDate } from '~/utils/media'

/* ── Types globaux reCAPTCHA ─────────────────────────────────────── */
declare global {
  interface Window {
    grecaptcha: {
      render: (container: HTMLElement | string, params: object) => number
      reset: (widgetId?: number) => void
      getResponse: (widgetId?: number) => string
      execute: (widgetId?: number) => void
    }
    onRecaptchaLoad: () => void
  }
}

interface RendezVousProps {
  recaptchaSiteKey?: string
  todayIso?: string
}

interface SubmittedSummary {
  firstName: string
  reason: string
  formatLabel: string
  appointmentDate: string
  appointmentTime: string
  hasEmail: boolean
}

const DEFAULT_PLACE = "Temple de l'Église — Av. Zoao n°25, Matonge, Kinshasa"

const FORMAT_OPTIONS = [
  {
    value: 'presentiel',
    label: 'Présentiel',
    description: 'Au Temple, Matonge',
    icon: Building2,
  },
  {
    value: 'enligne',
    label: 'Appel vidéo',
    description: 'À distance en visio',
    icon: Video,
  },
  {
    value: 'enligne_vocal',
    label: 'Appel vocal',
    description: 'Par téléphone ou WhatsApp',
    icon: PhoneCall,
  },
] as const

const MOTIF_OPTIONS = [
  'Prière et Soutien spirituel',
  'Conseils pastoraux',
  'Délivrance et Accompagnement',
] as const

const FIELD_ID_MAP: Record<string, string> = {
  lastName: 'rdv-nom',
  firstName: 'rdv-prenom',
  phone: 'rdv-telephone',
  email: 'rdv-email',
  reason: 'rdv-motif',
  format: 'rdv-format-presentiel',
  appointmentDate: 'rdv-jour',
  appointmentTime: 'rdv-heure',
  recaptchaToken: 'rdv-recaptcha-widget',
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]">
      <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
      <span>{message}</span>
    </p>
  )
}

function getInputClassName(hasError?: string) {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2.5 text-[15px] text-[#1C1917] placeholder:text-[#57534E] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#B91C1C] bg-[#FEF2F2] focus:border-[#B91C1C] focus-visible:ring-[#B91C1C]/30'
      : 'border-[#D6CEC2] bg-[#FAF8F5] focus:bg-white focus:border-[#C35100] focus-visible:ring-[#C35100]/30'
  }`
}

export default function RendezVous({ recaptchaSiteKey = '', todayIso = '' }: RendezVousProps) {
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [recaptchaLoadError, setRecaptchaLoadError] = useState<string | null>(null)
  const [motif, setMotif] = useState('')
  const [autreMotif, setAutreMotif] = useState('')

  const recaptchaContainerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<number | null>(null)

  const { data, setData, post, processing, errors, reset, clearErrors, setError } = useForm({
    lastName: '',
    firstName: '',
    phone: '',
    email: '',
    reason: '',
    format: '',
    appointmentDate: '',
    appointmentTime: '',
    recaptchaToken: '',
  })

  const setDataRef = useRef(setData)
  const clearErrorsRef = useRef(clearErrors)
  setDataRef.current = setData
  clearErrorsRef.current = clearErrors

  const isSubmitted = submittedSummary !== null

  /* ── Chargement résilient du widget reCAPTCHA ── */
  const renderWidget = useCallback(() => {
    if (
      !recaptchaContainerRef.current ||
      !recaptchaSiteKey ||
      widgetIdRef.current !== null ||
      typeof window.grecaptcha?.render !== 'function'
    ) {
      return
    }
    try {
      widgetIdRef.current = window.grecaptcha.render(recaptchaContainerRef.current, {
        'sitekey': recaptchaSiteKey,
        'theme': 'light',
        'size': 'normal',
        'callback': (token: string) => {
          setDataRef.current('recaptchaToken', token)
          setRecaptchaLoadError(null)
          clearErrorsRef.current('recaptchaToken')
        },
        'expired-callback': () => {
          setDataRef.current('recaptchaToken', '')
        },
        'error-callback': () => {
          setDataRef.current('recaptchaToken', '')
          setRecaptchaLoadError(
            'La vérification anti-robot a échoué. Rechargez la page et réessayez.'
          )
        },
      })
    } catch {
      setRecaptchaLoadError(
        'Impossible de charger la vérification anti-robot. Réessayez plus tard.'
      )
    }
  }, [recaptchaSiteKey])

  useEffect(() => {
    if (isSubmitted || !recaptchaSiteKey) return
    if (widgetIdRef.current !== null) return

    if (typeof window.grecaptcha?.render === 'function') {
      renderWidget()
      return
    }

    const grecaptchaWithReady = window.grecaptcha as
      | { ready?: (cb: () => void) => void }
      | undefined
    if (typeof grecaptchaWithReady?.ready === 'function') {
      grecaptchaWithReady.ready(renderWidget)
      return
    }

    window.onRecaptchaLoad = renderWidget
    const existing = document.querySelector<HTMLScriptElement>('script[src*="recaptcha"]')
    const onExistingLoad = () => {
      const api = window.grecaptcha as
        | { ready?: (cb: () => void) => void; render?: unknown }
        | undefined
      if (typeof api?.render === 'function') {
        renderWidget()
      } else if (typeof api?.ready === 'function') {
        api.ready(renderWidget)
      }
    }

    if (existing) {
      existing.addEventListener('load', onExistingLoad)
    } else {
      const script = document.createElement('script')
      script.src = 'https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoad&render=explicit'
      script.async = true
      script.defer = true
      script.onerror = () => {
        script.remove()
        setRecaptchaLoadError(
          "Le module anti-robot n'a pas pu se charger. Désactivez votre bloqueur ou réessayez."
        )
      }
      document.head.appendChild(script)
    }

    return () => {
      existing?.removeEventListener('load', onExistingLoad)
      delete (window as unknown as { onRecaptchaLoad?: () => void }).onRecaptchaLoad
    }
  }, [isSubmitted, recaptchaSiteKey, renderWidget])

  const handleMotifChange = (value: string) => {
    setMotif(value)
    if (value === 'autre') {
      setData('reason', autreMotif)
    } else {
      setData('reason', value)
    }
  }

  const handleAutreMotifChange = (value: string) => {
    setAutreMotif(value)
    if (motif === 'autre') {
      setData('reason', value)
    }
  }

  const resetRecaptcha = () => {
    if (recaptchaSiteKey && widgetIdRef.current !== null) {
      try {
        window.grecaptcha?.reset(widgetIdRef.current)
      } catch {
        // Ignore widget reset errors if reCAPTCHA is unavailable
      }
    }
    setData('recaptchaToken', '')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setServerError(null)

    if (recaptchaSiteKey && !data.recaptchaToken) {
      setError(
        'recaptchaToken',
        'Veuillez cocher la case « Je ne suis pas un robot » avant de soumettre.'
      )
      document
        .getElementById('rdv-recaptcha-widget')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const currentSummary: SubmittedSummary = {
      firstName: data.firstName.trim(),
      reason: data.reason.trim(),
      formatLabel: FORMAT_OPTIONS.find((opt) => opt.value === data.format)?.label || 'Présentiel',
      appointmentDate: data.appointmentDate,
      appointmentTime: data.appointmentTime,
      hasEmail: Boolean(data.email.trim()),
    }

    post('/rendez-vous', {
      preserveScroll: true,
      onSuccess: (page) => {
        const flash = (page.props as { flash?: { error?: string; success?: string } }).flash
        if (flash?.error) {
          setServerError(flash.error)
          resetRecaptcha()
          return
        }
        setSubmittedSummary(currentSummary)
        reset()
        setMotif('')
        setAutreMotif('')
        widgetIdRef.current = null
      },
      onError: (validationErrors) => {
        if (validationErrors.recaptchaToken) {
          resetRecaptcha()
        }
        const firstField = Object.keys(validationErrors)[0]
        const targetId =
          firstField === 'reason' && motif === 'autre'
            ? 'rdv-autre-motif'
            : FIELD_ID_MAP[firstField]
        if (targetId) {
          const el = document.getElementById(targetId)
          el?.focus()
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      },
    })
  }

  const errorCount = Object.keys(errors).length

  return (
    <>
      <Head title="Rendez-vous Pastoral — Phila MDT">
        <meta
          name="description"
          content="Prenez rendez-vous avec votre pasteur à Phila Maison de Témoignages (Kinshasa) pour un entretien pastoral, un accompagnement spirituel ou un temps de prière."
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
                  Accompagnement pastoral
                </span>
              </div>

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(2rem, 1.4rem + 2.2vw, 3rem)' }}
              >
                Prendre un rendez-vous pastoral
              </h1>

              <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.6] max-w-[54ch]">
                Notre pasteur est disponible pour vous écouter, vous conseiller et prier avec vous.
                Indiquez vos coordonnées et le créneau souhaité : le secrétariat vous recontactera
                pour confirmer la rencontre.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Main 2-Column Content (warm neutral #F8F6F2) */}
        <section className="py-10 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Form Card */}
              <div className="lg:col-span-8">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-4 sm:p-8 lg:p-10">
                  {submittedSummary ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className="py-6 sm:py-10 text-center max-w-lg mx-auto space-y-6"
                    >
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
                        <CheckCircle2 size={28} strokeWidth={1.75} aria-hidden="true" />
                      </div>

                      <div className="space-y-2">
                        <h2 className="text-[1.5rem] font-bold text-[#1C1917] leading-tight">
                          Demande enregistrée
                        </h2>
                        <p className="text-[15px] text-[#44403C] leading-[1.6]">
                          Merci{submittedSummary.firstName ? ` ${submittedSummary.firstName}` : ''}.
                          Votre demande de rendez-vous pastoral a bien été transmise au secrétariat.
                          {submittedSummary.hasEmail
                            ? ' Un accusé de réception vient de vous être envoyé par e-mail.'
                            : ' Nous vous contacterons très prochainement par téléphone.'}
                        </p>
                      </div>

                      <dl className="rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] p-4 sm:p-5 text-left grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Date souhaitée
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#1C1917] tabular-nums">
                            {formatFrenchDate(submittedSummary.appointmentDate, 'long')}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Heure (Kinshasa)
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#1C1917] tabular-nums">
                            {submittedSummary.appointmentTime}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Format
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#1C1917]">
                            {submittedSummary.formatLabel}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                            Motif
                          </dt>
                          <dd className="mt-0.5 font-semibold text-[#1C1917] break-words">
                            {submittedSummary.reason}
                          </dd>
                        </div>
                      </dl>

                      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSubmittedSummary(null)}
                          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                        >
                          Faire une autre demande
                        </button>
                        <Link
                          href="/agenda"
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                        >
                          <span>Voir l'agenda des cultes</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
                      <div className="pb-5 border-b border-[#ECE7DF] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                        <h2 className="text-[1.25rem] font-bold text-[#1C1917]">
                          Formulaire de demande
                        </h2>
                        <p className="text-[13px] text-[#57534E]">
                          Les champs marqués d'un{' '}
                          <span aria-hidden="true" className="text-[#9A3412] font-semibold">
                            *
                          </span>{' '}
                          sont obligatoires.
                        </p>
                      </div>

                      {/* Server flash error */}
                      {serverError && (
                        <div
                          role="alert"
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-start gap-3 text-[#991B1B]"
                        >
                          <AlertCircle size={18} aria-hidden="true" className="shrink-0 mt-0.5" />
                          <p className="text-[14px] font-medium leading-snug">{serverError}</p>
                        </div>
                      )}

                      {/* Validation error summary */}
                      {errorCount > 0 && (
                        <div
                          role="alert"
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-start gap-3 text-[#991B1B]"
                        >
                          <AlertCircle size={18} aria-hidden="true" className="shrink-0 mt-0.5" />
                          <p className="text-[14px] font-medium leading-snug">
                            Veuillez vérifier les champs indiqués ci-dessous avant de soumettre
                            votre demande.
                          </p>
                        </div>
                      )}

                      {/* ── Étape 01 : Coordonnées ── */}
                      <fieldset className="space-y-5">
                        <legend className="flex items-center gap-2.5 text-[15px] font-bold text-[#1C1917]">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                            01
                          </span>
                          <span>Vos coordonnées</span>
                        </legend>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                          <div>
                            <label
                              htmlFor="rdv-nom"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              Nom{' '}
                              <span aria-hidden="true" className="text-[#9A3412]">
                                *
                              </span>
                            </label>
                            <input
                              type="text"
                              id="rdv-nom"
                              name="lastName"
                              required
                              autoComplete="family-name"
                              value={data.lastName}
                              onChange={(e) => setData('lastName', e.target.value)}
                              aria-invalid={Boolean(errors.lastName)}
                              aria-describedby={errors.lastName ? 'err-lastName' : undefined}
                              placeholder="Votre nom…"
                              className={getInputClassName(errors.lastName)}
                            />
                            <FieldError id="err-lastName" message={errors.lastName} />
                          </div>

                          <div>
                            <label
                              htmlFor="rdv-prenom"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              Prénom{' '}
                              <span aria-hidden="true" className="text-[#9A3412]">
                                *
                              </span>
                            </label>
                            <input
                              type="text"
                              id="rdv-prenom"
                              name="firstName"
                              required
                              autoComplete="given-name"
                              value={data.firstName}
                              onChange={(e) => setData('firstName', e.target.value)}
                              aria-invalid={Boolean(errors.firstName)}
                              aria-describedby={errors.firstName ? 'err-firstName' : undefined}
                              placeholder="Votre prénom…"
                              className={getInputClassName(errors.firstName)}
                            />
                            <FieldError id="err-firstName" message={errors.firstName} />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                          <div>
                            <label
                              htmlFor="rdv-telephone"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              Téléphone{' '}
                              <span aria-hidden="true" className="text-[#9A3412]">
                                *
                              </span>
                            </label>
                            <input
                              type="tel"
                              id="rdv-telephone"
                              name="phone"
                              inputMode="tel"
                              required
                              autoComplete="tel"
                              value={data.phone}
                              onChange={(e) => setData('phone', e.target.value)}
                              aria-invalid={Boolean(errors.phone)}
                              aria-describedby={errors.phone ? 'err-phone' : undefined}
                              placeholder="+243 81 000 0000…"
                              className={getInputClassName(errors.phone)}
                            />
                            <FieldError id="err-phone" message={errors.phone} />
                          </div>

                          <div>
                            <label
                              htmlFor="rdv-email"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              E-mail{' '}
                              <span className="font-normal text-[13px] text-[#57534E]">
                                (optionnel)
                              </span>
                            </label>
                            <input
                              type="email"
                              id="rdv-email"
                              name="email"
                              autoComplete="email"
                              spellCheck={false}
                              value={data.email}
                              onChange={(e) => setData('email', e.target.value)}
                              aria-invalid={Boolean(errors.email)}
                              aria-describedby={errors.email ? 'err-email' : 'hint-email'}
                              placeholder="prenom.nom@exemple.com…"
                              className={getInputClassName(errors.email)}
                            />
                            {!errors.email && (
                              <p id="hint-email" className="mt-1 text-[13px] text-[#57534E]">
                                Pour recevoir l'accusé de réception par e-mail.
                              </p>
                            )}
                            <FieldError id="err-email" message={errors.email} />
                          </div>
                        </div>
                      </fieldset>

                      {/* ── Étape 02 : Objet & Format ── */}
                      <fieldset className="space-y-5 pt-6 border-t border-[#ECE7DF]">
                        <legend className="flex items-center gap-2.5 text-[15px] font-bold text-[#1C1917]">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                            02
                          </span>
                          <span>Objet &amp; format de la rencontre</span>
                        </legend>

                        <div>
                          <label
                            htmlFor="rdv-motif"
                            className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                          >
                            Motif du rendez-vous{' '}
                            <span aria-hidden="true" className="text-[#9A3412]">
                              *
                            </span>
                          </label>
                          <div className="relative">
                            <select
                              id="rdv-motif"
                              name="motif"
                              required
                              value={motif}
                              onChange={(e) => handleMotifChange(e.target.value)}
                              aria-invalid={Boolean(errors.reason)}
                              aria-describedby={errors.reason ? 'err-reason' : undefined}
                              className={`${getInputClassName(errors.reason)} appearance-none pr-10 cursor-pointer [color-scheme:light]`}
                            >
                              <option value="">Sélectionnez un motif</option>
                              {MOTIF_OPTIONS.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                              <option value="autre">Autre motif</option>
                            </select>
                            <ChevronDown
                              size={18}
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />
                          </div>

                          {motif === 'autre' && (
                            <div className="mt-3">
                              <label
                                htmlFor="rdv-autre-motif"
                                className="block text-[13px] font-semibold text-[#1C1917] mb-1.5"
                              >
                                Précisez votre motif{' '}
                                <span aria-hidden="true" className="text-[#9A3412]">
                                  *
                                </span>
                              </label>
                              <input
                                type="text"
                                id="rdv-autre-motif"
                                name="autreMotif"
                                required
                                value={autreMotif}
                                onChange={(e) => handleAutreMotifChange(e.target.value)}
                                aria-invalid={Boolean(errors.reason)}
                                aria-describedby={errors.reason ? 'err-reason' : undefined}
                                placeholder="Ex. préparation au mariage, suivi personnel…"
                                className={getInputClassName(errors.reason)}
                              />
                            </div>
                          )}

                          <FieldError id="err-reason" message={errors.reason} />
                        </div>

                        <div>
                          <span
                            id="rdv-format-label"
                            className="block text-[14px] font-semibold text-[#1C1917] mb-2"
                          >
                            Format souhaité{' '}
                            <span aria-hidden="true" className="text-[#9A3412]">
                              *
                            </span>
                          </span>
                          <div
                            role="radiogroup"
                            aria-labelledby="rdv-format-label"
                            aria-invalid={Boolean(errors.format)}
                            aria-describedby={errors.format ? 'err-format' : undefined}
                            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                          >
                            {FORMAT_OPTIONS.map((opt) => {
                              const Icon = opt.icon
                              const isSelected = data.format === opt.value
                              return (
                                <label
                                  key={opt.value}
                                  className={`relative flex items-start gap-3 min-h-[44px] rounded-lg border p-3.5 cursor-pointer transition-colors touch-manipulation focus-within:ring-2 focus-within:ring-[#C35100] focus-within:ring-offset-2 ${
                                    isSelected
                                      ? 'border-[#C35100] bg-[#FDF3EC]'
                                      : 'border-[#D6CEC2] bg-[#FAF8F5] hover:border-[#C35100]/60'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    id={`rdv-format-${opt.value}`}
                                    name="format"
                                    value={opt.value}
                                    checked={isSelected}
                                    onChange={(e) => setData('format', e.target.value)}
                                    required
                                    className="sr-only"
                                  />
                                  <span
                                    aria-hidden="true"
                                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                                      isSelected
                                        ? 'border-[#C35100] bg-[#C35100] text-white'
                                        : 'border-[#E6E0D6] bg-white text-[#9A3412]'
                                    }`}
                                  >
                                    <Icon size={16} strokeWidth={1.85} />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="block text-[14px] font-semibold text-[#1C1917] leading-snug">
                                      {opt.label}
                                    </span>
                                    <span className="block text-[13px] text-[#57534E] leading-snug mt-0.5">
                                      {opt.description}
                                    </span>
                                  </span>
                                </label>
                              )
                            })}
                          </div>
                          <FieldError id="err-format" message={errors.format} />
                        </div>
                      </fieldset>

                      {/* ── Étape 03 : Créneau souhaité ── */}
                      <fieldset className="space-y-5 pt-6 border-t border-[#ECE7DF]">
                        <legend className="flex items-center gap-2.5 text-[15px] font-bold text-[#1C1917]">
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                            03
                          </span>
                          <span>Créneau souhaité</span>
                        </legend>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                          <div>
                            <label
                              htmlFor="rdv-jour"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              Jour souhaité{' '}
                              <span aria-hidden="true" className="text-[#9A3412]">
                                *
                              </span>
                            </label>
                            <input
                              type="date"
                              id="rdv-jour"
                              name="appointmentDate"
                              required
                              min={todayIso || undefined}
                              value={data.appointmentDate}
                              onChange={(e) => setData('appointmentDate', e.target.value)}
                              aria-invalid={Boolean(errors.appointmentDate)}
                              aria-describedby={
                                errors.appointmentDate
                                  ? 'err-appointmentDate'
                                  : data.appointmentDate
                                    ? 'hint-date'
                                    : undefined
                              }
                              className={`${getInputClassName(errors.appointmentDate)} tabular-nums [color-scheme:light]`}
                            />
                            {data.appointmentDate && !errors.appointmentDate && (
                              <p id="hint-date" className="mt-1.5 text-[13px] text-[#57534E]">
                                Date choisie :{' '}
                                <span className="font-semibold text-[#1C1917]">
                                  {formatFrenchDate(data.appointmentDate, 'long')}
                                </span>
                              </p>
                            )}
                            <FieldError id="err-appointmentDate" message={errors.appointmentDate} />
                          </div>

                          <div>
                            <label
                              htmlFor="rdv-heure"
                              className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                            >
                              Heure souhaitée{' '}
                              <span aria-hidden="true" className="text-[#9A3412]">
                                *
                              </span>
                            </label>
                            <input
                              type="time"
                              id="rdv-heure"
                              name="appointmentTime"
                              required
                              value={data.appointmentTime}
                              onChange={(e) => setData('appointmentTime', e.target.value)}
                              aria-invalid={Boolean(errors.appointmentTime)}
                              aria-describedby={
                                errors.appointmentTime ? 'err-appointmentTime' : 'hint-time'
                              }
                              className={`${getInputClassName(errors.appointmentTime)} tabular-nums [color-scheme:light]`}
                            />
                            {!errors.appointmentTime && (
                              <p id="hint-time" className="mt-1.5 text-[13px] text-[#57534E]">
                                Heure locale de Kinshasa (GMT+1).
                              </p>
                            )}
                            <FieldError id="err-appointmentTime" message={errors.appointmentTime} />
                          </div>
                        </div>
                      </fieldset>

                      {/* ── Widget reCAPTCHA résilient ── */}
                      {recaptchaSiteKey && (
                        <div className="pt-2 space-y-2">
                          <div className="overflow-x-auto">
                            <div
                              ref={recaptchaContainerRef}
                              id="rdv-recaptcha-widget"
                              className="inline-block max-[360px]:scale-[0.94] origin-left"
                            />
                          </div>

                          <FieldError id="err-recaptcha" message={errors.recaptchaToken} />
                          {recaptchaLoadError && !errors.recaptchaToken && (
                            <p
                              role="alert"
                              className="flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]"
                            >
                              <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
                              <span>{recaptchaLoadError}</span>
                            </p>
                          )}

                          {!data.recaptchaToken &&
                            !errors.recaptchaToken &&
                            !recaptchaLoadError && (
                              <p className="flex items-center gap-1.5 text-[13px] text-[#57534E]">
                                <ShieldCheck size={14} aria-hidden="true" className="shrink-0" />
                                <span>
                                  Cochez la case ci-dessus pour confirmer que vous n'êtes pas un
                                  robot.
                                </span>
                              </p>
                            )}
                        </div>
                      )}

                      {/* ── Bouton de soumission ── */}
                      <div className="pt-2 space-y-3">
                        <button
                          type="submit"
                          id="rdv-submit"
                          disabled={processing}
                          className="w-full min-h-[48px] px-6 rounded-lg bg-[#C35100] text-white text-[15px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                        >
                          {processing && (
                            <Loader2 size={16} aria-hidden="true" className="animate-spin" />
                          )}
                          <span>
                            {processing ? 'Envoi en cours…' : 'Envoyer la demande de rendez-vous'}
                          </span>
                        </button>

                        <p className="flex items-center justify-center gap-1.5 text-[13px] text-[#57534E]">
                          <Lock size={13} aria-hidden="true" className="shrink-0" />
                          <span>Vos informations restent strictement confidentielles.</span>
                        </p>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Right Column: Practical Guide & Links */}
              <aside className="lg:col-span-4 space-y-6">
                {/* How it works */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-5">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">
                    Comment se déroule la demande
                  </h2>

                  <ol className="space-y-4 text-[14px] text-[#44403C] leading-[1.55]">
                    <li className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                        1
                      </span>
                      <span>
                        Vous proposez un motif, un format et un créneau qui vous convient.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                        2
                      </span>
                      <span>
                        Le secrétariat vérifie les disponibilités pastorales et vous recontacte pour
                        confirmer la date et l'heure.
                      </span>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#EED2BE] bg-[#FDF3EC] text-[12px] font-bold text-[#9A3412] tabular-nums">
                        3
                      </span>
                      <span>
                        L'entretien a lieu au Temple ou à distance (appel vidéo ou vocal) selon
                        votre choix.
                      </span>
                    </li>
                  </ol>
                </div>

                {/* Location & Timezone */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-4">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">Repères pratiques</h2>

                  <dl className="space-y-4 text-[14px]">
                    <div className="flex items-start gap-3">
                      <MapPin
                        size={16}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Entretien en présentiel
                        </dt>
                        <dd className="mt-0.5 text-[#1C1917] font-medium leading-snug">
                          {DEFAULT_PLACE}
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Clock
                        size={16}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Fuseau horaire
                        </dt>
                        <dd className="mt-0.5 text-[#1C1917] font-medium tabular-nums">
                          Afrique / Kinshasa (GMT+1)
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone
                        size={16}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Besoin urgent
                        </dt>
                        <dd className="mt-0.5 text-[#44403C] leading-snug">
                          Vous pouvez aussi nous écrire via la{' '}
                          <Link
                            href="/contact"
                            className="font-semibold text-[#9A3412] underline underline-offset-4 hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-sm"
                          >
                            page Contact
                          </Link>
                          .
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                {/* Useful cross-links */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-3">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">Voir aussi</h2>
                  <nav aria-label="Liens utiles" className="divide-y divide-[#ECE7DF]">
                    <Link
                      href="/agenda"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} aria-hidden="true" className="text-[#C35100]" />
                        <span>Agenda des cultes</span>
                      </span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/evenements"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Événements à venir</span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/intercession-priere"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Déposer une requête de prière</span>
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
