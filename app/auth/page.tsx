"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Zap } from "lucide-react";

const fieldClass =
  "h-[50px] w-full rounded-[10px] border border-[#dce2e9] bg-white px-4 text-[14px] text-[#172235] outline-none transition placeholder:text-[#9aa4b2] hover:border-[#b7c2ce] focus:border-[#8acb45] focus:ring-4 focus:ring-[#b7f36b]/20";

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
      if (!response.ok) throw new Error(payload.error || "Une erreur est survenue.");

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
    <main className="min-h-screen bg-white text-[#172235] lg:grid lg:min-h-screen lg:grid-cols-[42%_58%]">
      <section
        aria-label="Bienvenue dans FARELL BOOST"
        className="relative flex min-h-[310px] flex-col justify-between overflow-hidden bg-[#101b2b] bg-cover bg-center px-7 py-7 text-white sm:min-h-[390px] sm:px-10 sm:py-9 lg:min-h-screen lg:px-12 lg:py-11 xl:px-16"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(8,17,30,.18) 0%, rgba(8,17,30,.18) 38%, rgba(8,17,30,.88) 100%), url('https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1800&q=85')",
        }}
      >
        <div className="relative z-10 flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[11px] bg-[#b7f36b] text-[#172235]">
            <Zap size={19} fill="currentColor" />
          </div>
          <div>
            <div className="font-[Manrope] text-[14px] font-extrabold tracking-[.12em]">
              FARELL<span className="text-[#b7f36b]">BOOST</span>
            </div>
            <div className="mt-1 text-[9px] font-semibold tracking-[.18em] text-white/65">
              BY FARELL INDUSTRY
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-[420px] pb-2">
          <div className="mb-5 h-[3px] w-12 rounded-full bg-[#b7f36b]" />
          <h1 className="font-[Manrope] text-[34px] font-extrabold leading-[1.12] tracking-[-.04em] sm:text-[42px] xl:text-[50px]">
            {mode === "login" ? (
              <>Bienvenue<br />à nouveau.</>
            ) : (
              <>Votre espace,<br />votre croissance.</>
            )}
          </h1>
          <p className="mt-4 max-w-[340px] text-[14px] leading-7 text-white/78 sm:text-[15px]">
            {mode === "login"
              ? "Connectez-vous pour accéder à votre espace de travail et piloter votre activité digitale."
              : "Créez votre espace de travail et réunissez vos opérations marketing au même endroit."}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 border-t border-white/20 pt-5 text-[10px] font-medium tracking-[.04em] text-white/70">
          <ShieldCheck size={14} className="text-[#b7f36b]" />
          Un espace de travail conçu par Farell Industry
        </div>
      </section>

      <section className="flex min-h-[590px] items-center justify-center bg-[#fbfcfd] px-6 py-12 sm:px-10 lg:min-h-screen lg:px-12 xl:px-20">
        <div className="w-full max-w-[440px]">
          <div className="mb-10 flex items-center gap-2 text-[11px] font-semibold tracking-[.12em] text-[#718096] lg:hidden">
            <span className="h-2 w-2 rounded-full bg-[#8acb45]" />
            FARELL BOOST
          </div>

          <div className="mb-9">
            <p className="text-[11px] font-bold uppercase tracking-[.17em] text-[#6d8c4c]">
              {mode === "login" ? "Espace de travail" : "Inscription"}
            </p>
            <h2 className="mt-3 font-[Manrope] text-[32px] font-extrabold tracking-[-.045em] text-[#172235] sm:text-[36px]">
              {mode === "login" ? "Connexion" : "Créer un compte"}
            </h2>
            <p className="mt-2 text-[14px] leading-6 text-[#778395]">
              {mode === "login"
                ? "Saisissez vos identifiants pour continuer."
                : "Renseignez les informations de votre organisation."}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
            {mode === "register" && (
              <>
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold text-[#344256]">Nom complet</span>
                  <input required minLength={2} maxLength={80} value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name" className={fieldClass} placeholder="Votre nom complet" />
                </label>
                <label className="block">
                  <span className="mb-2 block text-[12px] font-semibold text-[#344256]">Organisation</span>
                  <input required minLength={2} maxLength={100} value={organizationName}
                    onChange={(event) => setOrganizationName(event.target.value)}
                    className={fieldClass} placeholder="Nom de votre organisation" />
                </label>
              </>
            )}

            <label className="block">
              <span className="mb-2 block text-[12px] font-semibold text-[#344256]">Adresse e-mail</span>
              <input required type="email" maxLength={254} value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email" className={fieldClass} placeholder="nom@entreprise.com" />
            </label>

            <label className="block">
              <span className="mb-2 block text-[12px] font-semibold text-[#344256]">Mot de passe</span>
              <div className="relative">
                <input required minLength={mode === "register" ? 12 : 1} maxLength={128}
                  type={showPassword ? "text" : "password"} value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className={fieldClass + " pr-12"}
                  placeholder={mode === "register" ? "12 caractères minimum" : "Votre mot de passe"} />
                <button type="button" onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-[#8793a3] transition hover:bg-[#f0f3f6] hover:text-[#172235]">
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-[#e7b5b5] bg-[#fff4f3] px-3 py-3 text-[12px] leading-5 text-[#a43f3f]">
                {error}
              </p>
            )}

            <button disabled={loading}
              className="group mt-2 flex h-[50px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#a8e85c] px-4 text-[14px] font-bold text-[#172235] shadow-[0_5px_14px_rgba(130,190,65,.18)] transition hover:bg-[#b7f36b] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#a8e85c]/30 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Traitement en cours…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
              {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />}
            </button>
          </form>

          <div className="mt-7 border-t border-[#e8ecf0] pt-6 text-center">
            <p className="text-[13px] text-[#778395]">
              {mode === "login" ? "Vous n'avez pas encore de compte ?" : "Vous avez déjà un compte ?"}
              <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
                className="ml-1.5 font-bold text-[#537c2d] underline-offset-4 hover:underline">
                {mode === "login" ? "Créer un compte" : "Se connecter"}
              </button>
            </p>
          </div>

          <p className="mt-8 text-center text-[10px] leading-5 text-[#9aa4b2]">
            © {new Date().getFullYear()} FARELL BOOST · BY FARELL INDUSTRY
          </p>
        </div>
      </section>
    </main>
  );
}
