"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, Loader2, Save, Users } from "lucide-react";

type Organization = { id: string; name: string; slug: string; role: string };

export default function OrganizationSettingsPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOrganizations = useCallback(async () => {
    const response = await fetch("/api/v1/organizations", { cache: "no-store" });
    if (response.status === 401) { router.replace("/auth"); return; }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Impossible de charger les organisations.");
    const list: Organization[] = payload.organizations ?? [];
    setOrganizations(list);
    setOrganizationId(current => current && list.some(org => org.id === current) ? current : list[0]?.id ?? "");
  }, [router]);

  useEffect(() => {
    let active = true;
    loadOrganizations().catch(e => { if (active) setError(e instanceof Error ? e.message : "Erreur de chargement."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadOrganizations]);

  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    fetch(`/api/v1/organizations/${encodeURIComponent(organizationId)}`, { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Impossible de charger l’organisation.");
        if (active) { setName(payload.organization.name); setSlug(payload.organization.slug); setRole(payload.role); }
      })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Erreur de chargement."); });
    return () => { active = false; };
  }, [organizationId]);

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`/api/v1/organizations/${encodeURIComponent(organizationId)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Modification impossible.");
      setName(payload.organization.name);
      setOrganizations(current => current.map(org => org.id === organizationId ? { ...org, name: payload.organization.name } : org));
      setSuccess("Nom de l’organisation mis à jour.");
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur d’enregistrement."); }
    finally { setSaving(false); }
  }

  const canManage = role === "OWNER" || role === "ADMIN";

  return <main className="min-h-screen bg-[#090d16] px-4 py-8 text-slate-100 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-[#c9f99a]"><Building2 size={13}/> ESPACE ENTREPRISE</div><h1 className="text-2xl font-extrabold">Paramètres de l’organisation</h1><p className="mt-1 text-[11px] text-slate-500">Identité et informations de votre espace de travail.</p></div>
        <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button>
      </header>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
      {success && <div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{success}</div>}
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5 sm:p-7">
        <div className="mb-5 flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#b7f36b]/10 text-[#c9f99a]"><Building2 size={19}/></div><div><h2 className="text-[13px] font-bold">Organisation</h2><p className="mt-1 text-[10px] text-slate-500">Les changements sont visibles par tous les membres.</p></div></div>
        {loading ? <div className="py-8 text-[11px] text-slate-500">Chargement…</div> : organizations.length === 0 ? <p className="py-6 text-[11px] text-slate-500">Aucune organisation disponible.</p> : <>
          {organizations.length > 1 && <label className="mb-5 block"><span className="mb-2 block text-[10px] font-semibold text-slate-400">Espace de travail</span><select value={organizationId} onChange={e => setOrganizationId(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-3 text-[11px]">{organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label>}
          <form onSubmit={save} className="space-y-5">
            <label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-400">Nom de l’organisation</span><input value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={100} disabled={!canManage} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-3 text-[12px] outline-none focus:border-[#b7f36b]/40 disabled:opacity-60"/></label>
            <div><span className="mb-2 block text-[10px] font-semibold text-slate-400">Identifiant interne</span><div className="rounded-xl border border-white/[.06] bg-black/10 px-3 py-3 text-[11px] text-slate-500">{slug || "—"}</div><p className="mt-1.5 text-[9px] text-slate-600">Cet identifiant ne change pas lorsque vous renommez l’espace.</p></div>
            <div className="flex items-center justify-between rounded-xl border border-white/[.07] bg-black/10 px-3 py-3"><div><div className="text-[10px] font-semibold text-slate-300">Votre rôle</div><div className="mt-1 text-[9px] text-slate-500">{role || "—"}</div></div><button type="button" onClick={() => router.push("/settings/team")} className="inline-flex items-center gap-1.5 text-[10px] text-[#c9f99a]"><Users size={13}/> Gérer l’équipe</button></div>
            {!canManage && <p className="text-[10px] text-amber-200">Votre rôle autorise la consultation, mais pas la modification du nom.</p>}
            {canManage && <div className="flex justify-end"><button disabled={saving || name.trim().length < 2} className="inline-flex items-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b] disabled:opacity-50">{saving ? <Loader2 size={13} className="animate-spin"/> : <Save size={13}/>} Enregistrer</button></div>}
          </form>
        </>}
      </section>
    </div>
  </main>;
}
