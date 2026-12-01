import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  animate,
} from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sun, Moon, User, ShieldCheck, Building2, UserCircle2, Loader2, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import FolderLogo from "@/components/ui/FolderLogo";

/* ---------- Textes (modifiables ici) ---------- */
const TEXT = {
  badge: "Entreprise v2.0",
  headline: "L'archivage documentaire précis et souverain.",
  subtitle:
    "Archivez, classez et partagez vos documents en toute sécurité.",
  footerLeft: "Plateforme GED conforme ISO 27001",
  footerRight: "© 2026 GED Inc.",
  stamp: ["APPROUVÉ", "· ISO 27001"],
  chipLeft: "Version 2.4 • Officielle",
  chipRight: "Accès chiffré par département",
};

const DEMOS = [
  {
    id: "super",
    name: "Super Admin",
    email: "superadmin@ged.fr",
    role: "Direction",
    icon: ShieldCheck,
    accent: "#0e7063",
    accentDark: "#34d399",
    bgLight: "rgba(14, 112, 99, 0.08)",
    bgDark: "rgba(52, 211, 153, 0.08)",
  },
  {
    id: "rh",
    name: "Admin RH",
    email: "admin.rh@ged.fr",
    role: "Département",
    icon: Building2,
    accent: "#b45309",
    accentDark: "#fbbf24",
    bgLight: "rgba(180, 83, 9, 0.08)",
    bgDark: "rgba(251, 191, 36, 0.08)",
  },
  {
    id: "emp",
    name: "Employé",
    email: "pierre.martin@ged.fr",
    role: "Consultant",
    icon: UserCircle2,
    accent: "#4338ca",
    accentDark: "#818cf8",
    bgLight: "rgba(67, 56, 202, 0.08)",
    bgDark: "rgba(129, 140, 248, 0.08)",
  },
];

const schema = z.object({
  email: z.string().min(1, "L'adresse email est requise").email("Format d'adresse email invalide"),
  password: z.string().min(1, "Le mot de passe est requis"),
  remember: z.boolean().optional(),
});

// [largeur en %, marge haute en px]
const SHEET_LINES = [
  [36, 0], [46, 12], [36, 12], [46, 25],
  [100, 25], [98, 15], [96, 15], [93, 15], [90, 15], [58, 15],
  [35, 92], [27, 10],
];

/* ---------- Auto-fit: la colonne droite s'adapte a la hauteur de l'ecran ---------- */
function FitHeight({ children, pad = 130, className = "" }) {
  const inner = useRef(null);
  const [s, setS] = useState(1);
  const [h, setH] = useState(undefined);

  useLayoutEffect(() => {
    const el = inner.current;
    const calc = () => {
      const natural = el.offsetHeight;
      const wide = window.innerWidth >= 1024;
      const next = wide ? Math.min(1, (window.innerHeight - pad) / natural) : 1;
      setS(next);
      setH(wide ? natural * next : undefined);
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    window.addEventListener("resize", calc);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", calc);
    };
  }, [pad]);

  return (
    <div style={{ height: h }} className={className}>
      <div ref={inner} className="flow-root" style={{ transform: `scale(${s})`, transformOrigin: "top center" }}>
        {children}
      </div>
    </div>
  );
}

/* ---------- Auto-fit de la scene (feuilles + chips) ---------- */
function SceneFit({ children, baseW = 700, baseH = 450 }) {
  const wrap = useRef(null);
  const [s, setS] = useState(1);

  useLayoutEffect(() => {
    const el = wrap.current;
    const calc = () =>
      setS(Math.min(1.3, (el.clientHeight - 32) / baseH, el.clientWidth / baseW));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [baseW, baseH]);

  return (
    <div ref={wrap} className="relative z-10 flex min-h-0 flex-1 items-center justify-center">
      <div style={{ width: baseW, height: baseH, flexShrink: 0, transform: `scale(${s})` }}>
        {children}
      </div>
    </div>
  );
}

/* ---------- Switch theme ---------- */
function ThemeSwitch() {
  const reduce = useReducedMotion();
  const [dark, setDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  const toggle = async (e) => {
    const next = !document.documentElement.classList.contains("dark");
    const apply = () => {
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("theme", next ? "dark" : "light");
      } catch {}
      setDark(next);
    };
    if (!document.startViewTransition || reduce) return apply();

    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = document.startViewTransition(apply);
    await t.ready;
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 650, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" }
    );
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Passer au mode clair" : "Passer au mode sombre"}
      aria-pressed={dark}
      className="relative flex h-9 w-[72px] items-center rounded-full border border-[var(--lg-card-border)] bg-[var(--lg-badge)] px-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--lg-focus)]"
    >
      <Sun size={14} className="absolute left-[11px] text-[var(--lg-muted)]" />
      <Moon size={14} className="absolute right-[11px] text-[var(--lg-muted)]" />
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[var(--lg-card)] text-[var(--lg-ink)] shadow-md"
        style={{ marginLeft: dark ? "auto" : 0 }}
      >
        {dark ? <Moon size={14} /> : <Sun size={14} />}
      </motion.span>
    </button>
  );
}

/* ---------- Parallax ---------- */
function Layer({ mx, my, depth = 10, className = "", children }) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return (
    <motion.div style={{ x, y }} className={className}>
      {children}
    </motion.div>
  );
}

function Chip({ children, className = "", style, delay = 0 }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      style={style}
      initial={{ opacity: 0, y: 12 }}
      animate={reduce ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -6, 0] }}
      transition={
        reduce
          ? { duration: 0.4, delay }
          : { opacity: { delay, duration: 0.5 }, y: { delay, duration: 5.5, repeat: Infinity, ease: "easeInOut" } }
      }
      className={`absolute whitespace-nowrap rounded-md border border-black/5 bg-[var(--lg-chip-bg)] px-[18px] py-2 text-[16px] font-medium text-[var(--lg-chip-text)] shadow-[0_12px_28px_-10px_rgba(0,0,0,0.5)] ${className}`}
    >
      {children}
    </motion.div>
  );
}

const PAPER_EDGE =
  "1px 1px 0 #d8d1bc, 2px 2px 0 #d3ccb7, 3px 3px 0 #cec7b1, 0 22px 36px -16px rgba(0,0,0,0.55)";

/* Feuille 3D: epaisseur + reflet qui suit la souris */
function Sheet({ z = 0, rotate = 0, delay = 0, color = "#f0ead9", h = 410, shine, className = "", children }) {
  return (
    <motion.div
      initial={{ opacity: 0, rotate: rotate - 8, y: 40 }}
      animate={{ opacity: 1, rotate, y: 0 }}
      transition={{ duration: 0.9, delay, ease: "easeOut" }}
      style={{ z, height: h, background: color, boxShadow: PAPER_EDGE }}
      className={`absolute w-[290px] rounded-[3px] ${className}`}
    >
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[3px]"
        style={{
          backgroundImage:
            "linear-gradient(115deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 42%, rgba(0,0,0,0.09) 100%)",
          backgroundSize: "260% 100%",
          backgroundPosition: shine,
        }}
      />
      {children}
    </motion.div>
  );
}

function HeroPanel() {
  const reduce = useReducedMotion();
  const mx = useSpring(0, { stiffness: 70, damping: 18 });
  const my = useSpring(0, { stiffness: 70, damping: 18 });
  const idle = useMotionValue(0.5);

  // mouvement lent permanent (la scene "respire")
  useEffect(() => {
    if (reduce) return;
    const controls = animate(idle, [0.5, 1, 0, 0.5], { duration: 14, repeat: Infinity, ease: "easeInOut" });
    return () => controls.stop();
  }, [reduce, idle]);

  // rotation 3D: inclinaison de base + reaction a la souris
  const rotateX = useTransform([my, idle], ([y, i]) => 9 - y * 12 + (i - 0.5) * 2.5);
  const rotateY = useTransform([mx, idle], ([x, i]) => -17 + x * 22 + (i - 0.5) * 5);
  const shine = useTransform(mx, (v) => `${55 - v * 70}% 50%`);
  const shadowX = useTransform(mx, (v) => v * -40);
  const shadowY = useTransform(my, (v) => v * -20);

  const onMove = (e) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <aside
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative hidden min-h-0 overflow-hidden text-white [container-type:inline-size] lg:flex lg:h-full lg:flex-col lg:px-12 lg:py-9"
      style={{ background: "linear-gradient(160deg, var(--lg-hero) 0%, var(--lg-hero-deep) 100%)" }}
    >
      <div className="lg-grid pointer-events-none absolute inset-0" />

      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="ink">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" />
        </filter>
      </svg>

      {/* logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex shrink-0 items-center gap-4"
      >
        <FolderLogo className="h-10 w-12 text-white" />
        <span className="lg-sans text-[38px] font-bold leading-none tracking-tight">GED</span>
        <span className="lg-sans rounded-full border border-white/45 px-4 py-1 text-[14px] font-light text-white/90">
          {TEXT.badge}
        </span>
      </motion.div>

      {/* scene 3D */}
      <SceneFit baseH={470}>
        <div className="relative h-full w-full" style={{ perspective: 1500 }}>
          {/* ombre au sol (bouge a l'oppose de la rotation) */}
          <motion.div
            aria-hidden
            style={{ x: shadowX, y: shadowY }}
            className="absolute left-[215px] top-[70px] h-[380px] w-[280px] rounded-md bg-black/50 blur-[36px]"
          />

          {/* pile de feuilles: chaque feuille a sa profondeur (translateZ) */}
          <motion.div
            className="absolute left-[205px] top-[24px] h-[410px] w-[290px]"
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
          >
            <Sheet z={-42} rotate={-2.5} delay={0} color="#dfd8c3" shine={shine} className="left-[-38px] top-[22px]" />
            <Sheet z={-28} rotate={-1.6} delay={0.08} color="#e5decb" shine={shine} className="left-[6px] top-[-12px]" />
            <Sheet z={-14} rotate={3} delay={0.14} color="#e8e2cf" h={370} shine={shine} className="left-[28px] top-[30px]" />

            {/* feuille avant */}
            <Sheet z={0} rotate={0.8} delay={0.22} shine={shine} className="left-0 top-0 p-8">
              <p className="lg-sans whitespace-nowrap border-b border-[#7d7a6f]/70 pb-2 text-[12.5px] font-bold uppercase text-[#1b2a4a]">
                Contrat cadre • Réf-2026-084
              </p>

              <div className="mt-6">
                {SHEET_LINES.map(([w, mt], i) => (
                  <motion.div
                    key={i}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: 0.6 + i * 0.06, duration: 0.5, ease: "easeOut" }}
                    style={{ width: `${w}%`, marginTop: mt, originX: 0 }}
                    className="h-[1.5px] bg-[#7d7a6f]/70"
                  />
                ))}
              </div>

              {/* tampon */}
              <motion.div
                initial={{ opacity: 0, scale: 1.9, rotate: -26 }}
                animate={
                  reduce
                    ? { opacity: 1, scale: 1, rotate: -17 }
                    : {
                        opacity: [0, 1, 1, 1, 0],
                        scale: [1.9, 0.93, 1, 1, 1],
                        rotate: [-26, -17, -17, -17, -17],
                      }
                }
                transition={
                  reduce
                    ? { duration: 0.3 }
                    : { duration: 8, times: [0, 0.05, 0.08, 0.93, 1], delay: 0.9, repeat: Infinity, ease: "easeOut" }
                }
                style={{ filter: "url(#ink)" }}
                className="lg-sans absolute left-[118px] top-[258px] rounded-[4px] border-[3px] border-[#a0442f]/90 px-4 py-2 text-center text-[18px] font-extrabold uppercase leading-tight tracking-wide text-[#a0442f]/90 mix-blend-multiply"
              >
                <div>{TEXT.stamp[0]}</div>
                <div>{TEXT.stamp[1]}</div>
              </motion.div>
            </Sheet>
          </motion.div>

          {/* chips: flottent au-dessus de la pile (parallaxe plus forte = plus proches) */}
          <Layer mx={mx} my={my} depth={30} className="absolute left-[205px] top-[24px] h-[410px] w-[290px]">
            <Chip style={{ right: "calc(100% - 22px)", top: 140 }} delay={1}>
              {TEXT.chipLeft}
            </Chip>
            <Chip style={{ left: "calc(100% - 55px)", top: 318 }} delay={1.2}>
              {TEXT.chipRight}
            </Chip>
          </Layer>
        </div>
      </SceneFit>

      {/* titre + sous-titre + footer */}
      <div className="relative z-10 shrink-0">
        <h2
          className="lg-serif whitespace-nowrap font-medium leading-[1.15] tracking-tight text-white"
          style={{ fontSize: "clamp(20px, 3.3cqw, 40px)" }}
        >
          {TEXT.headline.split(" ").map((w, i) => (
            <span key={i} className="mr-[0.26em] inline-block overflow-hidden pb-1 align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: "110%" }}
                animate={{ y: 0 }}
                transition={{ delay: 0.35 + i * 0.07, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.6 }}
          className="lg-sans mt-2.5 whitespace-nowrap leading-relaxed text-white/75"
          style={{ fontSize: "clamp(12px, 1.9cqw, 16px)" }}
        >
          {TEXT.subtitle}
        </motion.p>
        <div className="lg-sans mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-[13px] text-white/65">
          <span>{TEXT.footerLeft}</span>
          <span>{TEXT.footerRight}</span>
        </div>
      </div>
    </aside>
  );
}

/* ---------- Page ---------- */
const container = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [showPwd, setShowPwd] = useState(false);
  const [selected, setSelected] = useState("super");
  const [serverError, setServerError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const timer = useRef(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "superadmin@ged.fr", password: "password", remember: false },
  });

  const fillDemo = (d) => {
    setSelected(d.id);
    setServerError("");
    clearInterval(timer.current);
    let i = 0;
    setValue("email", "");
    setValue("password", "password");
    timer.current = setInterval(() => {
      i += 1;
      setValue("email", d.email.slice(0, i), { shouldValidate: i === d.email.length });
      if (i >= d.email.length) clearInterval(timer.current);
    }, 24);
  };

  const onSubmit = async ({ email, password }) => {
    setServerError("");
    try {
      await login(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setServerError(err?.message || err?.response?.data?.message || "Identifiants incorrects. Veuillez réessayer.");
      setShakeKey((k) => k + 1);
    }
  };

  const field =
    "lg-sans h-11 w-full rounded-xl border border-[var(--lg-field-border)] bg-[var(--lg-field)] pl-11 pr-11 text-[15px] text-[var(--lg-ink)] outline-none transition placeholder:text-[var(--lg-muted)] focus:border-[var(--lg-accent)] focus:ring-4 focus:ring-[var(--lg-focus)]";
  const label =
    "lg-sans mb-1.5 block text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--lg-ink)]";

  return (
    <div className="lg-root lg-sans grid min-h-screen bg-[var(--lg-page)] text-[var(--lg-ink)] transition-colors duration-300 lg:h-screen lg:grid-cols-[56fr_44fr] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
      <HeroPanel />

      <section className="relative flex min-h-0 flex-col items-center justify-center px-5 py-14 sm:px-8 lg:py-6">
        <div className="absolute right-6 top-6 z-20">
          <ThemeSwitch />
        </div>

        {/* logo mobile */}
        <div className="mb-6 flex items-center gap-3 lg:hidden">
          <span className="lg-sans text-3xl font-extrabold tracking-tight">GED</span>
          <span className="rounded-full border border-[var(--lg-card-border)] px-3 py-0.5 text-sm text-[var(--lg-muted)]">
            {TEXT.badge}
          </span>
        </div>

        <FitHeight className="w-full max-w-[500px]" pad={130}>
          <motion.div variants={container} initial="hidden" animate="show">
            <motion.div
              variants={item}
              className="rounded-2xl border border-[var(--lg-card-border)] bg-[var(--lg-card)] px-7 py-7 shadow-[0_24px_50px_-24px_rgba(20,32,29,0.35)]"
            >
              <div className="flex justify-center">
                <span className="lg-sans inline-flex items-center gap-2 rounded-full bg-[var(--lg-badge)] px-4 py-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--lg-ink)]">
                  <Lock size={13} /> Authentification sécurisée
                </span>
              </div>

              <h1 className="lg-serif mt-4 text-center text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[var(--lg-ink)] sm:whitespace-nowrap sm:text-[30px]">
                Bienvenue sur votre espace
              </h1>
              <p className="mt-2 text-balance text-center text-[14px] text-[var(--lg-muted)]">
                Veuillez saisir vos identifiants pour accéder à vos documents.
              </p>

              <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="email" className={label}>Adresse email professionnelle</label>
                  <div className="relative">
                    <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--lg-muted)]" />
                    <input id="email" type="email" autoComplete="username" className={field} {...register("email")} />
                  </div>
                  {errors.email && <p role="alert" className="mt-1.5 text-sm text-[var(--lg-danger)]">{errors.email.message}</p>}
                </div>

                <div>
                  <label htmlFor="password" className={label}>Mot de passe</label>
                  <div className="relative">
                    <Lock size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--lg-muted)]" />
                    <input
                      id="password"
                      type={showPwd ? "text" : "password"}
                      autoComplete="current-password"
                      className={field}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((s) => !s)}
                      aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--lg-muted)] transition hover:text-[var(--lg-ink)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--lg-focus)]"
                    >
                      {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.password && <p role="alert" className="mt-1.5 text-sm text-[var(--lg-danger)]">{errors.password.message}</p>}
                </div>

                <div className="flex items-center justify-between text-[14px]">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      className="h-[18px] w-[18px] cursor-pointer rounded border-[var(--lg-field-border)] accent-[var(--lg-accent)]"
                      {...register("remember")}
                    />
                    Se souvenir de moi
                  </label>
                  <button type="button" className="text-[var(--lg-ink)] underline-offset-4 transition hover:underline">
                    Mot de passe oublié ?
                  </button>
                </div>

                {serverError && (
                  <motion.p
                    key={shakeKey}
                    role="alert"
                    initial={{ x: 0 }}
                    animate={{ x: [0, -8, 8, -5, 5, 0] }}
                    transition={{ duration: 0.4 }}
                    className="rounded-lg border border-[var(--lg-danger)]/30 bg-[var(--lg-danger)]/10 px-3 py-2 text-sm text-[var(--lg-danger)]"
                  >
                    {serverError}
                  </motion.p>
                )}

                <motion.button
                  type="submit"
                  disabled={isSubmitting}
                  whileTap={{ scale: 0.98 }}
                  className="group lg-sans flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lg-btn)] text-[15px] font-semibold text-[var(--lg-btn-text)] shadow-[0_10px_24px_-10px_var(--lg-btn)] transition hover:bg-[var(--lg-btn-hover)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--lg-focus)] disabled:opacity-70"
                >
                  {isSubmitting ? (
                    <><Loader2 size={18} className="animate-spin" /> Connexion…</>
                  ) : (
                    <>Se connecter <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" /></>
                  )}
                </motion.button>
              </form>
            </motion.div>

            {/* comptes demo */}
            <motion.div variants={item} className="mt-5">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--lg-muted)]">
                <span className="h-px flex-1 bg-[var(--lg-card-border)]/70" />
                <span className="flex items-center gap-1.5 px-3">
                  <Sparkles size={12} className="text-[var(--lg-accent)]" />
                  Comptes de test (1 clic)
                </span>
                <span className="h-px flex-1 bg-[var(--lg-card-border)]/70" />
              </div>

              <div className="mt-3.5 grid grid-cols-3 gap-2.5 sm:gap-3">
                {DEMOS.map((d) => {
                  const active = selected === d.id;
                  const Icon = d.icon;
                  return (
                    <motion.button
                      key={d.id}
                      type="button"
                      onClick={() => fillDemo(d)}
                      whileHover={{ y: -3, transition: { duration: 0.2 } }}
                      whileTap={{ scale: 0.96 }}
                      aria-pressed={active}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl p-3 text-left transition-all duration-300 sm:p-3.5 ${
                        active
                          ? "bg-[var(--lg-card)] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.18)] ring-2 ring-[var(--lg-accent)]"
                          : "border border-[var(--lg-card-border)] bg-[var(--lg-demo-bg)]/80 hover:border-[var(--lg-muted)]/40 hover:bg-[var(--lg-card)] hover:shadow-sm"
                      }`}
                    >
                      {/* Gradient glow spotlight on active */}
                      {active && (
                        <motion.div
                          layoutId="activeGlow"
                          className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-[var(--lg-accent)]/15 blur-xl"
                          transition={{ type: "spring", stiffness: 350, damping: 30 }}
                        />
                      )}

                      {/* Header: Icon badge + Ping Status */}
                      <div className="relative z-10 flex items-center justify-between">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-xl transition-all duration-300 ${
                            active
                              ? "bg-[var(--lg-accent)] text-white shadow-sm"
                              : "bg-[var(--lg-badge)] text-[var(--lg-muted)] group-hover:scale-105 group-hover:text-[var(--lg-ink)]"
                          }`}
                        >
                          <Icon size={15} strokeWidth={2.2} />
                        </div>

                        {/* Animated status ring */}
                        <div className="relative flex h-2.5 w-2.5 items-center justify-center">
                          {active && (
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--lg-accent)] opacity-60" />
                          )}
                          <span
                            className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-300 ${
                              active ? "bg-[var(--lg-accent)]" : "bg-[var(--lg-muted)]/40"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Info & labels */}
                      <div className="relative z-10 mt-3.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="block truncate text-[13.5px] font-bold tracking-tight text-[var(--lg-ink)]">
                            {d.name}
                          </span>
                        </div>
                        <span className="mt-0.5 block truncate text-[11px] font-medium text-[var(--lg-muted)] transition-colors group-hover:text-[var(--lg-ink)]/70">
                          {d.email}
                        </span>
                      </div>

                      {/* Bottom active pill indicator */}
                      <div className="relative z-10 mt-2.5 flex items-center justify-between border-t border-[var(--lg-card-border)]/50 pt-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${
                            active
                              ? "bg-[var(--lg-accent)]/15 text-[var(--lg-accent)]"
                              : "bg-[var(--lg-badge)] text-[var(--lg-muted)]"
                          }`}
                        >
                          {d.role}
                        </span>
                        {active && (
                          <span className="text-[10px] font-semibold text-[var(--lg-accent)]">
                            Actif ✓
                          </span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        </FitHeight>
      </section>
    </div>
  );
}
