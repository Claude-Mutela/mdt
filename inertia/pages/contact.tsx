import { Head, Link, useForm } from '@inertiajs/react'
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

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

interface ContactProps {
  recaptchaSiteKey?: string
}

interface SubmittedMessage {
  name: string
  email: string
  subject: string
}

const SUBJECT_OPTIONS = ["Demande d'information", 'Sujet de prière', 'Témoignage', 'Autre'] as const

const WEEKLY_SCHEDULE = [
  { day: 'Dimanche', title: 'Culte dominical', hours: '08h00 – 10h00' },
  { day: 'Mardi', title: 'Mardi Malakisi (Enseignement)', hours: '17h30 – 19h30' },
  { day: 'Jeudi', title: 'Jeudi Etoko (Prière)', hours: '17h30 – 19h30' },
] as const

const FIELD_ID_MAP: Record<string, string> = {
  name: 'contact-name',
  email: 'contact-email',
  subject: 'contact-subject',
  message: 'contact-message',
  recaptchaToken: 'contact-recaptcha-widget',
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

export default function Contact({ recaptchaSiteKey = '' }: ContactProps) {
  const [submittedMessage, setSubmittedMessage] = useState<SubmittedMessage | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [recaptchaLoadError, setRecaptchaLoadError] = useState<string | null>(null)

  const recaptchaContainerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<number | null>(null)

  const { data, setData, post, processing, errors, reset, clearErrors, setError } = useForm({
    name: '',
    email: '',
    subject: "Demande d'information",
    message: '',
    recaptchaToken: '',
  })

  const setDataRef = useRef(setData)
  const clearErrorsRef = useRef(clearErrors)
  setDataRef.current = setData
  clearErrorsRef.current = clearErrors

  const isSubmitted = submittedMessage !== null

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
        "Veuillez cocher la case « Je ne suis pas un robot » avant d'envoyer."
      )
      const widgetEl = document.getElementById('contact-recaptcha-widget')
      widgetEl?.focus()
      widgetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const summary: SubmittedMessage = {
      name: data.name.trim(),
      email: data.email.trim(),
      subject: data.subject,
    }

    post('/contact', {
      preserveScroll: true,
      onSuccess: (page) => {
        const flash = (page.props as { flash?: { error?: string; success?: string } }).flash
        if (flash?.error) {
          setServerError(flash.error)
          resetRecaptcha()
          return
        }
        setSubmittedMessage(summary)
        reset()
        widgetIdRef.current = null
      },
      onError: (validationErrors) => {
        if (validationErrors.recaptchaToken) {
          resetRecaptcha()
        }
        const firstField = Object.keys(validationErrors)[0]
        const targetId = FIELD_ID_MAP[firstField]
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
      <Head title="Contactez-nous — Phila MDT">
        <meta
          name="description"
          content="Une question, un témoignage ou une demande d'information ? Contactez l'équipe de Phila Maison de Témoignages (Matonge, Kinshasa)."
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
                  Nous écrire
                </span>
              </div>

              <h1
                className="font-bold text-[#1C1917] leading-[1.1] tracking-[-0.025em] text-balance"
                style={{ fontSize: 'clamp(2rem, 1.4rem + 2.2vw, 3rem)' }}
              >
                Contactez-nous
              </h1>

              <p className="text-[1rem] sm:text-[1.0625rem] text-[#44403C] leading-[1.6] max-w-[54ch]">
                Une question sur nos cultes, un témoignage à partager ou une demande d'information ?
                Écrivez-nous ci-dessous ou rejoignez-nous directement au Temple à Matonge.
              </p>
            </div>
          </div>
        </section>

        {/* 2. Form & Coordinates (warm neutral #F8F6F2) */}
        <section className="py-10 sm:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left column: Contact Form */}
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-4 sm:p-8 lg:p-10">
                  {submittedMessage ? (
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
                          Message envoyé
                        </h2>
                        <p className="text-[15px] text-[#44403C] leading-[1.6]">
                          Merci{submittedMessage.name ? ` ${submittedMessage.name}` : ''}. Votre
                          message a bien été transmis à l'équipe de Phila MDT. Nous vous répondrons
                          à l'adresse{' '}
                          <span className="font-semibold text-[#1C1917]">
                            {submittedMessage.email}
                          </span>{' '}
                          dans les meilleurs délais.
                        </p>
                      </div>

                      <dl className="rounded-lg border border-[#ECE7DF] bg-[#FAF8F5] p-4 text-left text-[14px]">
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Objet envoyé
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#1C1917]">
                          {submittedMessage.subject}
                        </dd>
                      </dl>

                      <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSubmittedMessage(null)}
                          className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#C35100] text-white text-[14px] font-semibold hover:bg-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                        >
                          Envoyer un autre message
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
                    <form
                      id="contact-form"
                      onSubmit={handleSubmit}
                      className="space-y-6"
                      noValidate
                    >
                      <div className="pb-5 border-b border-[#ECE7DF] flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                        <h2 className="text-[1.25rem] font-bold text-[#1C1917]">
                          Envoyer un message
                        </h2>
                        <p className="text-[13px] text-[#57534E]">
                          Tous les champs sont obligatoires.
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
                            Veuillez corriger les champs indiqués ci-dessous avant d'envoyer.
                          </p>
                        </div>
                      )}

                      {/* Nom complet & E-mail */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        <div>
                          <label
                            htmlFor="contact-name"
                            className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                          >
                            Nom complet{' '}
                            <span aria-hidden="true" className="text-[#9A3412]">
                              *
                            </span>
                          </label>
                          <input
                            id="contact-name"
                            name="name"
                            type="text"
                            required
                            maxLength={100}
                            autoComplete="name"
                            placeholder="Votre nom et prénom…"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            aria-invalid={Boolean(errors.name)}
                            aria-describedby={errors.name ? 'contact-name-error' : undefined}
                            className={getInputClassName(errors.name)}
                          />
                          <FieldError id="contact-name-error" message={errors.name} />
                        </div>

                        <div>
                          <label
                            htmlFor="contact-email"
                            className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                          >
                            Adresse e-mail{' '}
                            <span aria-hidden="true" className="text-[#9A3412]">
                              *
                            </span>
                          </label>
                          <input
                            id="contact-email"
                            name="email"
                            type="email"
                            required
                            maxLength={150}
                            autoComplete="email"
                            spellCheck={false}
                            placeholder="prenom.nom@exemple.com…"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            aria-invalid={Boolean(errors.email)}
                            aria-describedby={errors.email ? 'contact-email-error' : undefined}
                            className={getInputClassName(errors.email)}
                          />
                          <FieldError id="contact-email-error" message={errors.email} />
                        </div>
                      </div>

                      {/* Objet */}
                      <div>
                        <label
                          htmlFor="contact-subject"
                          className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                        >
                          Objet{' '}
                          <span aria-hidden="true" className="text-[#9A3412]">
                            *
                          </span>
                        </label>
                        <div className="relative">
                          <select
                            id="contact-subject"
                            name="subject"
                            required
                            value={data.subject}
                            onChange={(e) => setData('subject', e.target.value)}
                            aria-invalid={Boolean(errors.subject)}
                            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                            className={`${getInputClassName(errors.subject)} appearance-none pr-10 cursor-pointer [color-scheme:light]`}
                          >
                            {SUBJECT_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            size={18}
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                          />
                        </div>
                        <FieldError id="contact-subject-error" message={errors.subject} />
                      </div>

                      {/* Message */}
                      <div>
                        <label
                          htmlFor="contact-message"
                          className="block text-[14px] font-semibold text-[#1C1917] mb-1.5"
                        >
                          Message{' '}
                          <span aria-hidden="true" className="text-[#9A3412]">
                            *
                          </span>
                        </label>
                        <textarea
                          id="contact-message"
                          name="message"
                          required
                          rows={6}
                          maxLength={2000}
                          placeholder="Comment pouvons-nous vous aider ?…"
                          value={data.message}
                          onChange={(e) => setData('message', e.target.value)}
                          aria-invalid={Boolean(errors.message)}
                          aria-describedby={
                            errors.message ? 'contact-message-error' : 'contact-message-hint'
                          }
                          className={`${getInputClassName(errors.message)} min-h-[150px] resize-y`}
                        />
                        <div className="mt-1.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            {errors.message ? (
                              <FieldError id="contact-message-error" message={errors.message} />
                            ) : (
                              <p id="contact-message-hint" className="text-[13px] text-[#57534E]">
                                Minimum 10 caractères.
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-[13px] tabular-nums shrink-0 ${
                              data.message.length > 1800
                                ? 'font-semibold text-[#B91C1C]'
                                : 'text-[#57534E]'
                            }`}
                          >
                            {data.message.length} / 2000
                          </span>
                        </div>
                      </div>

                      {/* Widget reCAPTCHA résilient */}
                      {recaptchaSiteKey && (
                        <div className="pt-1 space-y-2">
                          <div className="overflow-x-auto">
                            <div
                              ref={recaptchaContainerRef}
                              id="contact-recaptcha-widget"
                              tabIndex={-1}
                              className="inline-block max-[360px]:scale-[0.94] origin-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                            />
                          </div>

                          <FieldError
                            id="contact-recaptcha-error"
                            message={errors.recaptchaToken}
                          />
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

                      {/* Bouton d'envoi */}
                      <div className="pt-2 space-y-3">
                        <button
                          type="submit"
                          id="contact-submit"
                          disabled={processing}
                          className="w-full sm:w-auto min-h-[48px] px-7 rounded-lg bg-[#C35100] text-white text-[15px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                        >
                          {processing ? (
                            <>
                              <Loader2
                                size={16}
                                aria-hidden="true"
                                className="animate-spin motion-reduce:animate-none"
                              />
                              <span>Envoi en cours…</span>
                            </>
                          ) : (
                            <>
                              <span>Envoyer le message</span>
                              <Send size={15} aria-hidden="true" />
                            </>
                          )}
                        </button>

                        <p className="flex items-center gap-1.5 text-[13px] text-[#57534E]">
                          <Lock size={13} aria-hidden="true" className="shrink-0" />
                          <span>Vos coordonnées ne sont utilisées que pour vous répondre.</span>
                        </p>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Right column: Coordinates, Schedule & Quick Links */}
              <aside className="lg:col-span-5 space-y-6">
                {/* Coordonnées directes */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-5">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">Nos coordonnées</h2>

                  <dl className="space-y-4 text-[14px]">
                    <div className="flex items-start gap-3">
                      <MapPin
                        size={16}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          Adresse
                        </dt>
                        <dd className="mt-0.5 text-[#1C1917] font-medium leading-snug">
                          Temple de l'Église — Av. Zoao n°25, Q/ Matonge 1, Blvd Sendwe (Entrée
                          hôtel Sendwe), Kinshasa, RD Congo · BP 6270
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
                          Téléphone
                        </dt>
                        <dd className="mt-0.5">
                          <a
                            href="tel:+243999951032"
                            className="inline-flex items-center min-h-[44px] -my-2 font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-sm"
                          >
                            +243 999 951 032
                          </a>
                        </dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail
                        size={16}
                        aria-hidden="true"
                        className="text-[#C35100] shrink-0 mt-0.5"
                      />
                      <div>
                        <dt className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#57534E]">
                          E-mail
                        </dt>
                        <dd className="mt-0.5">
                          <a
                            href="mailto:contact@philamdt.church"
                            className="inline-flex items-center min-h-[44px] -my-2 font-semibold text-[#9A3412] hover:text-[#1C1917] underline underline-offset-4 transition-colors break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-sm"
                          >
                            contact@philamdt.church
                          </a>
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                {/* Horaires des cultes */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[1.0625rem] font-bold text-[#1C1917] flex items-center gap-2">
                      <Clock size={16} aria-hidden="true" className="text-[#C35100]" />
                      <span>Horaires des cultes</span>
                    </h2>
                    <span className="text-[12px] font-medium text-[#57534E] tabular-nums">
                      Kinshasa · GMT+1
                    </span>
                  </div>

                  <ul className="divide-y divide-[#ECE7DF]">
                    {WEEKLY_SCHEDULE.map((item) => (
                      <li
                        key={item.day}
                        className="py-3 first:pt-1 last:pb-0 flex items-baseline justify-between gap-3 text-[14px]"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-[#1C1917]">{item.day}</span>
                          <span className="block text-[13px] text-[#57534E]">{item.title}</span>
                        </div>
                        <span className="font-semibold text-[#1C1917] tabular-nums whitespace-nowrap shrink-0">
                          {item.hours}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Accès rapides */}
                <div className="rounded-xl border border-[#E6E0D6] bg-white p-6 space-y-3">
                  <h2 className="text-[1.0625rem] font-bold text-[#1C1917]">Besoin spécifique ?</h2>
                  <nav aria-label="Accès rapides" className="divide-y divide-[#ECE7DF]">
                    <Link
                      href="/rendez-vous"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Prendre un rendez-vous pastoral</span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/intercession-priere"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span>Déposer une requête de prière</span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                    <Link
                      href="/agenda"
                      className="flex items-center justify-between min-h-[44px] py-2 text-[14px] font-semibold text-[#1C1917] hover:text-[#9A3412] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
                    >
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} aria-hidden="true" className="text-[#C35100]" />
                        <span>Voir l'agenda complet</span>
                      </span>
                      <ArrowRight size={15} aria-hidden="true" className="text-[#57534E]" />
                    </Link>
                  </nav>
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* 3. Map Section (white surface, clean header CTA outside iframe) */}
        <section className="py-12 sm:py-16 bg-white border-t border-[#E6E0D6]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#ECE7DF]">
              <div className="space-y-1.5">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Localisation
                </p>
                <h2 className="text-[1.5rem] sm:text-[1.75rem] font-bold text-[#1C1917] leading-[1.2] tracking-[-0.015em]">
                  Nous trouver à Matonge
                </h2>
                <p className="text-[15px] text-[#57534E]">
                  Av. Zoao n°25, Q/ Matonge 1, Blvd Sendwe — Kinshasa, RD Congo.
                </p>
              </div>

              <a
                href="https://maps.google.com/maps?q=Phila+Maison+de+Temoignages,+Kinshasa"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 self-start sm:self-auto min-h-[44px] px-4 rounded-lg border border-[#D6CEC2] bg-white text-[#1C1917] text-[14px] font-semibold hover:border-[#C35100] hover:text-[#9A3412] transition-colors whitespace-nowrap touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
              >
                <span>Ouvrir dans Google Maps</span>
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>

            <div className="relative aspect-[4/3] sm:aspect-auto sm:h-[400px] w-full overflow-hidden rounded-xl border border-[#E6E0D6] bg-[#EAE4DA]">
              <iframe
                src="https://maps.google.com/maps?q=Phila%20Maison%20de%20Temoignages,%20Kinshasa&t=&z=16&ie=UTF8&iwloc=&output=embed"
                className="absolute inset-0 w-full h-full border-0"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Carte Google Maps — Phila Maison de Témoignages, Matonge, Kinshasa"
              />
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
