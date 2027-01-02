import { Head, Link, useForm, usePage } from '@inertiajs/react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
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

interface LoginProps {
  recaptchaSiteKey?: string
}

interface SharedAuthPageProps {
  flash?: {
    success?: string
    error?: string
  }
  [key: string]: unknown
}

const FIELD_ID_MAP: Record<string, string> = {
  email: 'login-email',
  password: 'login-password',
  recaptchaToken: 'login-recaptcha-widget',
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]"
    >
      <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
      <span>{message}</span>
    </p>
  )
}

function getInputClassName(hasError?: string) {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2.5 text-[15px] text-[#1C1917] placeholder:text-[#57534E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
    hasError
      ? 'border-[#B91C1C] bg-[#FEF2F2] focus:border-[#B91C1C] focus-visible:ring-[#B91C1C]'
      : 'border-[#D6CEC2] bg-[#FAF8F5] focus:bg-white focus:border-[#C35100] focus-visible:ring-[#C35100]'
  }`
}

export default function Login({ recaptchaSiteKey = '' }: LoginProps) {
  const { props } = usePage<SharedAuthPageProps>()
  const flashSuccess = props.flash?.success
  const flashError = props.flash?.error

  const [showPassword, setShowPassword] = useState(false)
  const [recaptchaLoadError, setRecaptchaLoadError] = useState<string | null>(null)
  const recaptchaContainerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<number | null>(null)

  const { data, setData, post, processing, errors, clearErrors, setError } = useForm({
    email: '',
    password: '',
    remember: false,
    recaptchaToken: '',
  } as {
    email: string
    password: string
    remember: boolean
    recaptchaToken: string
    auth?: string
  })

  const setDataRef = useRef(setData)
  const clearErrorsRef = useRef(clearErrors)
  setDataRef.current = setData
  clearErrorsRef.current = clearErrors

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
    if (!recaptchaSiteKey || widgetIdRef.current !== null) return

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
    const onExistingError = () => {
      setRecaptchaLoadError(
        "Le module anti-robot n'a pas pu se charger. Désactivez votre bloqueur ou réessayez."
      )
    }

    if (existing) {
      existing.addEventListener('load', onExistingLoad)
      existing.addEventListener('error', onExistingError)
    } else {
      const script = document.createElement('script')
      script.src = 'https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoad&render=explicit'
      script.async = true
      script.defer = true
      script.onerror = () => {
        script.remove()
        onExistingError()
      }
      document.head.appendChild(script)
    }

    return () => {
      existing?.removeEventListener('load', onExistingLoad)
      existing?.removeEventListener('error', onExistingError)
      delete (window as unknown as { onRecaptchaLoad?: () => void }).onRecaptchaLoad
    }
  }, [recaptchaSiteKey, renderWidget])

  const resetRecaptcha = () => {
    if (recaptchaSiteKey && widgetIdRef.current !== null) {
      try {
        window.grecaptcha?.reset(widgetIdRef.current)
      } catch {
        // Ignore reset error when reCAPTCHA is unavailable
      }
    }
    setData('recaptchaToken', '')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    clearErrors()

    const trimmedEmail = data.email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('email', 'Veuillez saisir une adresse e-mail valide.')
      document.getElementById('login-email')?.focus()
      return
    }

    if (!data.password) {
      setError('password', 'Veuillez saisir votre mot de passe.')
      document.getElementById('login-password')?.focus()
      return
    }

    if (recaptchaSiteKey && !data.recaptchaToken) {
      setError(
        'recaptchaToken',
        'Veuillez cocher la case « Je ne suis pas un robot » avant de vous connecter.'
      )
      document.getElementById('login-recaptcha-widget')?.focus()
      return
    }

    post('/login', {
      preserveScroll: true,
      onSuccess: (page) => {
        const flash = (page.props as SharedAuthPageProps).flash
        if (flash?.error) {
          resetRecaptcha()
        }
      },
      onError: (validationErrors) => {
        resetRecaptcha()
        const firstField = Object.keys(validationErrors).find((key) => key in FIELD_ID_MAP)
        if (firstField) {
          document.getElementById(FIELD_ID_MAP[firstField])?.focus()
        }
      },
    })
  }

  const globalError = errors.auth || flashError

  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1C1917] flex items-center justify-center px-4 py-4 sm:py-6">
      <Head title="Connexion — Phila MDT">
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <div className="w-full max-w-[880px] rounded-xl border border-[#E6E0D6] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Bloc 1 : Logo & présentation */}
        <header className="lg:col-span-5 bg-[#FAF8F5] border-b lg:border-b-0 lg:border-r border-[#E6E0D6] p-4 sm:p-6 lg:p-8 flex flex-col justify-between gap-4 lg:gap-6">
          <div className="flex items-center gap-3.5 lg:block lg:space-y-5">
            <Link
              href="/"
              aria-label="Phila MDT — Retour à l'accueil"
              className="inline-flex shrink-0 items-center justify-center rounded-xl p-1 hover:opacity-80 transition-opacity touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
            >
              <img
                src="/log-phila-mdt.webp"
                alt=""
                width={52}
                height={52}
                fetchPriority="high"
                className="h-11 w-11 lg:h-14 lg:w-14 object-contain"
              />
            </Link>

            <div className="space-y-1 lg:space-y-2.5 min-w-0">
              <div className="hidden lg:flex items-center gap-2.5">
                <span className="h-px w-6 bg-[#C35100]" aria-hidden="true" />
                <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#9A3412]">
                  Espace administration
                </span>
              </div>

              <h1 className="text-[1.375rem] sm:text-[1.625rem] lg:text-[2rem] font-bold text-[#1C1917] leading-[1.15] tracking-[-0.02em]">
                Connexion
              </h1>

              <p className="text-[13px] lg:text-[14px] text-[#57534E] leading-[1.55]">
                Accédez à la gestion des cultes, médias, événements et membres de Phila Maison de
                Témoignages.
              </p>
            </div>
          </div>

          <div className="hidden lg:flex flex-col items-start gap-2 pt-4 border-t border-[#E6E0D6]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] text-[14px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Retour au site</span>
            </Link>
            <p className="text-[12px] text-[#57534E] tabular-nums">
              &copy; {new Date().getFullYear()} Phila MDT · Tous droits réservés
            </p>
          </div>
        </header>

        {/* Bloc 2 : Formulaire de connexion */}
        <section
          aria-label="Formulaire de connexion"
          className="lg:col-span-7 p-4 sm:p-6 lg:p-8 flex flex-col justify-center space-y-4"
        >
          {/* Flash Success Banner */}
          {flashSuccess && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] p-3 flex items-start gap-2.5 text-[#166534]"
            >
              <CheckCircle2 size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
              <p className="min-w-0 break-words text-[13px] font-medium leading-snug">
                {flashSuccess}
              </p>
            </div>
          )}

          {/* Global Auth / Flash Error Banner */}
          {globalError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 flex items-start gap-2.5 text-[#991B1B]"
            >
              <AlertCircle size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
              <p className="min-w-0 break-words text-[13px] font-medium leading-snug">
                {globalError}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Email */}
            <div>
              <label
                htmlFor="login-email"
                className="block text-[14px] font-semibold text-[#1C1917] mb-1"
              >
                Adresse e-mail
              </label>
              <input
                type="email"
                id="login-email"
                name="email"
                required
                autoComplete="email"
                spellCheck={false}
                value={data.email}
                onChange={(e) => {
                  setData('email', e.target.value)
                  if (errors.email) clearErrors('email')
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                placeholder="prenom.nom@philamdt.church…"
                className={getInputClassName(errors.email)}
              />
              <FieldError id="login-email-error" message={errors.email} />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="login-password"
                className="block text-[14px] font-semibold text-[#1C1917] mb-1"
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="login-password"
                  name="password"
                  required
                  autoComplete="current-password"
                  value={data.password}
                  onChange={(e) => {
                    setData('password', e.target.value)
                    if (errors.password) clearErrors('password')
                  }}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                  placeholder="••••••••"
                  className={`${getInputClassName(errors.password)} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Afficher le mot de passe"
                  aria-pressed={showPassword}
                  className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#57534E] hover:text-[#1C1917] cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-inset"
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
              <FieldError id="login-password-error" message={errors.password} />
            </div>

            {/* Remember me */}
            <div>
              <label
                htmlFor="login-remember"
                className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer select-none touch-manipulation"
              >
                <input
                  id="login-remember"
                  name="remember"
                  type="checkbox"
                  checked={data.remember}
                  onChange={(e) => setData('remember', e.target.checked)}
                  className="h-4 w-4 rounded border-[#D6CEC2] accent-[#C35100] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                />
                <span className="text-[14px] text-[#44403C]">Se souvenir de moi</span>
              </label>
            </div>

            {/* reCAPTCHA Widget (resilient, light theme, zero 375px clipping) */}
            {recaptchaSiteKey && (
              <div className="space-y-1.5">
                <div className="overflow-x-auto p-1 -m-1">
                  <div
                    ref={recaptchaContainerRef}
                    id="login-recaptcha-widget"
                    role="group"
                    aria-label="Vérification anti-robot"
                    aria-invalid={Boolean(errors.recaptchaToken)}
                    aria-describedby={errors.recaptchaToken ? 'login-recaptcha-error' : undefined}
                    tabIndex={-1}
                    className="inline-block max-[360px]:scale-[0.94] origin-left rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
                  />
                </div>

                <FieldError id="login-recaptcha-error" message={errors.recaptchaToken} />

                {recaptchaLoadError && !errors.recaptchaToken && (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-[#B91C1C]"
                  >
                    <AlertCircle size={14} aria-hidden="true" className="shrink-0" />
                    <span>{recaptchaLoadError}</span>
                  </p>
                )}

                {!data.recaptchaToken && !errors.recaptchaToken && !recaptchaLoadError && (
                  <p className="flex items-center gap-1.5 text-[13px] text-[#57534E]">
                    <ShieldCheck size={14} aria-hidden="true" className="shrink-0" />
                    <span>Cochez la case ci-dessus pour confirmer la connexion.</span>
                  </p>
                )}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              id="login-submit"
              disabled={processing}
              className="w-full min-h-[46px] px-5 rounded-lg bg-[#C35100] text-white text-[15px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors inline-flex items-center justify-center gap-2 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2"
            >
              {processing ? (
                <>
                  <Loader2
                    size={17}
                    aria-hidden="true"
                    className="animate-spin motion-reduce:animate-none"
                  />
                  <span>Connexion en cours…</span>
                </>
              ) : (
                <>
                  <span>Se connecter</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Compact Mobile Footer */}
          <footer className="flex lg:hidden items-center justify-between gap-3 pt-2 border-t border-[#ECE7DF] text-[13px]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-semibold text-[#9A3412] hover:text-[#1C1917] transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C35100] focus-visible:ring-offset-2 rounded-md"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Retour au site</span>
            </Link>
            <span className="text-[#57534E] tabular-nums">
              &copy; {new Date().getFullYear()} Phila MDT
            </span>
          </footer>
        </section>
      </div>
    </main>
  )
}
