"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Zap } from "lucide-react";

const inputClass =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-[#b7f36b]/70 focus:ring-4 focus:ring-[#b7f36b]/[.08]";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "/api/v1/auth/" + (mode === "login" ? "login" : "register"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            mode === "login"
              ? { email, password }
              : { name, email, password, organizationName },
          ),
        },
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || "Une erreur est survenue.");
      }

      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
          ? requestedNext
          : "/";
      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connexion impossible.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page min-h-screen bg-[#090d16] px-4 py-5 text-white sm:px-6 sm:py-8">
      <div className="mx-auto grid min-h-[min(820px,calc(100vh-2.5rem))] w-full max-w-[1180px] overflow-hidden rounded-[26px] border border-white/[.09] bg-[#0e1522] shadow-[0_32px_100px_rgba(0,0,0,.38)] lg:grid-cols-[.94fr_1.06fr]">
        <section className="flex items-center justify-center px-6 py-9 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-[410px]">
            <div className="mb-10 flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#b7f36b] text-[#10180b] shadow-[0_8px_24px_rgba(183,243,107,.14)]">
                <Zap size={19} fill="currentColor" />
              </div>
              <div>
                <div className="font-[Manrope] text-[14px] font-extrabold tracking-[.13em]">
                  FARELL<span className="text-[#b7f36b]">BOOST</span>
                </div>
                <div className="mt-1 text-[9px] font-semibold tracking-[.2em] text-slate-500">
                  BY FARELL INDUSTRY
                </div>
              </div>
            </div>

            <div className="text-[10px] font-bold uppercase tracking-[.2em] text-[#c9f99a]">
              {mode === "login" ? "Espace de travail" : "Créer un espace"}
            </div>
            <h1 className="mt-3 font-[Manrope] text-[30px] font-bold leading-tight tracking-[-.035em] text-white sm:text-[34px]">
              {mode === "login" ? "Content de vous revoir." : "Lancez votre espace."}
            </h1>
            <p className="mt-3 max-w-[360px] text-[13px] leading-6 text-slate-400">
              {mode === "login"
                ? "Connectez-vous pour retrouver vos campagnes, vos prospects et votre activité."
                : "Créez votre compte et configurez l’espace de travail de votre organisation."}
            </p>

            <div className="mt-8 grid grid-cols-2 rounded-xl border border-white/[.08] bg-[#090f19] p-1">
              <button
                type="button"
                onClick={() => { setMode("login"); setError(""); }}
                aria-pressed={mode === "login"}
                className={"h-10 rounded-lg text-xs font-semibold transition " + (
                  mode === "login"
                    ? "bg-[#202b3b] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-300"
                )}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => { setMode("register"); setError(""); }}
                aria-pressed={mode === "register"}
                className={"h-10 rounded-lg text-xs font-semibold transition " + (
                  mode === "register"
                    ? "bg-[#202b3b] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-300"
                )}
              >
                Inscription
              </button>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {mode === "register" && (
                <>
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-semibold text-slate-300">Nom complet</span>
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      className={inputClass}
                      placeholder="Votre nom"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-2 block text-[11px] font-semibold text-slate-300">Organisation</span>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={organizationName}
                      onChange={(event) => setOrganizationName(event.target.value)}
                      className={inputClass}
                      placeholder="Nom de votre entreprise"
                    />
                  </label>
                </>
              )}

              <label className="block">
                <span className="mb-2 block text-[11px] font-semibold text-slate-300">Adresse e-mail</span>
                <input
                  required
                  type="email"
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className={inputClass}
                  placeholder="vous@entreprise.com"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-semibold text-slate-300">Mot de passe</span>
                <div className="relative">
                  <input
                    required
                    minLength={mode === "register" ? 12 : 1}
                    maxLength={128}
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    className={inputClass + " pr-12"}
                    placeholder={mode === "register" ? "12 caractères minimum" : "Votre mot de passe"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 transition hover:bg-white/[.06] hover:text-white"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-3 py-3 text-xs leading-5 text-rose-300">
                  {error}
                </p>
              )}

              <button
                disabled={loading}
                className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 text-[13px] font-bold text-[#14200b] shadow-[0_8px_24px_rgba(183,243,107,.12)] transition hover:bg-[#c9f99a] hover:shadow-[0_10px_30px_rgba(183,243,107,.18)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#b7f36b]/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Traitement en cours…"
                  : mode === "login"
                    ? "Se connecter"
                    : "Créer mon compte"}
                {!loading && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
              </button>
            </form>

            <div className="mt-8 flex items-start gap-2.5 border-t border-white/[.07] pt-5">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[#b7f36b]" />
              <p className="text-[10px] leading-5 text-slate-500">
                Vos accès sont protégés. En continuant, vous acceptez les conditions d’utilisation et la politique de confidentialité de FARELL BOOST.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Présentation de FARELL BOOST"
          className="auth-visual relative order-first flex min-h-[280px] flex-col justify-between overflow-hidden border-b border-white/[.08] bg-cover bg-center p-7 sm:p-9 lg:order-none lg:min-h-[760px] lg:border-b-0 lg:border-l lg:p-11"
          style={{
            backgroundImage:
              "linear-gradient(180deg, rgba(7,12,20,.26) 0%, rgba(7,12,20,.52) 48%, rgba(7,12,20,.96) 100%), url('https://images.unsplash.com/photo-1603201667230-bd139210db18?auto=format&fit=crop&fm=jpg&ixid=NHwxMjA3fDA%3D&ixlib=rb-4.1.0&q=85&w=1800')",
          }}
        >
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#b7f36b] text-[#10180b]">
                <Zap size={19} fill="currentColor" />
              </div>
              <div className="font-[Manrope] text-[13px] font-extrabold tracking-[.14em]">
                FARELL<span className="text-[#b7f36b]">BOOST</span>
              </div>
            </div>
            <span className="rounded-full border border-white/20 bg-black/20 px-3 py-1.5 text-[9px] font-semibold tracking-[.13em] text-white/80 backdrop-blur-sm">
              FARELL INDUSTRY
            </span>
          </div>

          <div className="relative z-10 max-w-[470px] pb-2">
            <div className="mb-4 text-[10px] font-bold tracking-[.24em] text-[#c9f99a]">
              GROWTH OPERATING SYSTEM
            </div>
            <h2 className="font-[Manrope] text-[34px] font-extrabold leading-[1.13] tracking-[-.04em] text-white sm:text-[42px] lg:text-[48px]">
              La croissance digitale, pilotée avec méthode.
            </h2>
            <p className="mt-5 max-w-[390px] text-[13px] leading-7 text-slate-200/90">
              Centralisez vos campagnes, vos réseaux sociaux et votre acquisition client dans un espace de travail conçu pour avancer avec clarté.
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {["Campagnes", "Prospection", "Pilotage"].map((item) => (
                <span key={item} className="rounded-full border border-white/20 bg-black/20 px-3 py-2 text-[10px] font-medium text-white/85 backdrop-blur-sm">
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/20 pt-5 text-[10px] text-white/70">
            <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-[#b7f36b]" /> Session sécurisée</span>
            <a
              href="https://unsplash.com/photos/people-collaborating-in-modern-office-workspace-UpsEF48wAgk"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/40 underline-offset-4 transition hover:text-white"
            >
              Photo : Cherrydeck / Unsplash
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
