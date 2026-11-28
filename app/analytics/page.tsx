"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ArrowLeft, BriefcaseBusiness, CalendarClock, FileText, RefreshCw, Target, TrendingUp } from "lucide-react";

type Organization = { id: string; name: string };
type Analytics = {
  generatedAt: string;
  leads: { total: number; dueFollowUps: number; byStatus: Record<string, number>; pipelineByCurrency: { currency: string; amount: string }[] };
  orders: { total: number; byStatus: Record<string, number>; processedAmountByCurrency: { currency: string; amount: string }[] };
  campaigns: { total: number; byStatus: Record<string, number> };
  content: { total: number; byStatus: Record<string, number> };
};
const leadLabels: Record<string, string> = { NEW: "Nouveaux", CONTACTED: "Contactés", QUALIFIED: "Qualifiés", PROPOSAL: "Propositions", WON: "Gagnés", LOST: "Perdus" };
const orderLabels: Record<string, string> = { PENDING_REVIEW: "À vérifier", AWAITING_PAYMENT: "En attente de paiement", PAID: "Payées", QUEUED: "En file", IN_PROGRESS: "En cours", COMPLETED: "Terminées", PARTIALLY_COMPLETED: "Partiellement terminées", FAILED: "Échouées", CANCELLED: "Annulées", REFUNDED: "Remboursées" };
const money = (amount: string, currency: string) => new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(Number(amount));

export default function AnalyticsPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const orgResponse = await fetch("/api/v1/organizations", { cache: "no-store" });
      if (orgResponse.status === 401) { router.replace("/auth"); return; }
      const orgPayload = await orgResponse.json();
      if (!orgResponse.ok) throw new Error(orgPayload.error ?? "Chargement des organisations impossible.");
      const orgs: Organization[] = orgPayload.organizations ?? [];
      setOrganizations(orgs);
      const active = orgs.find((org) => org.id === organizationId) ?? orgs[0];
      if (!active) { setData(null); setOrganizationId(""); return; }
      setOrganizationId(active.id);
      const response = await fetch("/api/v1/analytics/overview?organizationId=" + encodeURIComponent(active.id), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Chargement des analyses impossible.");
      setData(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, router]);

  useEffect(() => { void load(); }, [load]);

  const activeOrders = data ? Object.entries(data.orders.byStatus)
    .filter(([status]) => ["PENDING_REVIEW", "AWAITING_PAYMENT", "PAID", "QUEUED", "IN_PROGRESS", "PARTIALLY_COMPLETED"].includes(status))
    .reduce((sum, [, count]) => sum + count, 0) : 0;
  const activeLeads = data ? Object.entries(data.leads.byStatus)
    .filter(([status]) => ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL"].includes(status))
    .reduce((sum, [, count]) => sum + count, 0) : 0;

  return (
    <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.2em] text-[#c9f99a]"><Activity size={14}/> PILOTAGE / PERFORMANCE</div><h1 className="text-2xl font-extrabold">Analyses commerciales</h1><p className="mt-1 text-[11px] text-slate-500">Indicateurs issus des données réellement enregistrées dans votre espace.</p></div>
          <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button>
        </header>
        {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] p-4">
          <label htmlFor="organization" className="text-[10px] font-semibold text-slate-400">Organisation</label>
          <select id="organization" value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} className="min-w-[220px] rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select>
          <button onClick={() => void load()} aria-label="Actualiser" className="ml-auto rounded-lg border border-white/10 p-2 text-slate-400"><RefreshCw size={14}/></button>
        </div>
        {loading ? <p className="py-16 text-center text-[11px] text-slate-500">Calcul des indicateurs…</p> : !data ? <div className="rounded-2xl border border-white/[.08] p-10 text-center text-[11px] text-slate-500">Aucune organisation disponible.</div> :
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex items-center justify-between text-slate-500"><span className="text-[10px]">Prospects actifs</span><BriefcaseBusiness size={15}/></div><p className="mt-3 text-2xl font-bold">{activeLeads}</p><p className="mt-1 text-[9px] text-slate-600">{data.leads.total} au total</p></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex items-center justify-between text-slate-500"><span className="text-[10px]">Relances à effectuer</span><CalendarClock size={15}/></div><p className="mt-3 text-2xl font-bold">{data.leads.dueFollowUps}</p><p className="mt-1 text-[9px] text-slate-600">Échéance atteinte ou dépassée</p></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex items-center justify-between text-slate-500"><span className="text-[10px]">Commandes actives</span><FileText size={15}/></div><p className="mt-3 text-2xl font-bold">{activeOrders}</p><p className="mt-1 text-[9px] text-slate-600">{data.orders.total} enregistrées</p></div>
              <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><div className="flex items-center justify-between text-slate-500"><span className="text-[10px]">Campagnes planifiées</span><Target size={15}/></div><p className="mt-3 text-2xl font-bold">{data.campaigns.total}</p><p className="mt-1 text-[9px] text-slate-600">{data.content.total} contenus au calendrier</p></div>
            </div>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5"><h2 className="mb-4 flex items-center gap-2 text-[12px] font-bold"><TrendingUp size={14}/> Pipeline prospects</h2>
                <div className="space-y-3">{Object.entries(leadLabels).map(([status, title]) => <div key={status} className="flex items-center justify-between text-[10px]"><span className="text-slate-400">{title}</span><span className="font-semibold tabular-nums">{data.leads.byStatus[status] ?? 0}</span></div>)}</div>
                <div className="mt-5 border-t border-white/[.07] pt-4"><p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Valeur estimée encore active</p>{data.leads.pipelineByCurrency.length ? data.leads.pipelineByCurrency.map((row) => <p key={row.currency} className="text-sm font-bold">{money(row.amount, row.currency)}</p>) : <p className="text-[10px] text-slate-600">Aucune valeur estimée enregistrée.</p>}</div>
              </section>
              <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-5"><h2 className="mb-4 flex items-center gap-2 text-[12px] font-bold"><FileText size={14}/> Commandes par statut</h2>
                <div className="space-y-3">{Object.entries(orderLabels).map(([status, title]) => <div key={status} className="flex items-center justify-between text-[10px]"><span className="text-slate-400">{title}</span><span className="font-semibold tabular-nums">{data.orders.byStatus[status] ?? 0}</span></div>)}</div>
                <div className="mt-5 border-t border-white/[.07] pt-4"><p className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Montant des commandes payées ou traitées</p>{data.orders.processedAmountByCurrency.length ? data.orders.processedAmountByCurrency.map((row) => <p key={row.currency} className="text-sm font-bold">{money(row.amount, row.currency)}</p>) : <p className="text-[10px] text-slate-600">Aucun montant payé ou traité enregistré.</p>}</div>
              </section>
            </div>
            <p className="mt-5 text-[9px] text-slate-600">Données calculées à {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.generatedAt))}. Aucun chiffre de démonstration ni métrique sociale inventée.</p>
          </>}
      </div>
    </main>
  );
}
