"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity, ArrowLeft, BriefcaseBusiness, CalendarClock, FileText,
  RefreshCw, Target, TrendingUp, Layers3, CalendarDays
} from "lucide-react";

type Organization = { id: string; name: string };
type Analytics = {
  generatedAt: string;
  leads: { total: number; dueFollowUps: number; byStatus: Record<string, number>; pipelineByCurrency: { currency: string; amount: string }[] };
  orders: { total: number; byStatus: Record<string, number>; processedAmountByCurrency: { currency: string; amount: string }[] };
  campaigns: { total: number; byStatus: Record<string, number> };
  content: { total: number; byStatus: Record<string, number> };
};

const leadRows = [
  ["NEW", "Nouveaux"], ["CONTACTED", "Contactés"], ["QUALIFIED", "Qualifiés"],
  ["PROPOSAL", "Propositions"], ["WON", "Gagnés"], ["LOST", "Perdus"]
] as const;
const orderRows = [
  ["PENDING_REVIEW", "À vérifier"], ["AWAITING_PAYMENT", "En attente de paiement"],
  ["PAID", "Payées"], ["QUEUED", "En file d’attente"], ["IN_PROGRESS", "En cours"],
  ["PARTIALLY_COMPLETED", "Partiellement terminées"], ["COMPLETED", "Terminées"],
  ["FAILED", "Échouées"], ["CANCELLED", "Annulées"], ["REFUNDED", "Remboursées"]
] as const;
const campaignRows = [["DRAFT", "Brouillons"], ["READY", "Prêtes à examiner"], ["ARCHIVED", "Archivées"]] as const;
const contentRows = [["DRAFT", "Brouillons"], ["PLANNED", "Planifiés"], ["CANCELLED", "Annulés"]] as const;

function money(amount: string, currency: string) {
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(Number(amount));
  } catch {
    return Number(amount).toLocaleString("fr-FR") + " " + currency;
  }
}

function Distribution({
  title, icon: Icon, rows, values
}: {
  title: string;
  icon: React.ElementType;
  rows: readonly (readonly [string, string])[];
  values: Record<string, number>;
}) {
  const total = rows.reduce((sum, [key]) => sum + (values[key] ?? 0), 0);
  return (
    <section className="rounded-2xl border border-white/[.08] bg-[#101725] p-5 sm:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-lg border border-white/[.07] bg-white/[.035] text-[#c9f99a]"><Icon size={16}/></div>
        <div><h2 className="text-sm font-semibold text-white">{title}</h2><p className="mt-0.5 text-xs text-slate-500">{total.toLocaleString("fr-FR")} élément(s) enregistré(s)</p></div>
      </div>
      {total === 0 ? <div className="rounded-xl border border-dashed border-white/10 px-4 py-7 text-center text-xs text-slate-500">Aucune donnée enregistrée pour le moment.</div> : (
        <div className="space-y-4">
          {rows.map(([key, label]) => {
            const count = values[key] ?? 0;
            const percent = total ? (count / total) * 100 : 0;
            return (
              <div key={key}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-400">{label}</span>
                  <span className="font-semibold tabular-nums text-slate-200">{count.toLocaleString("fr-FR")} <span className="ml-1 text-[10px] font-normal text-slate-600">{Math.round(percent)}%</span></span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[.06]"><div className="h-full rounded-full bg-[#b7f36b]" style={{ width: percent + "%" }}/></div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function AnalyticsPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (preferredId?: string) => {
    setLoading(true);
    setError("");
    try {
      const orgResponse = await fetch("/api/v1/organizations", { cache: "no-store" });
      if (orgResponse.status === 401) { router.replace("/auth"); return; }
      const orgPayload = await orgResponse.json();
      if (!orgResponse.ok) throw new Error(orgPayload.error ?? "Chargement des organisations impossible.");
      const orgs: Organization[] = orgPayload.organizations ?? [];
      setOrganizations(orgs);
      const requested = preferredId ?? organizationId;
      const active = orgs.find((org) => org.id === requested) ?? orgs[0];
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

  const activeOrders = data ? ["PENDING_REVIEW", "AWAITING_PAYMENT", "PAID", "QUEUED", "IN_PROGRESS", "PARTIALLY_COMPLETED"]
    .reduce((sum, status) => sum + (data.orders.byStatus[status] ?? 0), 0) : 0;
  const activeLeads = data ? ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL"]
    .reduce((sum, status) => sum + (data.leads.byStatus[status] ?? 0), 0) : 0;
  const dateLabel = data ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(data.generatedAt)) : "";

  return (
    <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-7 lg:px-9">
      <div className="mx-auto max-w-[1400px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <button onClick={() => router.push("/")} className="mb-5 inline-flex items-center gap-2 text-xs text-slate-500 transition hover:text-white"><ArrowLeft size={14}/> Tableau de bord</button>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.18em] text-[#c9f99a]"><Activity size={14}/> PILOTAGE / PERFORMANCE</div>
            <h1 className="font-[Manrope] text-3xl font-bold tracking-tight text-white">Analyses commerciales</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">Une lecture consolidée de votre activité commerciale, à partir des enregistrements de votre organisation.</p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="analytics-organization" className="sr-only">Organisation</label>
            <select id="analytics-organization" value={organizationId} onChange={(event) => { setOrganizationId(event.target.value); void load(event.target.value); }} className="h-10 min-w-[180px] rounded-lg border border-white/10 bg-[#111827] px-3 text-xs text-slate-200">
              {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
            </select>
            <button onClick={() => void load(organizationId)} disabled={loading} aria-label="Actualiser les analyses" className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-40"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/></button>
          </div>
        </header>

        {error && <div role="alert" className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
        {loading && !data ? <div className="rounded-2xl border border-white/[.08] bg-[#101725] px-6 py-16 text-center text-sm text-slate-500">Calcul des indicateurs…</div>
        : !data ? <div className="rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center text-sm text-slate-500">Aucune organisation disponible.</div>
        : <>
          <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Prospects actifs", value: activeLeads, detail: data.leads.total + " au total", icon: BriefcaseBusiness },
              { label: "Relances à effectuer", value: data.leads.dueFollowUps, detail: "Échéance atteinte ou dépassée", icon: CalendarClock },
              { label: "Commandes actives", value: activeOrders, detail: data.orders.total + " enregistrées", icon: FileText },
              { label: "Campagnes préparées", value: data.campaigns.total, detail: data.content.total + " contenus enregistrés", icon: Target }
            ].map((metric) => <article key={metric.label} className="rounded-2xl border border-white/[.08] bg-[#101725] p-5">
              <div className="flex items-center justify-between gap-3"><span className="text-xs font-medium text-slate-400">{metric.label}</span><span className="grid h-9 w-9 place-items-center rounded-lg border border-white/[.07] bg-white/[.035] text-slate-400"><metric.icon size={16}/></span></div>
              <div className="mt-4 font-[Manrope] text-3xl font-bold tabular-nums text-white">{metric.value.toLocaleString("fr-FR")}</div>
              <p className="mt-1 text-xs text-slate-500">{metric.detail}</p>
            </article>)}
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Distribution title="Pipeline prospects" icon={TrendingUp} rows={leadRows} values={data.leads.byStatus}/>
            <Distribution title="Cycle des commandes" icon={FileText} rows={orderRows} values={data.orders.byStatus}/>
            <Distribution title="État des campagnes" icon={Target} rows={campaignRows} values={data.campaigns.byStatus}/>
            <Distribution title="Calendrier éditorial" icon={CalendarDays} rows={contentRows} values={data.content.byStatus}/>
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-white/[.08] bg-[#101725] p-5 sm:p-6">
              <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-lg border border-white/[.07] bg-white/[.035] text-[#c9f99a]"><BriefcaseBusiness size={16}/></div><div><h2 className="text-sm font-semibold text-white">Valeur du pipeline</h2><p className="mt-0.5 text-xs text-slate-500">Prospects non gagnés et non perdus</p></div></div>
              <div className="mt-5 space-y-3">{data.leads.pipelineByCurrency.length ? data.leads.pipelineByCurrency.map((row) => <div key={row.currency} className="flex items-center justify-between gap-3 border-b border-white/[.06] pb-3 last:border-0"><span className="text-xs text-slate-400">{row.currency}</span><span className="text-lg font-semibold tabular-nums text-white">{money(row.amount, row.currency)}</span></div>) : <p className="py-4 text-xs text-slate-500">Aucune valeur estimée n’a été enregistrée.</p>}</div>
            </section>
            <section className="rounded-2xl border border-white/[.08] bg-[#101725] p-5 sm:p-6">
              <div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-lg border border-white/[.07] bg-white/[.035] text-[#c9f99a]"><Layers3 size={16}/></div><div><h2 className="text-sm font-semibold text-white">Commandes traitées</h2><p className="mt-0.5 text-xs text-slate-500">Montants des commandes payées ou en traitement</p></div></div>
              <div className="mt-5 space-y-3">{data.orders.processedAmountByCurrency.length ? data.orders.processedAmountByCurrency.map((row) => <div key={row.currency} className="flex items-center justify-between gap-3 border-b border-white/[.06] pb-3 last:border-0"><span className="text-xs text-slate-400">{row.currency}</span><span className="text-lg font-semibold tabular-nums text-white">{money(row.amount, row.currency)}</span></div>) : <p className="py-4 text-xs text-slate-500">Aucun montant payé ou traité n’est enregistré.</p>}</div>
            </section>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] pt-4 text-[11px] text-slate-600">
            <span>Données calculées à {dateLabel}.</span>
            <span>Les performances des réseaux sociaux restent indisponibles tant que les connexions officielles ne sont pas activées.</span>
          </div>
        </>}
      </div>
    </main>
  );
}
