import { useEffect, useId, useRef, useState } from 'react'
import { AlertCircle, Check, Eye, EyeOff, Info, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import AdminModal from './AdminModal'

interface User {
  id: number
  fullName: string
  firstname?: string
  lastname?: string
  email: string
  role: string
  initials: string
}

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  user?: User | null
}

function getFieldClassName(hasError?: string) {
  return `w-full min-h-[44px] rounded-lg border px-3.5 py-2 text-[14px] text-[#F4F4F5] placeholder:text-[#8B93A7] bg-[#0F1115] transition-colors focus-visible:outline-none focus-visible:ring-2 ${
    hasError
      ? 'border-[#F87171] focus-visible:ring-[#F87171]/40'
      : 'border-[#2E3442] focus:border-[#E06514] focus-visible:ring-[#E06514]/40'
  }`
}

function deriveNameParts(user?: User | null): { first: string; last: string } {
  if (!user) return { first: '', last: '' }
  if (user.firstname || user.lastname) {
    return { first: user.firstname || '', last: user.lastname || '' }
  }
  const parts = (user.fullName || '').trim().split(/\s+/).filter(Boolean)
  return { first: parts[0] || '', last: parts.slice(1).join(' ') }
}

export default function SettingsModal({ isOpen, onClose, user }: SettingsModalProps) {
  const uid = useId()
  const formId = `${uid}-form`
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const initialNames = deriveNameParts(user)
  const [firstname, setFirstname] = useState(initialNames.first)
  const [lastname, setLastname] = useState(initialNames.last)
  const [email, setEmail] = useState(user?.email || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!isOpen) {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current)
        submitTimerRef.current = null
      }
      setProcessing(false)
      return
    }

    const parts = deriveNameParts(user)
    setFirstname(parts.first)
    setLastname(parts.last)
    setEmail(user?.email || '')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setErrors({})

    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current)
        submitTimerRef.current = null
      }
    }
  }, [isOpen, user?.firstname, user?.lastname, user?.fullName, user?.email])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrors({})

    const newErrors: Record<string, string> = {}
    if (!firstname.trim()) newErrors.firstname = 'Le prénom est obligatoire.'
    if (!lastname.trim()) newErrors.lastname = 'Le nom est obligatoire.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = "L'adresse e-mail doit être valide."
    }

    if (password) {
      if (password.length < 6) {
        newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères.'
      }
      if (password !== confirmPassword) {
        newErrors.confirmPassword = 'Les mots de passe ne correspondent pas.'
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      const firstKey = Object.keys(newErrors)[0]
      document.getElementById(`${uid}-${firstKey}`)?.focus()
      return
    }

    setProcessing(true)
    submitTimerRef.current = setTimeout(() => {
      submitTimerRef.current = null
      setProcessing(false)
      toast.info(
        'Modification du profil non synchronisée côté serveur : passez par Utilisateurs pour persister un changement.'
      )
      onClose()
      setPassword('')
      setConfirmPassword('')
    }, 300)
  }

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title="Paramètres du profil"
      subtitle="Consultez vos informations de compte."
      size="sm"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-lg border border-[#2E3442] bg-[#161920] text-[13px] font-medium text-[#D4D4D8] hover:border-[#4B5563] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514]"
          >
            Annuler
          </button>
          <button
            type="submit"
            form={formId}
            disabled={processing}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#C35100] text-white text-[13px] font-semibold hover:bg-[#9A3412] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151B]"
          >
            {processing ? (
              <>
                <Loader2
                  size={15}
                  aria-hidden="true"
                  className="animate-spin motion-reduce:animate-none"
                />
                <span>Enregistrement…</span>
              </>
            ) : (
              <>
                <Check size={15} aria-hidden="true" />
                <span>Enregistrer</span>
              </>
            )}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="rounded-lg border border-[#2E3442] bg-[#0F1115] p-3 flex items-start gap-2.5 text-[12px] text-[#B5BCCB]">
          <Info size={15} aria-hidden="true" className="text-[#FDBA74] shrink-0 mt-0.5" />
          <p className="leading-snug">
            Aperçu de votre compte connecté. Pour modifier durablement un accès ou un mot de passe,
            utilisez le module Utilisateurs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor={`${uid}-firstname`}
              className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
            >
              Prénom
            </label>
            <input
              id={`${uid}-firstname`}
              name="firstname"
              type="text"
              autoComplete="given-name"
              value={firstname}
              onChange={(e) => setFirstname(e.target.value)}
              aria-invalid={Boolean(errors.firstname)}
              aria-describedby={errors.firstname ? `${uid}-firstname-err` : undefined}
              placeholder="Votre prénom…"
              className={getFieldClassName(errors.firstname)}
              required
            />
            {errors.firstname && (
              <p
                id={`${uid}-firstname-err`}
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{errors.firstname}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${uid}-lastname`}
              className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
            >
              Nom
            </label>
            <input
              id={`${uid}-lastname`}
              name="lastname"
              type="text"
              autoComplete="family-name"
              value={lastname}
              onChange={(e) => setLastname(e.target.value)}
              aria-invalid={Boolean(errors.lastname)}
              aria-describedby={errors.lastname ? `${uid}-lastname-err` : undefined}
              placeholder="Votre nom…"
              className={getFieldClassName(errors.lastname)}
              required
            />
            {errors.lastname && (
              <p
                id={`${uid}-lastname-err`}
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{errors.lastname}</span>
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${uid}-email`}
            className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
          >
            Adresse e-mail
          </label>
          <input
            id={`${uid}-email`}
            name="email"
            type="email"
            autoComplete="email"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${uid}-email-err` : undefined}
            placeholder="prenom.nom@philamdt.church…"
            className={getFieldClassName(errors.email)}
            required
          />
          {errors.email && (
            <p
              id={`${uid}-email-err`}
              role="alert"
              className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
            >
              <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#222732] space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label
                htmlFor={`${uid}-password`}
                className="block text-[13px] font-medium text-[#D4D4D8]"
              >
                Nouveau mot de passe
              </label>
              <span className="text-[12px] text-[#A1A1AA]">Optionnel</span>
            </div>
            <div className="relative">
              <input
                id={`${uid}-password`}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                spellCheck={false}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? `${uid}-password-err` : undefined}
                placeholder="Laisser vide si inchangé…"
                className={`${getFieldClassName(errors.password)} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Afficher le mot de passe"
                aria-pressed={showPassword}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-[#A1A1AA] hover:text-white cursor-pointer transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E06514] focus-visible:ring-inset"
              >
                {showPassword ? (
                  <EyeOff size={17} aria-hidden="true" />
                ) : (
                  <Eye size={17} aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p
                id={`${uid}-password-err`}
                role="alert"
                className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
              >
                <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                <span>{errors.password}</span>
              </p>
            )}
          </div>

          {password && (
            <div>
              <label
                htmlFor={`${uid}-confirmPassword`}
                className="block text-[13px] font-medium text-[#D4D4D8] mb-1.5"
              >
                Confirmer le mot de passe
              </label>
              <input
                id={`${uid}-confirmPassword`}
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                spellCheck={false}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(errors.confirmPassword)}
                aria-describedby={errors.confirmPassword ? `${uid}-confirmPassword-err` : undefined}
                placeholder="Confirmez le nouveau mot de passe…"
                className={getFieldClassName(errors.confirmPassword)}
                required
              />
              {errors.confirmPassword && (
                <p
                  id={`${uid}-confirmPassword-err`}
                  role="alert"
                  className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-[#FCA5A5]"
                >
                  <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                  <span>{errors.confirmPassword}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </form>
    </AdminModal>
  )
}
