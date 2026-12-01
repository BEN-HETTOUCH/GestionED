import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Folder,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  User,
  Sun,
  Moon,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "L'adresse email est requise")
    .email("Format d'adresse email invalide"),
  password: z
    .string()
    .min(1, 'Le mot de passe est requis'),
})

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [serverError, setServerError] = useState('')
  const { login } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'super@ged.ma',
      password: 'password',
    },
  })

  const currentEmail = watch('email')

  const onSubmit = async (data) => {
    setServerError('')
    try {
      await login(data.email, data.password)
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(
        err?.message || 'Identifiants incorrects ou compte inactif.'
      )
    }
  }

  const fillCredentials = (email) => {
    setValue('email', email, { shouldValidate: true })
    setValue('password', 'password', { shouldValidate: true })
    setServerError('')
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col lg:flex-row font-sans selection:bg-[#4CC2A5] selection:text-[#08201B] antialiased">
      {/* ────────────────────────────────────────────────────────
          PANNEAU GAUCHE : Exactement conforme à la capture d'écran
         ──────────────────────────────────────────────────────── */}
      <div className="relative w-full lg:w-1/2 h-full bg-[#082821] flex flex-col justify-between p-8 sm:p-10 lg:p-12 overflow-hidden text-white border-r border-black/10 select-none">
        
        {/* Grille d'arrière-plan très subtile */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />

        {/* 1. Logo en haut à gauche : Dossier blanc + GED + Pill Entreprise v2.0 */}
        <div className="relative z-10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {/* Dossier blanc géométrique fidèle */}
            <div className="relative flex items-center justify-center text-white">
              <Folder className="h-9 w-9 fill-white stroke-none drop-shadow-sm" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-3.5 h-1 bg-[#082821] rounded-full translate-y-[-1px] opacity-95" />
              </div>
            </div>

            <span className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-sm">
              GED
            </span>

            <span className="text-xs font-normal px-3 py-0.5 rounded-full border border-white/30 text-white/90 bg-white/5 backdrop-blur-xs ml-1 shadow-xs">
              Entreprise v2.0
            </span>
          </div>
        </div>

        {/* 2. Centre : 3 feuilles de document superposées et inclinées exactement comme sur l'image */}
        <div className="relative z-10 flex-1 my-auto flex items-center justify-center min-h-0 py-4">
          <div className="relative w-[340px] h-[380px] flex items-center justify-center">
            
            {/* Feuille 3 (Arrière gauche) : inclinée d'environ -7deg */}
            <div
              className="absolute w-[80%] h-[90%] rounded-xs bg-[#F0EBE1] shadow-md border border-black/5 -rotate-[7deg] -translate-x-4 translate-y-1"
              style={{ transformOrigin: 'bottom center' }}
            />

            {/* Feuille 2 (Arrière droite) : inclinée d'environ 6deg */}
            <div
              className="absolute w-[80%] h-[90%] rounded-xs bg-[#E8E1D2] shadow-sm border border-black/5 rotate-[6.5deg] translate-x-4 translate-y-2"
              style={{ transformOrigin: 'bottom center' }}
            />

            {/* Feuille 1 (Feuille principale avant) : inclinée légèrement à 1.5deg */}
            <div 
              className="relative w-[82%] h-[92%] bg-[#FAF8F3] rounded-xs p-6 shadow-[0_16px_36px_rgba(0,0,0,0.35)] border border-[#E2DBCB] flex flex-col justify-between z-10 rotate-[1.5deg]"
              style={{ transformOrigin: 'bottom center' }}
            >
              {/* En-tête du document */}
              <div className="space-y-3.5">
                <div className="border-b border-black/15 pb-2">
                  <span className="font-heading text-[11px] font-bold tracking-wider text-black/90 uppercase">
                    CONTRAT CADRE • RÉF-2026-084
                  </span>
                </div>

                {/* Lignes grises du document */}
                <div className="space-y-2.5 pt-1">
                  <div className="h-1.5 w-1/3 bg-black/25 rounded-full" />
                  <div className="h-1.5 w-2/3 bg-black/20 rounded-full" />
                  <div className="h-1.5 w-1/2 bg-black/20 rounded-full" />
                  <div className="h-1.5 w-5/6 bg-black/15 rounded-full" />
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="h-1.5 w-full bg-black/15 rounded-full" />
                  <div className="h-1.5 w-11/12 bg-black/15 rounded-full" />
                  <div className="h-1.5 w-4/5 bg-black/15 rounded-full" />
                </div>
              </div>

              {/* Lignes du bas et tampon rouge */}
              <div className="relative pt-4">
                <div className="space-y-1.5">
                  <div className="h-1.5 w-2/5 bg-black/20 rounded-full" />
                  <div className="h-1.5 w-1/3 bg-black/15 rounded-full" />
                </div>

                {/* Tampon rouge APPROUVÉ ISO 27001 : incliné -6deg */}
                <div
                  className="absolute right-4 bottom-1 border-2 border-[#b53c29] text-[#b53c29] -rotate-6 font-bold uppercase text-xs px-3 py-1.5 rounded-xs tracking-wider shadow-xs text-center select-none"
                  style={{ backgroundColor: 'rgba(181, 60, 41, 0.04)' }}
                >
                  <div className="leading-tight text-[11px] font-black">APPROUVÉ</div>
                  <div className="text-[8px] font-bold tracking-widest mt-0.5">• ISO 27001 •</div>
                </div>
              </div>
            </div>

            {/* Pilule gauche : Version 2.4 • Officielle */}
            {/* Positionnée à gauche, chevauchant le bord du document */}
            <div className="absolute -left-7 top-[30%] z-20 px-4 py-2 rounded-xl bg-[#FAF8F3] text-[#192722] border border-[#DDD6C6] text-xs font-normal shadow-[0_8px_20px_rgba(0,0,0,0.18)] flex items-center gap-1.5 whitespace-nowrap">
              <span>Version 2.4</span>
              <span className="opacity-40">•</span>
              <span className="font-semibold text-black">Officielle</span>
            </div>

            {/* Pilule droite : Accès chiffré par département */}
            {/* Positionnée en bas à droite, chevauchant légèrement le haut du tampon */}
            <div className="absolute right-1 bottom-[13%] z-20 px-4 py-2 rounded-xl bg-[#FAF8F3] text-[#192722] border border-[#DDD6C6] text-xs font-normal shadow-[0_8px_20px_rgba(0,0,0,0.18)] flex items-center gap-1.5 whitespace-nowrap">
              <span>Accès chiffré par département</span>
            </div>
          </div>
        </div>

        {/* 3. Footer du panneau gauche : Typographie sérif + sous-titre + mentions ISO */}
        <div className="relative z-10 shrink-0 pt-2">
          <h1 
            className="text-3xl lg:text-[34px] font-serif text-white tracking-normal leading-tight font-normal"
            style={{ fontFamily: '"Georgia", "Playfair Display", serif' }}
          >
            L'archivage documentaire précis et souverain.
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-white/70 max-w-lg font-light leading-relaxed">
            Veuillez saisir vos identifiants pour arcchentrer vos accéder à vos documents.
          </p>

          <div className="mt-6 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/50">
            <span>Plateforme GED conforme ISO 27001</span>
            <span>© 2026 GED Inc.</span>
          </div>
        </div>
      </div>

      {/* ────────────────────────────────────────────────────────
          PANNEAU DROIT : Formulaire de connexion
         ──────────────────────────────────────────────────────── */}
      <div className={`relative w-full lg:w-1/2 h-full flex flex-col justify-center items-center p-6 sm:p-8 lg:p-10 select-none transition-colors duration-200 ${
        dark ? 'bg-[#0c1411]' : 'bg-[#f5f2e9]'
      }`}>
        
        {/* Toggle Thème (Soleil / Lune) en haut à droite */}
        <div className="absolute top-6 right-6 z-20">
          <button
            type="button"
            onClick={toggle}
            className={`flex items-center gap-1.5 p-1 px-2 rounded-full border transition-all cursor-pointer shadow-sm ${
              dark 
                ? 'border-white/15 bg-[#17221e] text-white/70' 
                : 'border-[#d8d0bd] bg-[#ece7dc] text-[#55635c]'
            }`}
            aria-label="Changer de thème"
          >
            <Sun className={`w-3.5 h-3.5 ${!dark ? 'text-amber-500 fill-amber-500' : 'opacity-40'}`} />
            <Moon className={`w-3.5 h-3.5 ${dark ? 'text-teal-300 fill-teal-300' : 'opacity-40'}`} />
          </button>
        </div>

        <div className="w-full max-w-[440px] flex flex-col items-center my-auto">
          {/* Carte du Formulaire */}
          <div className={`w-full rounded-2xl p-8 sm:p-9 border shadow-xl transition-colors duration-200 ${
            dark 
              ? 'bg-[#111b17] border-[#1d2b24] shadow-black/40' 
              : 'bg-[#fcfaf5] border-[#e2dbcd] shadow-stone-300/40'
          }`}>
            
            {/* Badge pilule : AUTHENTIFICATION SÉCURISÉE */}
            <div className="flex justify-center mb-4">
              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                dark
                  ? 'bg-[#182721] text-[#69c4a7] border-[#23362e]'
                  : 'bg-[#ede7dc] text-[#33423b] border-[#ddd6c7]'
              }`}>
                <Lock className={`w-3 h-3 ${dark ? 'text-[#52b899]' : 'text-[#20362e]'}`} />
                <span>AUTHENTIFICATION SÉCURISÉE</span>
              </div>
            </div>

            {/* Titre & Sous-titre */}
            <div className="text-center mb-6">
              <h2
                className={`text-2xl sm:text-[28px] font-serif tracking-tight leading-tight ${
                  dark ? 'text-[#f2f6f4]' : 'text-[#182620]'
                }`}
                style={{ fontFamily: '"Georgia", "Playfair Display", serif' }}
              >
                Bienvenue sur votre espace
              </h2>
              <p className={`mt-1.5 text-xs ${dark ? 'text-[#8a9d94]' : 'text-[#617068]'}`}>
                Veuillez saisir vos identifiants pour accéder à vos documents.
              </p>
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && (
                <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-snug">{serverError}</span>
                </div>
              )}

              {/* Champ Email */}
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className={`block text-[10px] font-bold tracking-wider uppercase ${
                    dark ? 'text-[#81968d]' : 'text-[#4e5e56]'
                  }`}
                >
                  ADRESSE EMAIL PROFESSIONNELLE
                </label>
                <div className="relative">
                  <div className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                    dark ? 'text-[#687f75]' : 'text-[#809188]'
                  }`}>
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="super@ged.ma"
                    {...register('email')}
                    className={`w-full rounded-xl border pl-10 pr-3.5 py-2.5 text-xs sm:text-sm transition-all focus:outline-none ${
                      dark
                        ? 'bg-[#192621] text-[#f2f6f4] placeholder-[#5d7369] border-[#263730] focus:border-[#4ec4a2]'
                        : 'bg-[#f7f5ee] text-[#182620] placeholder-[#9ea8a2] border-[#cfc8b8] focus:border-[#0b453a]'
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-[11px] text-rose-500 font-medium">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Champ Mot de passe */}
              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className={`block text-[10px] font-bold tracking-wider uppercase ${
                    dark ? 'text-[#81968d]' : 'text-[#4e5e56]'
                  }`}
                >
                  MOT DE PASSE
                </label>
                <div className="relative">
                  <div className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                    dark ? 'text-[#687f75]' : 'text-[#809188]'
                  }`}>
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...register('password')}
                    className={`w-full rounded-xl border pl-10 pr-10 py-2.5 text-xs sm:text-sm transition-all focus:outline-none ${
                      dark
                        ? 'bg-[#192621] text-[#f2f6f4] placeholder-[#5d7369] border-[#263730] focus:border-[#4ec4a2]'
                        : 'bg-[#f7f5ee] text-[#182620] placeholder-[#9ea8a2] border-[#cfc8b8] focus:border-[#0b453a]'
                    }`}
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 transition-colors ${
                      dark ? 'text-[#687f75] hover:text-white' : 'text-[#809188] hover:text-black'
                    }`}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[11px] text-rose-500 font-medium">
                    {errors.password.message}
                  </p>
                )}
              </div>

              {/* Se souvenir de moi + Mot de passe oublié ? */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <label className={`flex items-center gap-2 cursor-pointer select-none ${
                  dark ? 'text-[#7d9389]' : 'text-[#617068]'
                }`}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className={`w-4 h-4 rounded-xs cursor-pointer ${
                      dark 
                        ? 'border-[#263730] bg-[#192621] text-[#4ec4a2]' 
                        : 'border-[#cfc8b8] bg-[#f7f5ee] text-[#0b453a]'
                    }`}
                  />
                  <span>Se souvenir de moi</span>
                </label>
                <a
                  href="#forgot"
                  onClick={(e) => e.preventDefault()}
                  className={`transition-colors ${
                    dark ? 'text-[#7d9389] hover:text-white' : 'text-[#617068] hover:text-black'
                  }`}
                >
                  Mot de passe oublié ?
                </a>
              </div>

              {/* Bouton Se connecter */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm cursor-pointer disabled:opacity-60 transition-all shadow-md mt-2 ${
                  dark
                    ? 'bg-[#4ec4a2] text-[#081e17] hover:bg-[#43b292]'
                    : 'bg-[#0b453a] text-[#faf7ed] hover:bg-[#08352d]'
                }`}
              >
                {isSubmitting ? (
                  <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Section Comptes de démonstration (1 CLIC) */}
          <div className="w-full max-w-[440px] mt-6">
            <div className="flex items-center justify-center gap-3 mb-2.5">
              <div className={`h-[1px] flex-1 ${dark ? 'bg-[#1c2a23]' : 'bg-[#ded7c8]'}`} />
              <p className={`text-[9px] font-bold uppercase tracking-wider text-center ${
                dark ? 'text-[#637a70]' : 'text-[#7e8d85]'
              }`}>
                COMPTES DE DÉMONSTRATION (1 CLIC)
              </p>
              <div className={`h-[1px] flex-1 ${dark ? 'bg-[#1c2a23]' : 'bg-[#ded7c8]'}`} />
            </div>

            {/* 3 Cartes de démonstration */}
            <div className="grid grid-cols-3 gap-2.5">
              {/* 1. Super Admin */}
              <button
                type="button"
                onClick={() => fillCredentials('super@ged.ma')}
                className={`relative flex flex-col justify-between p-3 rounded-xl border text-left cursor-pointer transition-all shadow-sm ${
                  dark 
                    ? `bg-[#111b17] ${currentEmail === 'super@ged.ma' ? 'border-[#4ec4a2]' : 'border-[#1d2b24] hover:border-[#4ec4a2]/50'}`
                    : `bg-[#fcfaf5] ${currentEmail === 'super@ged.ma' ? 'border-[#0b453a]' : 'border-[#e2dbcd] hover:border-[#0b453a]/50'}`
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-1.5 truncate">
                    <User className={`h-3 w-3 shrink-0 ${dark ? 'text-[#637a70]' : 'text-[#8b9891]'}`} />
                    <span className={`text-[11px] font-medium truncate ${dark ? 'text-[#e2ece7]' : 'text-[#182620]'}`}>
                      Super Admin
                    </span>
                  </div>
                  <span className={`w-2 h-2 rounded-full shrink-0 ml-1 ${dark ? 'bg-[#4ec4a2]' : 'bg-[#0b453a]'}`} />
                </div>
                <span className={`text-[10px] truncate w-full mt-1 ${dark ? 'text-[#637a70]' : 'text-[#8b9891]'}`}>
                  (super@ged.ma)
                </span>
              </button>

              {/* 2. Admin RH */}
              <button
                type="button"
                onClick={() => fillCredentials('admin.rh@ged.ma')}
                className={`relative flex flex-col justify-between p-3 rounded-xl border text-left cursor-pointer transition-all shadow-sm ${
                  dark 
                    ? `bg-[#111b17] ${currentEmail === 'admin.rh@ged.ma' ? 'border-[#c46949]' : 'border-[#1d2b24] hover:border-[#c46949]/50'}`
                    : `bg-[#fcfaf5] ${currentEmail === 'admin.rh@ged.ma' ? 'border-[#c46949]' : 'border-[#e2dbcd] hover:border-[#c46949]/50'}`
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[11px] font-medium truncate ${dark ? 'text-[#e2ece7]' : 'text-[#182620]'}`}>
                    Admin RH
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#c46949] shrink-0 ml-1" />
                </div>
                <span className={`text-[10px] truncate w-full mt-1 ${dark ? 'text-[#637a70]' : 'text-[#8b9891]'}`}>
                  (admin.rh@ged.ma)
                </span>
              </button>

              {/* 3. Employé */}
              <button
                type="button"
                onClick={() => fillCredentials('employe@ged.ma')}
                className={`relative flex flex-col justify-between p-3 rounded-xl border text-left cursor-pointer transition-all shadow-sm ${
                  dark 
                    ? `bg-[#111b17] ${currentEmail === 'employe@ged.ma' ? 'border-[#637a70]' : 'border-[#1d2b24] hover:border-[#637a70]/50'}`
                    : `bg-[#fcfaf5] ${currentEmail === 'employe@ged.ma' ? 'border-[#9ba59f]' : 'border-[#e2dbcd] hover:border-[#9ba59f]/50'}`
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[11px] font-medium truncate ${dark ? 'text-[#e2ece7]' : 'text-[#182620]'}`}>
                    Employé
                  </span>
                  <span className={`w-2 h-2 rounded-full shrink-0 ml-1 ${dark ? 'bg-[#637a70]' : 'bg-[#9ba59f]'}`} />
                </div>
                <span className={`text-[10px] truncate w-full mt-1 ${dark ? 'text-[#637a70]' : 'text-[#8b9891]'}`}>
                  (employe@ged.ma)
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
