"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Loader2, Save, ShieldCheck, UserRound } from "lucide-react";

type Profile = { id: string; name: string; email: string; systemRole: string };

export default function ProfileSettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/profile", { cache: "no-store" }).then(async response => {
      const payload = await response.json();
      if (response.status === 401) { router.replace("/auth"); return; }
      if (!response.ok) throw new Error(payload.error ?? "Impossible de charger le profil.");
      if (active) { setProfile(payload.profile); setName(payload.profile.name); }
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Erreur de chargement."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Enregistrement impossible.");
      setProfile(payload.profile); setName(payload.profile.name); setSuccess("Votre nom a été mis à jour.");
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur lors de l’enregistrement."); }
    finally { setSaving(false); }
  }

  return <main className="min-h-screen bg-[#090d16] px-4 py-8 text-slate-100 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-[#c9f99a]"><UserRound size={13}/> COMPTE</div><h1 className="text-2xl font-extrabold">Paramètres du profil</h1><p className="mt-1 text-[11px] text-slate-500">Gérez les informations personnelles de votre compte.</p></div>
        <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button>
      </header>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
      {success && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]"><CheckCircle2 size={14}/>{success}</div>}
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5 sm:p-7">
        {loading ? <div className="flex items-center gap-2 py-8 text-[11px] text-slate-500"><Loader2 size={14} className="animate-spin"/> Chargement du profil…</div> : profile && <>
          <div className="mb-6 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#b7f36b]/10 text-[#c9f99a]"><UserRound size={19}/></div><div><h2 className="text-[13px] font-bold">Informations du compte</h2><p className="mt-1 text-[10px] text-slate-500">Identité utilisée dans FARELL BOOST.</p></div></div>
          <form onSubmit={save} className="space-y-5">
            <label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-400">Nom affiché</span><input value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={80} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-3 text-[12px] outline-none focus:border-[#b7f36b]/40"/></label>
            <label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-400">Adresse e-mail</span><input value={profile.email} readOnly className="w-full cursor-not-allowed rounded-xl border border-white/[.06] bg-black/10 px-3 py-3 text-[12px] text-slate-500"/><span className="mt-1.5 block text-[9px] text-slate-600">L’adresse e-mail ne peut pas être modifiée depuis cette page.</span></label>
            <div className="flex items-center justify-between rounded-xl border border-white/[.07] bg-black/10 px-3 py-3"><div><div className="text-[10px] font-semibold text-slate-300">Type de compte</div><div className="mt-1 text-[9px] text-slate-500">{profile.systemRole}</div></div><ShieldCheck size={17} className="text-slate-500"/></div>
            <div className="flex justify-end"><button disabled={saving || !name.trim() || name.trim().length < 2} className="inline-flex items-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b] disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin"/> : <Save size={13}/>} Enregistrer</button></div>
          </form>
        </>}
      </section>
    </div>
  </main>;
}
