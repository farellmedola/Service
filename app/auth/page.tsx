"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Zap } from "lucide-react";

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
      const response = await fetch("/api/v1/auth/" + (mode === "login" ? "login" : "register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "login"
          ? { email, password }
          : { name, email, password, organizationName }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Une erreur est survenue.");
      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const safeNext = requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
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

  return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090d16] px-4 py-10 text-white">
    <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#b7f36b]/[.07] blur-3xl" />
    <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-violet-500/[.08] blur-3xl" />
    <div className="relative grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-white/[.09] bg-[#0e1522] shadow-2xl lg:grid-cols-[1fr_.9fr]">
      <section className="p-6 sm:p-10 lg:p-12">
        <div className="mb-9 flex items-center gap-3 lg:hidden"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#b7f36b] text-[#10180b]"><Zap size={18} fill="currentColor" /></div><div className="text-sm font-extrabold tracking-[.12em]">FARELL<span className="text-[#b7f36b]">BOOST</span></div></div>
        <div className="text-xs font-semibold uppercase tracking-[.2em] text-[#c9f99a]">{mode === "login" ? "Bienvenue" : "Démarrer"}</div>
        <h2 className="mt-3 font-[Manrope] text-2xl font-bold">{mode === "login" ? "Connectez-vous" : "Créez votre espace"}</h2>
        <p className="mt-2 text-sm text-slate-400">{mode === "login" ? "Accédez à votre espace de pilotage." : "Votre compte et votre organisation seront créés ensemble."}</p>
        <div className="mt-7 grid grid-cols-2 rounded-xl border border-white/[.08] bg-black/20 p-1">
          <button type="button" onClick={() => { setMode("login"); setError(""); }} className={"rounded-lg py-2.5 text-xs font-semibold transition " + (mode === "login" ? "bg-white/[.09] text-white" : "text-slate-500")}>Connexion</button>
          <button type="button" onClick={() => { setMode("register"); setError(""); }} className={"rounded-lg py-2.5 text-xs font-semibold transition " + (mode === "register" ? "bg-white/[.09] text-white" : "text-slate-500")}>Inscription</button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "register" && <>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Nom complet</span><input required minLength={2} maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name" className="h-12 w-full rounded-xl border border-white/[.09] bg-white/[.025] px-4 text-sm outline-none transition focus:border-[#b7f36b]/50" placeholder="Votre nom" /></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Nom de l&apos;organisation</span><input required minLength={2} maxLength={100} value={organizationName} onChange={e => setOrganizationName(e.target.value)} className="h-12 w-full rounded-xl border border-white/[.09] bg-white/[.025] px-4 text-sm outline-none transition focus:border-[#b7f36b]/50" placeholder="Nom de votre entreprise" /></label>
          </>}
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Adresse e-mail</span><input required type="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" className="h-12 w-full rounded-xl border border-white/[.09] bg-white/[.025] px-4 text-sm outline-none transition focus:border-[#b7f36b]/50" placeholder="vous@entreprise.com" /></label>
          <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Mot de passe</span><div className="relative"><input required minLength={mode === "register" ? 12 : 1} maxLength={128} type={showPassword ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} className="h-12 w-full rounded-xl border border-white/[.09] bg-white/[.025] px-4 pr-12 text-sm outline-none transition focus:border-[#b7f36b]/50" placeholder={mode === "register" ? "12 caractères minimum" : "Votre mot de passe"} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/[.07] px-3 py-2.5 text-xs text-rose-300">{error}</p>}
          <button disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] text-sm font-bold text-[#14200b] transition hover:bg-[#c9f99a] disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Traitement…" : mode === "login" ? "Se connecter" : "Créer mon compte"}{!loading && <ArrowRight size={16} />}</button>
        </form>
        <p className="mt-7 text-center text-[11px] leading-5 text-slate-500">En continuant, vous acceptez les conditions d&apos;utilisation et la politique de confidentialité de FARELL BOOST.</p>
      </section>
      <section className="hidden flex-col justify-between border-l border-white/[.07] bg-[radial-gradient(circle_at_15%_15%,rgba(183,243,107,.12),transparent_42%)] p-10 lg:flex">
        <div>
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#b7f36b] text-[#10180b]"><Zap size={20} fill="currentColor" /></div><div className="text-sm font-extrabold tracking-[.14em]">FARELL<span className="text-[#b7f36b]">BOOST</span></div></div>
          <div className="mt-24 max-w-sm"><div className="text-[10px] font-bold tracking-[.25em] text-[#c9f99a]">GROWTH OPERATING SYSTEM</div><h1 className="mt-4 font-[Manrope] text-4xl font-extrabold leading-tight">La croissance digitale, pilotée avec méthode.</h1><p className="mt-5 text-sm leading-7 text-slate-400">Centralisez vos campagnes, vos réseaux sociaux et votre acquisition client dans un espace de travail unique.</p></div>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15} className="text-[#b7f36b]" /> Session protégée · Farell Industry</div>
      </section>
    </div>
  </main>;
}
