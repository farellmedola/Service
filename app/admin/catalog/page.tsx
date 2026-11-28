"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowLeft, Check, CircleAlert, Layers3, Plus, RefreshCw, ShieldCheck, Tag, X } from "lucide-react";

type Platform = { id: string; name: string; slug: string; policyUrl: string | null; isActive: boolean };
type Category = { id: string; name: string; slug: string; description: string | null; sortOrder: number; isActive: boolean };
type Service = {
  id: string; name: string; slug: string; description: string; platformId: string; categoryId: string;
  serviceType: string; status: string; fulfillmentMode: string; currency: string; basePrice: string | null;
  minQuantity: number | null; maxQuantity: number | null; requiresUrl: boolean; terms: string | null;\n  complianceStatus: "PENDING" | "APPROVED" | "REJECTED"; complianceNotes: string | null;
  platform: { name: string }; category: { name: string };
};
type Audit = { id: string; action: string; entityType: string; entityId: string; createdAt: string; actor: { name: string; email: string } };
type CatalogData = { platforms: Platform[]; categories: Category[]; services: Service[]; audit: Audit[] };

const initialService = {
  name: "", slug: "", description: "", platformId: "", categoryId: "", serviceType: "ORGANIC_GROWTH",
  fulfillmentMode: "MANUAL", currency: "USD", basePrice: "", minQuantity: "1", maxQuantity: "",
  requiresUrl: true, terms: "",
};
const inputClass = "mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b1220] px-3 py-2.5 text-[12px] text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-[#b7f36b]/50";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-2.5 text-[11px] font-bold text-[#14200b] transition hover:bg-[#c9f99a] disabled:cursor-not-allowed disabled:opacity-40";

export default function AdminCatalogPage() {
  const router = useRouter();
  const [data, setData] = useState<CatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [tab, setTab] = useState<"services" | "platforms" | "categories" | "audit">("services");
  const [platformName, setPlatformName] = useState("");
  const [platformSlug, setPlatformSlug] = useState("");
  const [policyUrl, setPolicyUrl] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [form, setForm] = useState(initialService);
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/v1/admin/catalog", { cache: "no-store" });
      if (response.status === 401) { router.replace("/auth"); return; }
      if (response.status === 403) { setError("Cet espace est réservé au personnel Farell Boost."); return; }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Chargement impossible.");
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function mutate(method: "POST" | "PATCH", payload: unknown) {
    setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/v1/admin/catalog", {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Opération refusée.");
      setSuccess("Modification enregistrée.");
      await load();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
      return false;
    } finally { setSaving(false); }
  }

  async function addPlatform(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await mutate("POST", { kind: "platform", data: { name: platformName, slug: platformSlug, policyUrl: policyUrl || null } });
    if (ok) { setPlatformName(""); setPlatformSlug(""); setPolicyUrl(""); }
  }
  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await mutate("POST", { kind: "category", data: { name: categoryName, slug: categorySlug } });
    if (ok) { setCategoryName(""); setCategorySlug(""); }
  }
  async function saveService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.platformId || !form.categoryId) { setError("Sélectionnez une plateforme et une catégorie."); return; }
    const dataToSend = {
      ...form, basePrice: form.basePrice.trim() || null,
      minQuantity: form.minQuantity ? Number(form.minQuantity) : null,
      maxQuantity: form.maxQuantity ? Number(form.maxQuantity) : null,
    };
    const ok = await mutate(editing ? "PATCH" : "POST", editing
      ? { kind: "service", id: editing, data: dataToSend }
      : { kind: "service", data: dataToSend });
    if (ok) { setForm(initialService); setEditing(null); }
  }

  function editService(service: Service) {
    setTab("services"); setEditing(service.id);
    setForm({
      name: service.name, slug: service.slug, description: service.description, platformId: service.platformId,
      categoryId: service.categoryId, serviceType: service.serviceType, fulfillmentMode: service.fulfillmentMode,
      currency: service.currency, basePrice: service.basePrice ?? "",
      minQuantity: service.minQuantity?.toString() ?? "", maxQuantity: service.maxQuantity?.toString() ?? "",
      requiresUrl: service.requiresUrl, terms: service.terms ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const statusLabel: Record<string, string> = { DRAFT: "Brouillon", ACTIVE: "Active", PAUSED: "En pause", ARCHIVED: "Archivée" };\n  const complianceLabel: Record<string, string> = { PENDING: "À contrôler", APPROVED: "Conformité approuvée", REJECTED: "Non conforme" };
  const serviceTypeLabel: Record<string, string> = {
    ORGANIC_GROWTH: "Croissance organique", PAID_ADVERTISING: "Publicité", CONTENT_PRODUCTION: "Production de contenu",
    ANALYTICS: "Analyse", CONSULTING: "Conseil", OTHER: "Autre",
  };

  return <main className="min-h-screen bg-[#090d16] text-slate-100">
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[.07] bg-[#090d16]/90 px-4 py-4 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-[#b7f36b] text-[#14200b]"><Layers3 size={18}/></div>
        <div><div className="text-[13px] font-extrabold tracking-wide">FARELL <span className="text-[#b7f36b]">BOOST</span></div><div className="text-[9px] tracking-[.18em] text-slate-500">ADMINISTRATION INTERNE</div></div>
      </div>
      <div className="flex items-center gap-2">
        <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300 hover:bg-white/5"><ArrowLeft size={13}/> Tableau de bord</button>
        <button onClick={() => void load()} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-slate-300 hover:bg-white/5" aria-label="Actualiser"><RefreshCw size={14}/></button>
      </div>
    </header>

    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8">
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-semibold text-[#c9f99a]"><ShieldCheck size={11}/> ACCÈS PERSONNEL AUTORISÉ</div><h1 className="font-[Manrope] text-2xl font-extrabold sm:text-3xl">Gestion du catalogue</h1><p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-slate-500">Gérez les plateformes, catégories et prestations. Toute modification est journalisée. Les nouvelles prestations restent en brouillon jusqu’à validation.</p></div>
        <div className="grid grid-cols-3 gap-2">
          {[{label:"Plateformes",value:data?.platforms.length ?? "—"},{label:"Catégories",value:data?.categories.length ?? "—"},{label:"Prestations",value:data?.services.length ?? "—"}].map(item=><div key={item.label} className="rounded-xl border border-white/[.08] bg-white/[.025] px-3 py-2.5"><div className="text-lg font-bold">{item.value}</div><div className="text-[9px] text-slate-500">{item.label}</div></div>)}
        </div>
      </div>

      {error && <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[11px] text-rose-200"><CircleAlert size={15} className="mt-0.5 shrink-0"/>{error}</div>}
      {success && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/[.07] px-4 py-3 text-[11px] text-[#d7ffad]"><Check size={14}/>{success}</div>}

      <nav className="mb-5 flex flex-wrap gap-2">
        {([{id:"services",label:"Prestations"},{id:"platforms",label:"Plateformes"},{id:"categories",label:"Catégories"},{id:"audit",label:"Journal d’audit"}] as const).map(item=><button key={item.id} onClick={()=>setTab(item.id)} className={`rounded-xl border px-3.5 py-2.5 text-[10px] font-semibold transition ${tab===item.id?"border-[#b7f36b]/25 bg-[#b7f36b]/10 text-[#c9f99a]":"border-white/[.08] bg-white/[.025] text-slate-400 hover:text-white"}`}>{item.label}</button>)}
      </nav>

      {loading ? <div className="grid min-h-56 place-items-center text-[11px] text-slate-500"><RefreshCw size={17} className="mb-2 animate-spin"/>Chargement des données du catalogue…</div> : !data ? <div className="glass rounded-2xl p-6 text-sm text-slate-400">Les données ne sont pas disponibles.</div> : <>
        {tab === "services" && <div className="grid gap-5 xl:grid-cols-[minmax(320px,.8fr)_minmax(0,1.5fr)]">
          <form onSubmit={saveService} className="glass h-fit rounded-2xl p-5">
            <div className="flex items-center justify-between"><div className="text-[13px] font-bold">{editing ? "Modifier la prestation" : "Nouvelle prestation"}</div>{editing && <button type="button" onClick={()=>{setEditing(null);setForm(initialService);}} className="text-slate-500 hover:text-white" aria-label="Annuler"><X size={15}/></button>}</div>
            <p className="mt-1 text-[10px] text-slate-500">Les champs marqués sont nécessaires à la validation.</p>
            <div className="mt-4 grid gap-3">
              <label className="text-[10px] text-slate-400">Nom de la prestation<input required minLength={2} maxLength={120} className={inputClass} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Ex. Audit de présence sociale"/></label>
              <label className="text-[10px] text-slate-400">Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={inputClass} value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} placeholder="audit-presence-sociale"/></label>
              <label className="text-[10px] text-slate-400">Description<textarea required minLength={10} maxLength={2000} rows={3} className={inputClass} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[10px] text-slate-400">Plateforme<select required className={inputClass} value={form.platformId} onChange={e=>setForm({...form,platformId:e.target.value})}><option value="">Choisir</option>{data.platforms.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
                <label className="text-[10px] text-slate-400">Catégorie<select required className={inputClass} value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Choisir</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[10px] text-slate-400">Type<select className={inputClass} value={form.serviceType} onChange={e=>setForm({...form,serviceType:e.target.value})}>{Object.entries(serviceTypeLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
                <label className="text-[10px] text-slate-400">Exécution<select className={inputClass} value={form.fulfillmentMode} onChange={e=>setForm({...form,fulfillmentMode:e.target.value})}><option value="MANUAL">Manuelle</option><option value="API">API fournisseur</option></select></label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[10px] text-slate-400">Prix unitaire<input inputMode="decimal" className={inputClass} value={form.basePrice} onChange={e=>setForm({...form,basePrice:e.target.value})} placeholder="0.00"/></label>
                <label className="text-[10px] text-slate-400">Devise<input maxLength={3} className={inputClass} value={form.currency} onChange={e=>setForm({...form,currency:e.target.value.toUpperCase()})}/></label>
                <label className="text-[10px] text-slate-400">Minimum<input type="number" min="1" className={inputClass} value={form.minQuantity} onChange={e=>setForm({...form,minQuantity:e.target.value})}/></label>
              </div>
              <label className="text-[10px] text-slate-400">Quantité maximale<input type="number" min="1" className={inputClass} value={form.maxQuantity} onChange={e=>setForm({...form,maxQuantity:e.target.value})} placeholder="Illimitée"/></label>
              <label className="flex items-center gap-2 text-[10px] text-slate-300"><input type="checkbox" checked={form.requiresUrl} onChange={e=>setForm({...form,requiresUrl:e.target.checked})} className="accent-[#b7f36b]"/> URL cible obligatoire</label>
              <label className="text-[10px] text-slate-400">Conditions et limites de prestation<textarea required minLength={10} maxLength={4000} rows={3} className={inputClass} value={form.terms} onChange={e=>setForm({...form,terms:e.target.value})} placeholder="Précisez les conditions, restrictions et livrables…"/></label>
              <button disabled={saving || !data.platforms.length || !data.categories.length} className={buttonClass}><Plus size={13}/>{saving ? "Enregistrement…" : editing ? "Enregistrer les changements" : "Créer en brouillon"}</button>
            </div>
          </form>
          <section className="glass rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between"><div><div className="text-[13px] font-bold">Prestations enregistrées</div><div className="mt-1 text-[10px] text-slate-500">État du catalogue interne</div></div><span className="rounded-lg bg-white/[.05] px-2 py-1 text-[9px] text-slate-400">{data.services.length} éléments</span></div>
            {data.services.length === 0 ? <div className="grid min-h-52 place-items-center text-center"><div><Tag size={22} className="mx-auto text-slate-500"/><div className="mt-3 text-[12px] font-semibold">Catalogue vide</div><p className="mt-1 text-[10px] text-slate-500">Créez une prestation pour commencer.</p></div></div> : <div className="space-y-2">{data.services.map(service=><article key={service.id} className="rounded-xl border border-white/[.07] bg-white/[.02] p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><div className="truncate text-[11px] font-semibold text-slate-100">{service.name}</div><div className="mt-1 text-[9px] text-slate-500">{service.platform.name} · {service.category.name} · {serviceTypeLabel[service.serviceType] ?? service.serviceType}</div></div><span className={`rounded-full border px-2 py-1 text-[9px] ${service.status==="ACTIVE"?"border-[#b7f36b]/20 bg-[#b7f36b]/10 text-[#c9f99a]":"border-white/10 bg-white/5 text-slate-400"}`}>{statusLabel[service.status] ?? service.status}</span></div>
              <div className="mt-2 text-[9px] text-slate-500">Contrôle : <span className={service.complianceStatus==="APPROVED"?"text-[#c9f99a]":service.complianceStatus==="REJECTED"?"text-rose-300":"text-amber-200"}>{complianceLabel[service.complianceStatus]}</span>{service.complianceNotes ? ` · ${service.complianceNotes}` : ""}</div>\n              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><div className="text-[10px] text-slate-400">{service.basePrice ? `${service.basePrice} ${service.currency}` : "Prix à définir"} · {service.fulfillmentMode==="API"?"API":"Manuel"}</div><div className="flex flex-wrap gap-1.5"><button onClick={()=>editService(service)} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[9px] text-slate-300 hover:bg-white/5">Modifier</button>{service.complianceStatus!=="APPROVED" && <button onClick={()=>{const note=window.prompt("Note de contrôle obligatoire (min. 10 caractères) :");if(note) void mutate("PATCH",{kind:"service",id:service.id,data:{complianceStatus:"APPROVED",complianceNotes:note}});}} className="rounded-lg border border-sky-300/20 px-2.5 py-1.5 text-[9px] text-sky-200 hover:bg-sky-300/10">Approuver conformité</button>}{service.complianceStatus==="PENDING" && <button onClick={()=>{const note=window.prompt("Motif du refus (min. 10 caractères) :");if(note) void mutate("PATCH",{kind:"service",id:service.id,data:{complianceStatus:"REJECTED",complianceNotes:note}});}} className="rounded-lg border border-rose-300/20 px-2.5 py-1.5 text-[9px] text-rose-200 hover:bg-rose-300/10">Refuser</button>}{service.status==="DRAFT" && <button onClick={()=>void mutate("PATCH",{kind:"service",id:service.id,data:{status:"ACTIVE"}})} className="rounded-lg border border-[#b7f36b]/20 px-2.5 py-1.5 text-[9px] text-[#c9f99a] hover:bg-[#b7f36b]/10">Activer</button>}{service.status==="ACTIVE" && <button onClick={()=>void mutate("PATCH",{kind:"service",id:service.id,data:{status:"PAUSED"}})} className="rounded-lg border border-amber-300/20 px-2.5 py-1.5 text-[9px] text-amber-200 hover:bg-amber-300/10">Suspendre</button>}{service.status==="PAUSED" && <button onClick={()=>void mutate("PATCH",{kind:"service",id:service.id,data:{status:"ACTIVE"}})} className="rounded-lg border border-[#b7f36b]/20 px-2.5 py-1.5 text-[9px] text-[#c9f99a] hover:bg-[#b7f36b]/10">Réactiver</button>}</div></div>
            </article>)}</div>}
          </section>
        </div>}

        {tab === "platforms" && <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form onSubmit={addPlatform} className="glass h-fit rounded-2xl p-5"><div className="text-[13px] font-bold">Ajouter une plateforme</div><label className="mt-4 block text-[10px] text-slate-400">Nom<input required className={inputClass} value={platformName} onChange={e=>setPlatformName(e.target.value)} placeholder="Instagram"/></label><label className="mt-3 block text-[10px] text-slate-400">Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={inputClass} value={platformSlug} onChange={e=>setPlatformSlug(e.target.value)} placeholder="instagram"/></label><label className="mt-3 block text-[10px] text-slate-400">URL officielle des politiques<input type="url" className={inputClass} value={policyUrl} onChange={e=>setPolicyUrl(e.target.value)} placeholder="https://..."/></label><button disabled={saving} className={`${buttonClass} mt-4 w-full`}><Plus size={13}/> Ajouter la plateforme</button></form>
          <section className="glass rounded-2xl p-5"><div className="mb-4 text-[13px] font-bold">Plateformes configurées</div><div className="space-y-2">{data.platforms.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[.07] p-3"><div><div className="text-[11px] font-semibold">{p.name}</div><div className="mt-1 text-[9px] text-slate-500">{p.slug}{p.policyUrl ? " · politique renseignée" : " · politique manquante"}</div></div><button onClick={()=>void mutate("PATCH",{kind:"platform",id:p.id,data:{isActive:!p.isActive}})} className={`rounded-lg border px-3 py-1.5 text-[9px] ${p.isActive?"border-[#b7f36b]/20 text-[#c9f99a]":"border-white/10 text-slate-400"}`}>{p.isActive?"Active":"Inactive"} · modifier</button></div>)}{!data.platforms.length&&<p className="py-10 text-center text-[10px] text-slate-500">Aucune plateforme.</p>}</div></section>
        </div>}

        {tab === "categories" && <div className="grid gap-5 lg:grid-cols-[360px_minmax(0,1fr)]">
          <form onSubmit={addCategory} className="glass h-fit rounded-2xl p-5"><div className="text-[13px] font-bold">Ajouter une catégorie</div><label className="mt-4 block text-[10px] text-slate-400">Nom<input required className={inputClass} value={categoryName} onChange={e=>setCategoryName(e.target.value)} placeholder="Production de contenu"/></label><label className="mt-3 block text-[10px] text-slate-400">Slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={inputClass} value={categorySlug} onChange={e=>setCategorySlug(e.target.value)} placeholder="production-contenu"/></label><button disabled={saving} className={`${buttonClass} mt-4 w-full`}><Plus size={13}/> Ajouter la catégorie</button></form>
          <section className="glass rounded-2xl p-5"><div className="mb-4 text-[13px] font-bold">Catégories configurées</div><div className="space-y-2">{data.categories.map(c=><div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[.07] p-3"><div><div className="text-[11px] font-semibold">{c.name}</div><div className="mt-1 text-[9px] text-slate-500">{c.slug}</div></div><button onClick={()=>void mutate("PATCH",{kind:"category",id:c.id,data:{isActive:!c.isActive}})} className={`rounded-lg border px-3 py-1.5 text-[9px] ${c.isActive?"border-[#b7f36b]/20 text-[#c9f99a]":"border-white/10 text-slate-400"}`}>{c.isActive?"Active":"Inactive"} · modifier</button></div>)}{!data.categories.length&&<p className="py-10 text-center text-[10px] text-slate-500">Aucune catégorie.</p>}</div></section>
        </div>}

        {tab === "audit" && <section className="glass rounded-2xl p-5"><div className="mb-4 flex items-center gap-2 text-[13px] font-bold"><Activity size={15}/> Historique des opérations administratives</div>{data.audit.length===0?<p className="py-12 text-center text-[10px] text-slate-500">Aucune opération enregistrée.</p>:<div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-[10px]"><thead className="text-slate-500"><tr><th className="pb-3 font-medium">Date</th><th className="pb-3 font-medium">Administrateur</th><th className="pb-3 font-medium">Action</th><th className="pb-3 font-medium">Ressource</th><th className="pb-3 font-medium">Identifiant</th></tr></thead><tbody>{data.audit.map(a=><tr key={a.id} className="border-t border-white/[.06]"><td className="py-3 text-slate-400">{new Intl.DateTimeFormat("fr-FR",{dateStyle:"short",timeStyle:"short"}).format(new Date(a.createdAt))}</td><td className="py-3"><div className="font-semibold text-slate-200">{a.actor.name}</div><div className="text-[9px] text-slate-500">{a.actor.email}</div></td><td className="py-3 text-slate-300">{a.action}</td><td className="py-3 text-slate-300">{a.entityType}</td><td className="py-3 font-mono text-slate-500">{a.entityId}</td></tr>)}</tbody></table></div>}</section>}
      </>}
      <footer className="mt-8 flex items-center gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600"><ShieldCheck size={12}/> Zone interne · Les opérations sont journalisées · Aucun service fournisseur n’est déclenché depuis cet écran.</footer>
    </div>
  </main>;
}
