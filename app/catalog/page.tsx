"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Filter, Package, Plus, RefreshCw, Search, ShieldCheck, ShoppingBag, X } from "lucide-react";

type Organization = { id: string; name: string; role: string };
type Service = {
  id: string; name: string; slug: string; description: string; serviceType: string;
  currency: string; basePrice: string | null; minQuantity: number | null;
  maxQuantity: number | null; requiresUrl: boolean; terms: string | null;
  platform: { name: string; slug: string }; category: { name: string; slug: string };
};
const money = (value: string | null, currency: string) => {
  if (value === null) return "Prix sur devis";
  const amount = Number(value);
  return Number.isFinite(amount) ? new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount) : "—";
};
const types: Record<string,string> = { SOCIAL_GROWTH:"Croissance sociale", ADVERTISING:"Publicité", CONTENT:"Contenu", CONSULTING:"Conseil", OTHER:"Autre" };

export default function CatalogPage() {
  const router = useRouter();
  const [services,setServices]=useState<Service[]>([]);
  const [organizations,setOrganizations]=useState<Organization[]>([]);
  const [organizationId,setOrganizationId]=useState("");
  const [selected,setSelected]=useState<Service|null>(null);
  const [quantity,setQuantity]=useState(1);
  const [targetUrl,setTargetUrl]=useState("");
  const [note,setNote]=useState("");
  const [search,setSearch]=useState("");
  const [platform,setPlatform]=useState("ALL");
  const [category,setCategory]=useState("ALL");
  const [loading,setLoading]=useState(true);
  const [submitting,setSubmitting]=useState(false);
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");

  useEffect(()=>{
    let active=true;
    (async()=>{
      try {
        const responses=await Promise.all([
          fetch("/api/v1/auth/me",{cache:"no-store"}),
          fetch("/api/v1/organizations",{cache:"no-store"}),
          fetch("/api/v1/catalog",{cache:"no-store"})
        ]);
        if(!responses[0].ok){router.replace("/auth");return;}
        if(!responses[1].ok||!responses[2].ok)throw new Error("Impossible de charger le catalogue ou votre espace.");
        const orgPayload=await responses[1].json();
        const catalogPayload=await responses[2].json();
        if(!active)return;
        const orgs:Organization[]=orgPayload.organizations??[];
        setOrganizations(orgs);
        setOrganizationId(orgs[0]?.id??"");
        setServices(catalogPayload.services??[]);
      }catch(e){if(active)setError(e instanceof Error?e.message:"Erreur de chargement.");}
      finally{if(active)setLoading(false);}
    })();
    return()=>{active=false;};
  },[router]);

  const platforms=useMemo(()=>Array.from(new Map(services.map(s=>[s.platform.slug,s.platform])).values()),[services]);
  const categories=useMemo(()=>Array.from(new Map(services.filter(s=>platform==="ALL"||s.platform.slug===platform).map(s=>[s.category.slug,s.category])).values()),[services,platform]);
  const filtered=useMemo(()=>services.filter(s=>{
    const q=search.trim().toLowerCase();
    return (platform==="ALL"||s.platform.slug===platform)&&(category==="ALL"||s.category.slug===category)&&(!q||s.name.toLowerCase().includes(q)||s.description.toLowerCase().includes(q)||s.platform.name.toLowerCase().includes(q));
  }),[services,platform,category,search]);

  function openOrder(service:Service){
    setSelected(service);setQuantity(service.minQuantity??1);setTargetUrl("");setNote("");setError("");setSuccess("");
  }
  async function submitOrder(){
    if(!selected||!organizationId)return;
    setSubmitting(true);setError("");
    try{
      const response=await fetch("/api/v1/orders",{
        method:"POST",
        headers:{"Content-Type":"application/json","Idempotency-Key":crypto.randomUUID()},
        body:JSON.stringify({organizationId,serviceId:selected.id,quantity,...(targetUrl.trim()?{targetUrl:targetUrl.trim()}:{}),...(note.trim()?{customerNote:note.trim()}:{})})
      });
      const payload=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(payload.error||"Impossible d'enregistrer la commande.");
      setSelected(null);
      router.push("/orders");
    }catch(e){setError(e instanceof Error?e.message:"Erreur lors de la création.");}
    finally{setSubmitting(false);}
  }

  return <main className="min-h-screen bg-[#090d16] text-slate-100">
    <header className="sticky top-0 z-20 border-b border-white/[.07] bg-[#090d16]/90 backdrop-blur-xl"><div className="mx-auto flex h-[70px] max-w-[1440px] items-center justify-between px-4 sm:px-7">
      <div className="flex items-center gap-3"><button onClick={()=>router.push("/")} aria-label="Retour" className="grid h-9 w-9 place-items-center rounded-xl border border-white/10"><ArrowLeft size={16}/></button><div><div className="text-[13px] font-bold">FARELL<span className="text-[#b7f36b]">BOOST</span></div><div className="mt-0.5 text-[10px] text-slate-500">Catalogue de services</div></div></div>
      <button onClick={()=>router.push("/orders")} className="rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300">Mes commandes</button>
    </div></header>
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-7">
      <div className="mb-7"><div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-semibold text-[#c9f99a]"><ShoppingBag size={11}/> SERVICES DISPONIBLES</div><h1 className="text-2xl font-extrabold sm:text-3xl">Catalogue</h1><p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-slate-500">Prestations actives et validées. Les commandes sont enregistrées pour vérification ; aucun paiement ni traitement fournisseur automatique n'est activé.</p></div>
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-white/[.07] bg-white/[.02] p-4 sm:flex-row">
        <div className="relative flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher une prestation…" className="h-10 w-full rounded-xl border border-white/10 bg-black/10 pl-9 pr-3 text-[11px] outline-none"/></div>
        <div className="relative"><Filter size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><select value={platform} onChange={e=>{setPlatform(e.target.value);setCategory("ALL");}} className="h-10 w-full rounded-xl border border-white/10 bg-[#111a2a] pl-9 pr-3 text-[11px] sm:w-48"><option value="ALL">Toutes les plateformes</option>{platforms.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></div>
        <select value={category} onChange={e=>setCategory(e.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#111a2a] px-3 text-[11px] sm:w-48"><option value="ALL">Toutes les catégories</option>{categories.map(c=><option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
      </div>
      {error&&!selected&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[11px] text-rose-200">{error}</div>}
      {loading?<div className="grid min-h-64 place-items-center text-xs text-slate-500"><RefreshCw size={18} className="mb-3 animate-spin"/>Chargement…</div>
      :filtered.length===0?<div className="glass grid min-h-72 place-items-center rounded-2xl px-6 text-center"><div><Package size={28} className="mx-auto text-slate-500"/><h2 className="mt-3 text-sm font-semibold">{services.length===0?"Aucune prestation active":"Aucun résultat"}</h2><p className="mt-1 max-w-md text-[11px] leading-relaxed text-slate-500">{services.length===0?"Aucun service n'est actuellement validé et activé dans le catalogue.":"Modifiez votre recherche ou les filtres."}</p></div></div>
      :<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{filtered.map(s=><article key={s.id} className="glass flex flex-col rounded-2xl p-5 transition hover:-translate-y-0.5"><div className="flex items-start justify-between gap-3"><div><div className="text-[9px] font-semibold uppercase tracking-wider text-[#c9f99a]">{s.platform.name} · {s.category.name}</div><h2 className="mt-2 text-[14px] font-bold">{s.name}</h2></div><span className="rounded-lg border border-white/10 bg-white/[.04] px-2 py-1 text-[9px] text-slate-400">{types[s.serviceType]??"Service"}</span></div><p className="mt-3 flex-1 text-[10px] leading-relaxed text-slate-400">{s.description}</p><div className="mt-5 flex items-end justify-between border-t border-white/[.07] pt-4"><div><div className="text-[9px] text-slate-500">Tarification</div><div className="mt-1 text-[15px] font-bold">{money(s.basePrice,s.currency)}</div>{s.minQuantity!==null&&<div className="mt-1 text-[9px] text-slate-600">Minimum : {s.minQuantity}</div>}</div><button onClick={()=>openOrder(s)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#b7f36b] px-3 py-2.5 text-[10px] font-bold text-[#14200b]"><Plus size={13}/> Commander</button></div></article>)}</div>}
      <div className="mt-6 flex items-center gap-2 text-[9px] text-slate-600"><ShieldCheck size={12}/> Les offres visibles sont les services actifs du catalogue.</div>
    </div>
    {selected&&<div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}><section role="dialog" aria-modal="true" aria-labelledby="order-title" className="max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-white/10 bg-[#101827] p-5 shadow-2xl sm:p-7">
      <div className="flex items-start justify-between"><div><div className="text-[9px] font-semibold tracking-widest text-[#b7f36b]">NOUVELLE COMMANDE</div><h2 id="order-title" className="mt-2 text-lg font-bold">{selected.name}</h2><p className="mt-1 text-[10px] text-slate-500">{selected.platform.name} · {selected.category.name}</p></div><button onClick={()=>setSelected(null)} aria-label="Fermer" className="rounded-lg border border-white/10 p-2 text-slate-400"><X size={15}/></button></div>
      <div className="mt-5 rounded-xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex justify-between text-[10px] text-slate-400"><span>Prix unitaire</span><span className="font-semibold text-slate-200">{money(selected.basePrice,selected.currency)}</span></div>{selected.terms&&<p className="mt-3 border-t border-white/[.07] pt-3 text-[10px] text-slate-400">{selected.terms}</p>}</div>
      <div className="mt-5 space-y-4"><label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-300">Quantité</span><input type="number" min={selected.minQuantity??1} max={selected.maxQuantity??1000000} value={quantity} onChange={e=>setQuantity(Number(e.target.value))} className="h-10 w-full rounded-xl border border-white/10 bg-black/10 px-3 text-[11px] outline-none"/></label>
      {selected.requiresUrl&&<label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-300">URL cible requise</span><input value={targetUrl} onChange={e=>setTargetUrl(e.target.value)} type="url" placeholder="https://" className="h-10 w-full rounded-xl border border-white/10 bg-black/10 px-3 text-[11px] outline-none"/></label>}
      <label className="block"><span className="mb-2 block text-[10px] font-semibold text-slate-300">Note facultative</span><textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1000} rows={3} className="w-full rounded-xl border border-white/10 bg-black/10 p-3 text-[11px] outline-none" placeholder="Précisions utiles…"/></label></div>
      {error&&<div role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-[10px] text-rose-200">{error}</div>}
      <div className="mt-5 flex items-center justify-between gap-3"><div><div className="text-[9px] text-slate-500">Estimation totale</div><div className="mt-1 text-[15px] font-bold">{selected.basePrice===null?"À déterminer":money((Number(selected.basePrice)*quantity).toFixed(4),selected.currency)}</div></div><button onClick={submitOrder} disabled={submitting||!organizationId||!Number.isInteger(quantity)||quantity<1||(selected.requiresUrl&&!targetUrl.trim())} className="rounded-xl bg-[#b7f36b] px-4 py-3 text-[10px] font-bold text-[#14200b] disabled:opacity-40">{submitting?"Enregistrement…":"Confirmer"}</button></div>
      <p className="mt-3 text-[9px] leading-relaxed text-slate-600">Commande enregistrée en attente de vérification. Aucun débit ni lancement automatique.</p>
    </section></div>}
    {success&&<div role="status" className="fixed bottom-5 right-5 z-50 flex max-w-sm items-start gap-2 rounded-xl border border-emerald-400/20 bg-[#102019] p-4 text-[11px] text-emerald-200"><CheckCircle2 size={15}/>{success}</div>}
  </main>;
}
