"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ClipboardList, RefreshCw, Search, ShieldCheck } from "lucide-react";

type Order = {
  id: string; status: string; currency: string; totalAmount: string | null; customerNote: string | null;
  createdAt: string; updatedAt: string;
  organization: { id: string; name: string; slug: string };
  createdBy: { id: string; name: string; email: string };
  items: Array<{ id: string; serviceName: string; platformName: string; categoryName: string; fulfillmentMode: string; quantity: number; unitPrice: string | null; currency: string; targetUrl: string | null }>;
  events: Array<{ id: string; status: string; actorType: string; message: string | null; createdAt: string }>;
};

const labels: Record<string,string> = {
  PENDING_REVIEW:"À vérifier", AWAITING_PAYMENT:"En attente de paiement", PAID:"Payée", QUEUED:"En file d’attente",
  IN_PROGRESS:"En cours", COMPLETED:"Terminée", PARTIALLY_COMPLETED:"Partiellement terminée", FAILED:"Échec", CANCELLED:"Annulée", REFUNDED:"Remboursée",
};
const transitions: Record<string,string[]> = {
  PENDING_REVIEW:["AWAITING_PAYMENT","CANCELLED"], AWAITING_PAYMENT:["CANCELLED"], QUEUED:["IN_PROGRESS","CANCELLED"],
  IN_PROGRESS:["COMPLETED","PARTIALLY_COMPLETED","FAILED"], PARTIALLY_COMPLETED:["COMPLETED","FAILED"], FAILED:["QUEUED","CANCELLED"],
};

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders,setOrders] = useState<Order[]>([]);
  const [status,setStatus] = useState("ALL");
  const [search,setSearch] = useState("");
  const [loading,setLoading] = useState(true);
  const [busyId,setBusyId] = useState("");
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/v1/admin/orders", { cache:"no-store" });
      const payload = await response.json();
      if (response.status === 401) { router.replace("/auth"); return; }
      if (response.status === 403) { router.replace("/"); return; }
      if (!response.ok) throw new Error(payload.error ?? "Chargement impossible.");
      setOrders(payload.orders ?? []);
    } catch(e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setLoading(false); }
  },[router]);

  useEffect(()=>{ void load(); },[load]);

  const filtered = useMemo(()=>orders.filter(order=>{
    const matchesStatus=status==="ALL" || order.status===status;
    const haystack=[order.id,order.organization.name,order.createdBy.name,order.createdBy.email,...order.items.map(item=>item.serviceName)].join(" ").toLowerCase();
    return matchesStatus && haystack.includes(search.toLowerCase());
  }),[orders,status,search]);

  async function updateStatus(order: Order,nextStatus: string) {
    const confirmation = window.confirm(`Confirmer le passage de ${order.id.slice(-8).toUpperCase()} vers « ${labels[nextStatus]} » ?`);
    if (!confirmation) return;
    setBusyId(order.id); setError(""); setMessage("");
    try {
      const response = await fetch("/api/v1/admin/orders", {
        method:"PATCH", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({orderId:order.id,status:nextStatus}),
      });
      const payload=await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Modification impossible.");
      setMessage(`Commande ${order.id.slice(-8).toUpperCase()} mise à jour : ${labels[nextStatus]}.`);
      await load();
    } catch(e) { setError(e instanceof Error ? e.message : "Erreur de traitement."); }
    finally { setBusyId(""); }
  }

  const date=(value:string)=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(value));

  return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8">
    <div className="mx-auto max-w-7xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-[#c9f99a]"><ShieldCheck size={13}/> ESPACE INTERNE</div><h1 className="text-2xl font-extrabold">Traitement des commandes</h1><p className="mt-1 text-[11px] text-slate-500">File opérationnelle globale · accès personnel uniquement.</p></div>
        <div className="flex gap-2"><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><RefreshCw size={13}/> Actualiser</button><button onClick={()=>router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button></div>
      </header>
      {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
      {message&&<div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        {[{label:"Commandes visibles",value:orders.length},{label:"À vérifier",value:orders.filter(o=>o.status==="PENDING_REVIEW").length},{label:"En cours",value:orders.filter(o=>["QUEUED","IN_PROGRESS","PARTIALLY_COMPLETED"].includes(o.status)).length}].map(item=><div key={item.label} className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="text-[10px] text-slate-500">{item.label}</div><div className="mt-2 text-2xl font-bold">{loading?"—":item.value}</div></div>)}
      </section>
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher une commande, organisation ou client…" className="w-full rounded-xl border border-white/10 bg-white/[.03] py-3 pl-9 pr-3 text-[11px] outline-none focus:border-[#b7f36b]/40"/></div>
          <select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border border-white/10 bg-[#111827] px-3 py-3 text-[11px]"><option value="ALL">Tous les statuts</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
        </div>
        {loading?<div className="grid min-h-40 place-items-center text-[11px] text-slate-500">Chargement de la file…</div>
        :filtered.length===0?<div className="grid min-h-40 place-items-center text-center"><ClipboardList size={24} className="text-slate-500"/><p className="mt-3 text-[11px] text-slate-400">Aucune commande correspondant aux filtres.</p></div>
        :<div className="space-y-3">{filtered.map(order=><article key={order.id} className="rounded-xl border border-white/[.07] bg-black/10 p-4">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-100">CMD-{order.id.slice(-8).toUpperCase()}</span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-slate-300">{labels[order.status]??order.status}</span><span className="text-[9px] text-slate-600">{date(order.createdAt)}</span></div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div><div className="text-[9px] uppercase tracking-wider text-slate-600">Client / organisation</div><div className="mt-1 text-[11px] font-semibold text-slate-200">{order.createdBy.name} · {order.organization.name}</div><div className="mt-1 text-[10px] text-slate-500">{order.createdBy.email}</div></div>
                <div><div className="text-[9px] uppercase tracking-wider text-slate-600">Prestation</div>{order.items.map(item=><div key={item.id} className="mt-1 text-[10px] text-slate-300">{item.serviceName} · {item.quantity} · {item.platformName}</div>)}</div>
              </div>
              {order.customerNote&&<p className="mt-3 rounded-lg bg-white/[.03] p-2 text-[10px] text-slate-400">Note client : {order.customerNote}</p>}
              {order.items.some(item=>item.targetUrl)&&<div className="mt-2 break-all text-[9px] text-slate-500">URL cible : {order.items.map(item=>item.targetUrl).filter(Boolean).join(", ")}</div>}
              {order.totalAmount&&<div className="mt-2 text-[10px] text-slate-400">Montant indicatif enregistré : {order.totalAmount} {order.currency}</div>}
              {order.events[0]&&<div className="mt-3 text-[9px] text-slate-600">Dernier événement : {order.events[0].message??labels[order.events[0].status]} · {date(order.events[0].createdAt)}</div>}
            </div>
            <div className="flex flex-wrap gap-2 lg:max-w-[250px] lg:justify-end">{(transitions[order.status]??[]).map(next=><button key={next} disabled={busyId===order.id} onClick={()=>void updateStatus(order,next)} className="rounded-lg border border-[#b7f36b]/20 px-3 py-2 text-[9px] font-semibold text-[#d7ffad] transition hover:bg-[#b7f36b]/10 disabled:opacity-40">{busyId===order.id?"Traitement…":labels[next]}</button>)}</div>
          </div>
        </article>)}</div>}
        <div className="mt-4 flex items-center justify-between text-[9px] text-slate-600"><span>{filtered.length} commande(s) affichée(s)</span><span>Limite API : 100 commandes les plus anciennes en premier</span></div>
      </section>
    </div>
  </main>;
}
