"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft, RefreshCw, Search, Package, Clock3, CheckCircle2,
  AlertCircle, ChevronRight, ExternalLink, X, ShieldCheck, Filter
} from "lucide-react";

type Organization = { id: string; name: string; slug: string; role: string };
type OrderItem = {
  id: string; serviceName: string; serviceSlug: string; platformName: string;
  categoryName: string; fulfillmentMode: string; quantity: number;
  unitPrice: string | null; currency: string; targetUrl: string | null;
};
type OrderEvent = {
  id: string; status: string; actorType: string; message: string | null; createdAt: string;
};
type Order = {
  id: string; status: string; currency: string; totalAmount: string | null;
  customerNote: string | null; createdAt: string; updatedAt: string;
  items: OrderItem[]; events?: OrderEvent[];
};
const statusMeta: Record<string, { label: string; tone: string }> = {
  PENDING_REVIEW: { label: "À vérifier", tone: "border-amber-400/20 bg-amber-400/10 text-amber-300" },
  AWAITING_PAYMENT: { label: "En attente de paiement", tone: "border-orange-400/20 bg-orange-400/10 text-orange-300" },
  PAID: { label: "Payée", tone: "border-sky-400/20 bg-sky-400/10 text-sky-300" },
  QUEUED: { label: "En file d'attente", tone: "border-violet-400/20 bg-violet-400/10 text-violet-300" },
  IN_PROGRESS: { label: "En cours", tone: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300" },
  COMPLETED: { label: "Terminée", tone: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" },
  PARTIALLY_COMPLETED: { label: "Partiellement terminée", tone: "border-lime-400/20 bg-lime-400/10 text-lime-300" },
  FAILED: { label: "Échec", tone: "border-rose-400/20 bg-rose-400/10 text-rose-300" },
  CANCELLED: { label: "Annulée", tone: "border-slate-400/20 bg-slate-400/10 text-slate-300" },
  REFUNDED: { label: "Remboursée", tone: "border-slate-400/20 bg-slate-400/10 text-slate-300" },
};
const transitions: Record<string, string[]> = {
  PENDING_REVIEW: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["CANCELLED"],
  QUEUED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "PARTIALLY_COMPLETED", "FAILED"],
  PARTIALLY_COMPLETED: ["COMPLETED", "FAILED"],
  FAILED: ["QUEUED", "CANCELLED"],
};
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });
function money(value: string | null, currency: string) {
  if (value === null) return "À déterminer";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount)
    : "—";
}
function Status({ value }: { value: string }) {
  const meta = statusMeta[value] ?? { label: value, tone: "border-white/10 bg-white/5 text-slate-300" };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${meta.tone}`}>{meta.label}</span>;
}
function shortId(id: string) { return id.slice(-8).toUpperCase(); }

export default function OrdersPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  const loadOrders = useCallback(async (orgId: string) => {
    const response = await fetch(`/api/v1/orders?organizationId=${encodeURIComponent(orgId)}`, { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || "Impossible de charger les commandes.");
    setOrders(payload.orders ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meResponse, orgResponse] = await Promise.all([
          fetch("/api/v1/auth/me", { cache: "no-store" }),
          fetch("/api/v1/organizations", { cache: "no-store" }),
        ]);
        if (!meResponse.ok) { router.replace("/auth"); return; }
        if (!orgResponse.ok) throw new Error("Impossible de charger votre espace entreprise.");
        const payload = await orgResponse.json();
        const list: Organization[] = payload.organizations ?? [];
        if (!active) return;
        setOrganizations(list);
        if (list.length) {
          setOrganizationId(list[0].id);
          await loadOrders(list[0].id);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [router, loadOrders]);

  const refresh = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true); setError("");
    try { await loadOrders(organizationId); }
    catch (err) { setError(err instanceof Error ? err.message : "Actualisation impossible."); }
    finally { setLoading(false); }
  }, [organizationId, loadOrders]);

  async function changeOrganization(nextId: string) {
    setOrganizationId(nextId); setSelected(null); setLoading(true); setError("");
    try { await loadOrders(nextId); }
    catch (err) { setError(err instanceof Error ? err.message : "Impossible de charger les commandes."); }
    finally { setLoading(false); }
  }

  async function openOrder(orderId: string) {
    setDetailLoading(true); setError("");
    try {
      const response = await fetch(`/api/v1/orders/${encodeURIComponent(orderId)}?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Impossible de charger le détail.");
      setSelected(payload.order);
    } catch (err) { setError(err instanceof Error ? err.message : "Impossible de charger le détail."); }
    finally { setDetailLoading(false); }
  }

  async function updateStatus(nextStatus: string) {
    if (!selected || !organizationId) return;
    setActionBusy(true); setActionMessage("");
    try {
      const response = await fetch(`/api/v1/orders/${encodeURIComponent(selected.id)}/status`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, status: nextStatus }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Transition refusée.");
      await Promise.all([loadOrders(organizationId), openOrder(selected.id)]);
      setActionMessage("Statut mis à jour et événement enregistré.");
    } catch (err) { setActionMessage(err instanceof Error ? err.message : "Mise à jour impossible."); }
    finally { setActionBusy(false); }
  }

  const filteredOrders = useMemo(() => orders.filter(order => {
    const statusMatch = filter === "ALL" || order.status === filter;
    const term = search.trim().toLowerCase();
    const textMatch = !term || order.id.toLowerCase().includes(term) ||
      order.items.some(item => item.serviceName.toLowerCase().includes(term) || item.platformName.toLowerCase().includes(term));
    return statusMatch && textMatch;
  }), [orders, filter, search]);
  const canManage = ["OWNER", "ADMIN", "MANAGER"].includes(organizations.find(org => org.id === organizationId)?.role ?? "");

  return <main className="min-h-screen bg-[#090d16] text-slate-100">
    <header className="sticky top-0 z-20 border-b border-white/[.07] bg-[#090d16]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[70px] max-w-[1440px] items-center justify-between px-4 sm:px-7">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push("/")} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-slate-300 hover:bg-white/5" aria-label="Retour au tableau de bord"><ArrowLeft size={16}/></button>
          <div><div className="text-[13px] font-bold tracking-wide">FARELL<span className="text-[#b7f36b]">BOOST</span></div><div className="mt-0.5 text-[10px] text-slate-500">Gestion des commandes</div></div>
        </div>
        <button onClick={refresh} disabled={loading || !organizationId} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 hover:bg-white/5 disabled:opacity-40"><RefreshCw size={13} className={loading ? "animate-spin" : ""}/> Actualiser</button>
      </div>
    </header>
    <div className="dashboard-grid min-h-[calc(100vh-70px)] px-4 py-8 sm:px-7">
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div><div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-semibold tracking-wide text-[#c9f99a]"><Package size={11}/> ESPACE BUSINESS</div><h1 className="font-[Manrope] text-2xl font-extrabold tracking-tight sm:text-3xl">Commandes</h1><p className="mt-2 max-w-xl text-[11px] leading-relaxed text-slate-500">Suivez les demandes, vérifiez les prestations et conservez l'historique de chaque changement.</p></div>
          {organizations.length > 1 && <select value={organizationId} onChange={e => changeOrganization(e.target.value)} className="h-10 rounded-xl border border-white/10 bg-[#111a2a] px-3 text-xs text-slate-200 outline-none">{organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}</select>}
        </div>
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="glass rounded-2xl p-4"><div className="text-[10px] text-slate-500">Commandes chargées</div><div className="mt-2 text-2xl font-bold">{orders.length}</div><div className="mt-1 text-[9px] text-slate-600">50 dernières au maximum</div></div>
          <div className="glass rounded-2xl p-4"><div className="text-[10px] text-slate-500">À vérifier</div><div className="mt-2 text-2xl font-bold text-amber-300">{orders.filter(o => o.status === "PENDING_REVIEW").length}</div><div className="mt-1 text-[9px] text-slate-600">En attente de contrôle</div></div>
          <div className="glass rounded-2xl p-4"><div className="text-[10px] text-slate-500">En cours</div><div className="mt-2 text-2xl font-bold text-cyan-300">{orders.filter(o => ["QUEUED","IN_PROGRESS","PARTIALLY_COMPLETED"].includes(o.status)).length}</div><div className="mt-1 text-[9px] text-slate-600">Traitement non terminé</div></div>
        </div>
        <section className="glass overflow-hidden rounded-2xl">
          <div className="flex flex-col gap-3 border-b border-white/[.07] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><h2 className="text-[13px] font-semibold">Historique des commandes</h2><p className="mt-1 text-[10px] text-slate-500">{filteredOrders.length} résultat(s)</p></div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ID, prestation, plateforme…" className="h-9 w-full rounded-xl border border-white/10 bg-black/10 pl-9 pr-3 text-[10px] outline-none placeholder:text-slate-600 focus:border-[#b7f36b]/40 sm:w-56"/></div>
              <div className="relative"><Filter size={12} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><select value={filter} onChange={e=>setFilter(e.target.value)} className="h-9 w-full appearance-none rounded-xl border border-white/10 bg-[#111a2a] pl-8 pr-3 text-[10px] text-slate-300 outline-none sm:w-48"><option value="ALL">Tous les statuts</option>{Object.entries(statusMeta).map(([value,meta])=><option key={value} value={value}>{meta.label}</option>)}</select></div>
            </div>
          </div>
          {error && <div role="alert" className="m-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[11px] text-rose-200">{error}</div>}
          {loading ? <div className="grid min-h-56 place-items-center text-xs text-slate-500"><RefreshCw size={18} className="mb-3 animate-spin"/>Chargement des commandes…</div>
          : organizations.length === 0 ? <div className="grid min-h-64 place-items-center px-6 text-center"><div><ShieldCheck size={25} className="mx-auto text-slate-500"/><h3 className="mt-3 text-sm font-semibold">Aucun espace entreprise</h3><p className="mt-1 text-[11px] text-slate-500">Votre compte n'est associé à aucune organisation.</p></div></div>
          : filteredOrders.length === 0 ? <div className="grid min-h-64 place-items-center px-6 text-center"><div><Package size={26} className="mx-auto text-slate-500"/><h3 className="mt-3 text-sm font-semibold">{orders.length ? "Aucun résultat" : "Aucune commande pour le moment"}</h3><p className="mt-1 max-w-sm text-[11px] leading-relaxed text-slate-500">{orders.length ? "Modifiez votre recherche ou le filtre de statut." : "Les commandes enregistrées apparaîtront ici. Aucune donnée de démonstration n'est affichée."}</p></div></div>
          : <div className="divide-y divide-white/[.06]">{filteredOrders.map(order => <button key={order.id} onClick={() => openOrder(order.id)} className="flex w-full flex-col gap-3 px-4 py-4 text-left transition hover:bg-white/[.025] sm:flex-row sm:items-center sm:px-5">
            <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-200">CMD-{shortId(order.id)}</span><Status value={order.status}/></div><div className="mt-1.5 truncate text-[11px] text-slate-300">{order.items.map(i=>i.serviceName).join(", ") || "Prestation inconnue"}</div><div className="mt-1 text-[9px] text-slate-600">{order.items[0]?.platformName ?? "—"} · {order.items.reduce((sum,i)=>sum+i.quantity,0)} unité(s)</div></div>
            <div className="flex items-center justify-between gap-5 sm:justify-end"><div className="sm:text-right"><div className="text-[11px] font-semibold text-slate-200">{money(order.totalAmount,order.currency)}</div><div className="mt-1 text-[9px] text-slate-500">{dateFormat.format(new Date(order.createdAt))}</div></div><ChevronRight size={16} className="text-slate-600"/></div>
          </button>)}</div>}
        </section>
        <div className="mt-4 flex items-center gap-2 text-[9px] text-slate-600"><ShieldCheck size={12}/> Accès isolé par organisation · Modifications de statut journalisées · Paiements non activés</div>
      </div>
    </div>
    <AnimatePresence>
      {selected && <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 z-40 flex justify-end bg-black/65" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null);}}>
        <motion.aside initial={{x:420}} animate={{x:0}} exit={{x:420}} transition={{type:"spring",damping:28,stiffness:260}} className="h-full w-full max-w-[560px] overflow-y-auto border-l border-white/10 bg-[#0e1625] p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between"><div><div className="text-[10px] font-semibold tracking-widest text-[#b7f36b]">DÉTAIL DE COMMANDE</div><h2 className="mt-2 text-xl font-bold">CMD-{shortId(selected.id)}</h2><div className="mt-2"><Status value={selected.status}/></div></div><button onClick={()=>setSelected(null)} className="rounded-lg border border-white/10 p-2 text-slate-400 hover:bg-white/5" aria-label="Fermer"><X size={16}/></button></div>
          {detailLoading && <div className="mt-4 text-[10px] text-slate-500">Actualisation du détail…</div>}
          <div className="mt-7"><div className="mb-3 text-[11px] font-semibold">Prestations</div><div className="space-y-2">{selected.items.map(item=><div key={item.id} className="rounded-xl border border-white/[.08] bg-white/[.025] p-4"><div className="text-[12px] font-semibold">{item.serviceName}</div><div className="mt-1 text-[10px] text-slate-500">{item.platformName} · {item.categoryName} · Quantité : {item.quantity}</div><div className="mt-3 flex justify-between text-[10px]"><span className="text-slate-500">Prix unitaire</span><span>{money(item.unitPrice,item.currency)}</span></div>{item.targetUrl && <a href={item.targetUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-[10px] text-[#c9f99a] hover:underline">Voir la cible <ExternalLink size={11}/></a>}</div>)}</div></div>
          <div className="mt-5 rounded-xl border border-white/[.08] p-4"><div className="flex justify-between text-[10px] text-slate-400"><span>Total</span><span className="text-base font-bold text-white">{money(selected.totalAmount,selected.currency)}</span></div><div className="mt-3 flex justify-between text-[10px] text-slate-500"><span>Créée le</span><span>{dateFormat.format(new Date(selected.createdAt))}</span></div>{selected.customerNote && <p className="mt-3 border-t border-white/[.07] pt-3 text-[10px] leading-relaxed text-slate-400">Note : {selected.customerNote}</p>}</div>
          {canManage && (transitions[selected.status] ?? []).length > 0 && <div className="mt-6"><div className="mb-3 text-[11px] font-semibold">Actions de gestion</div><div className="flex flex-wrap gap-2">{transitions[selected.status].map(next=><button key={next} disabled={actionBusy} onClick={()=>updateStatus(next)} className="rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 px-3 py-2 text-[10px] font-semibold text-[#c9f99a] hover:bg-[#b7f36b]/15 disabled:opacity-40">{statusMeta[next]?.label ?? next}</button>)}</div>{actionMessage && <p role="status" className="mt-2 text-[10px] text-slate-400">{actionMessage}</p>}</div>}
          <div className="mt-7"><div className="mb-4 flex items-center gap-2 text-[11px] font-semibold"><Clock3 size={14} className="text-slate-400"/> Historique des événements</div>{selected.events?.length ? <div className="space-y-4">{selected.events.map((event,index)=><div key={event.id} className="relative flex gap-3"><div className="relative flex flex-col items-center"><div className="mt-0.5 grid h-6 w-6 place-items-center rounded-full border border-white/10 bg-white/5">{index===selected.events!.length-1?<CheckCircle2 size={12} className="text-[#b7f36b]"/>:<Clock3 size={11} className="text-slate-500"/>}</div>{index!==selected.events!.length-1&&<div className="mt-1 h-full w-px bg-white/10"/>}</div><div className="min-w-0 pb-2"><div className="flex flex-wrap items-center gap-2"><Status value={event.status}/><span className="text-[9px] text-slate-600">{event.actorType}</span></div>{event.message && <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">{event.message}</p>}<div className="mt-1 text-[9px] text-slate-600">{dateFormat.format(new Date(event.createdAt))}</div></div></div>)}</div> : <p className="text-[10px] text-slate-500">Aucun événement enregistré.</p>}</div>
        </motion.aside>
      </motion.div>}
    </AnimatePresence>
  </main>;
}
