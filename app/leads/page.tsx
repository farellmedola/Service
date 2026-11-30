"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BriefcaseBusiness, CalendarClock, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

type Organization = { id: string; name: string; role: string };
type Lead = {
  id: string; name: string; email: string | null; phone: string | null; company: string | null;
  source: string; status: string; estimatedValue: string | number | null; currency: string;
  notes: string | null; nextFollowUpAt: string | null; createdAt: string; updatedAt: string;
};
const statuses = [
  ["NEW", "Nouveau"], ["CONTACTED", "Contacté"], ["QUALIFIED", "Qualifié"],
  ["PROPOSAL", "Proposition"], ["WON", "Gagné"], ["LOST", "Perdu"],
];
const sources = [
  ["MANUAL", "Ajout manuel"], ["WEBSITE", "Site web"], ["SOCIAL", "Réseaux sociaux"],
  ["REFERRAL", "Recommandation"], ["CAMPAIGN", "Campagne"], ["OTHER", "Autre"],
];
const managers = ["OWNER", "ADMIN", "MANAGER"];
const label = (values: string[][], key: string) => values.find(([value]) => value === key)?.[1] ?? key;

function formatCurrency(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toLocaleString("fr-FR")} ${currency}`;
  }
}

export default function LeadsPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [role, setRole] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [source, setSource] = useState("MANUAL");
  const [value, setValue] = useState("");
  const [currency, setCurrency] = useState("XAF");
  const [followUp, setFollowUp] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const orgRes = await fetch("/api/v1/organizations", { cache: "no-store" });
      if (orgRes.status === 401) { router.replace("/auth"); return; }
      const orgData = await orgRes.json();
      if (!orgRes.ok) throw new Error(orgData.error ?? "Chargement des organisations impossible.");
      const orgs: Organization[] = orgData.organizations ?? [];
      setOrganizations(orgs);
      const active = orgs.find((org) => org.id === organizationId) ?? orgs[0];
      if (!active) { setLeads([]); setOrganizationId(""); setRole(""); return; }
      setOrganizationId(active.id);
      setRole(active.role);
      const response = await fetch("/api/v1/leads?organizationId=" + encodeURIComponent(active.id), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Chargement des prospects impossible.");
      setLeads(data.leads ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, router]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return leads;
    return leads.filter((lead) =>
      [lead.name, lead.email, lead.phone, lead.company, lead.notes].some((value) => value?.toLowerCase().includes(term)),
    );
  }, [leads, query]);

  async function createLead(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/v1/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId, name, email: email.trim() || null, phone: phone.trim() || null,
          company: company.trim() || null, source, estimatedValue: value.trim() ? Number(value) : null,
          currency, nextFollowUpAt: followUp ? new Date(followUp).toISOString() : null,
          notes: notes.trim() || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Création impossible.");
      setName(""); setEmail(""); setPhone(""); setCompany(""); setValue(""); setFollowUp(""); setNotes("");
      setMessage("Prospect ajouté au pipeline.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d’enregistrement.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(leadId: string, status: string) {
    setError(""); setMessage("");
    try {
      const response = await fetch("/api/v1/leads/" + encodeURIComponent(leadId) + "?organizationId=" + encodeURIComponent(organizationId), {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Modification impossible.");
      setMessage("Étape du pipeline mise à jour.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de modification.");
    }
  }

  async function removeLead(leadId: string) {
    if (!window.confirm("Supprimer définitivement ce prospect ?")) return;
    try {
      const response = await fetch("/api/v1/leads/" + encodeURIComponent(leadId) + "?organizationId=" + encodeURIComponent(organizationId), { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Suppression impossible.");
      setMessage("Prospect supprimé.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de suppression.");
    }
  }

  const pipelineTotals = leads.filter((lead) => !["WON", "LOST"].includes(lead.status) && lead.estimatedValue !== null)
    .reduce<Record<string, number>>((totals, lead) => {
      totals[lead.currency] = (totals[lead.currency] ?? 0) + Number(lead.estimatedValue);
      return totals;
    }, {});
  const wonCount = leads.filter((lead) => lead.status === "WON").length;

  return (
    <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.2em] text-[#c9f99a]"><BriefcaseBusiness size={14}/> WORKSPACE / SALES</div>
            <h1 className="text-2xl font-extrabold">Prospects & CRM</h1>
            <p className="mt-1 text-[11px] text-slate-500">Centralisez les contacts et suivez leur progression commerciale.</p>
          </div>
          <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button>
        </header>

        {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
        {message && <div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}

        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] p-4">
          <label className="text-[10px] font-semibold text-slate-400" htmlFor="organization">Organisation</label>
          <select id="organization" value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} className="min-w-[220px] rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">
            {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
          </select>
          <button onClick={() => void load()} aria-label="Actualiser" className="ml-auto rounded-lg border border-white/10 p-2 text-slate-400"><RefreshCw size={14}/></button>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><p className="text-[10px] text-slate-500">Prospects enregistrés</p><p className="mt-2 text-2xl font-bold">{leads.length}</p></div>
          <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><p className="text-[10px] text-slate-500">Valeur estimée du pipeline actif</p><div className="mt-2 space-y-1">{Object.entries(pipelineTotals).length ? Object.entries(pipelineTotals).map(([code, amount]) => <p key={code} className="text-lg font-bold">{formatCurrency(amount, code)}</p>) : <p className="text-lg font-bold">—</p>}</div></div>
          <div className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><p className="text-[10px] text-slate-500">Opportunités gagnées</p><p className="mt-2 text-2xl font-bold">{wonCount}</p></div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0 rounded-2xl border border-white/[.08] bg-[#101725] p-4 sm:p-5">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-sm font-semibold text-white">Pipeline commercial</h2><p className="mt-1 text-xs text-slate-500">Faites avancer les opportunités entre les étapes. Glissez une fiche ou utilisez son menu d’étape.</p></div>
              <div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un prospect…" className="h-10 w-60 rounded-lg border border-white/10 bg-[#0b111c] pl-9 pr-3 text-xs outline-none focus:border-[#b7f36b]/40"/></div>
            </div>
            {loading ? <p className="py-12 text-center text-sm text-slate-500">Chargement du pipeline…</p> :
              filtered.length === 0 ? <div className="py-14 text-center"><BriefcaseBusiness size={26} className="mx-auto mb-3 text-slate-600"/><p className="text-sm font-semibold text-slate-300">Aucun prospect trouvé</p><p className="mt-1 text-xs text-slate-500">Ajoutez un contact ou modifiez votre recherche.</p></div> :
              <div className="grid auto-cols-[minmax(245px,1fr)] grid-flow-col gap-3 overflow-x-auto pb-3">
                {statuses.map(([stage, title]) => {
                  const stageLeads = filtered.filter((lead) => lead.status === stage);
                  return <div key={stage} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const leadId = event.dataTransfer.getData("text/plain"); if (leadId && managers.includes(role)) void changeStatus(leadId, stage); }} className="min-h-[330px] rounded-xl border border-white/[.07] bg-[#0b111c] p-3">
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/[.07] pb-3"><div className="text-xs font-semibold text-slate-200">{title}</div><span className="rounded-md bg-white/[.06] px-2 py-1 text-[10px] tabular-nums text-slate-400">{stageLeads.length}</span></div>
                    <div className="space-y-2">
                      {stageLeads.map((lead) => <article key={lead.id} draggable={managers.includes(role)} onDragStart={(event) => event.dataTransfer.setData("text/plain", lead.id)} className="rounded-lg border border-white/[.08] bg-[#141e2d] p-3 shadow-sm transition hover:border-white/[.16]">
                        <div className="flex items-start justify-between gap-2"><h3 className="min-w-0 text-xs font-semibold leading-5 text-slate-100">{lead.name}</h3>{lead.company && <span className="max-w-[92px] truncate rounded bg-white/[.05] px-1.5 py-1 text-[9px] text-slate-500">{lead.company}</span>}</div>
                        {(lead.email || lead.phone) && <p className="mt-1.5 break-all text-[10px] leading-relaxed text-slate-500">{[lead.email, lead.phone].filter(Boolean).join(" · ")}</p>}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[.06] pt-2.5">
                          <span className="text-[10px] font-semibold tabular-nums text-[#d7ffad]">{lead.estimatedValue !== null ? formatCurrency(Number(lead.estimatedValue), lead.currency) : "Valeur non définie"}</span>
                          <span className="text-[9px] text-slate-600">{label(sources, lead.source)}</span>
                        </div>
                        {lead.nextFollowUpAt && <div className="mt-2 flex items-center gap-1.5 text-[9px] text-slate-500"><CalendarClock size={11}/> Relance : {new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" }).format(new Date(lead.nextFollowUpAt))}</div>}
                        {lead.notes && <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-slate-500">{lead.notes}</p>}
                        {managers.includes(role) && <div className="mt-3 flex items-center gap-2"><label className="sr-only" htmlFor={"status-" + lead.id}>{"Déplacer " + lead.name}</label><select id={"status-" + lead.id} value={lead.status} onChange={(event) => void changeStatus(lead.id, event.target.value)} className="h-8 min-w-0 flex-1 rounded-md border border-white/10 bg-[#0b111c] px-2 text-[10px] text-slate-300">{statuses.map(([value, labelText]) => <option key={value} value={value}>{labelText}</option>)}</select><button onClick={() => void removeLead(lead.id)} aria-label={"Supprimer " + lead.name} className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-rose-300/15 text-rose-200 hover:bg-rose-400/10"><Trash2 size={12}/></button></div>}
                      </article>)}
                      {stageLeads.length === 0 && <div className="rounded-lg border border-dashed border-white/[.08] px-3 py-7 text-center text-[10px] text-slate-600">Déposez une opportunité ici</div>}
                    </div>
                  </div>;
                })}
              </div>}
            <p className="mt-2 text-[10px] text-slate-600">Le déplacement met à jour le statut enregistré dans votre organisation. Les opportunités gagnées et perdues restent visibles dans le pipeline.</p>
          </section>

          <section className="h-fit rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-5">
            <h2 className="mb-4 flex items-center gap-2 text-[13px] font-bold"><Plus size={15}/> Nouveau prospect</h2>
            {!managers.includes(role) ? <p className="text-[10px] leading-relaxed text-slate-500">L’ajout de prospects est réservé aux propriétaires, administrateurs et responsables de l’organisation.</p> :
              <form onSubmit={createLead} className="space-y-3">
                <div><label className="mb-1.5 block text-[10px] text-slate-400">Nom du contact</label><input required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <div><label className="mb-1.5 block text-[10px] text-slate-400">E-mail</label><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                  <div><label className="mb-1.5 block text-[10px] text-slate-400">Téléphone</label><input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                </div>
                <p className="text-[9px] text-slate-600">Renseignez au moins un e-mail ou un téléphone.</p>
                <div><label className="mb-1.5 block text-[10px] text-slate-400">Entreprise (facultatif)</label><input value={company} onChange={(event) => setCompany(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                <div><label className="mb-1.5 block text-[10px] text-slate-400">Source</label><select value={source} onChange={(event) => setSource(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{sources.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select></div>
                <div className="grid grid-cols-[1fr_90px] gap-2">
                  <div><label className="mb-1.5 block text-[10px] text-slate-400">Valeur estimée</label><input type="number" min="0" step="0.01" value={value} onChange={(event) => setValue(event.target.value)} placeholder="0" className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                  <div><label className="mb-1.5 block text-[10px] text-slate-400">Devise</label><select value={currency} onChange={(event) => setCurrency(event.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-2 py-2.5 text-[11px]"><option>XAF</option><option>EUR</option><option>USD</option></select></div>
                </div>
                <div><label className="mb-1.5 block text-[10px] text-slate-400">Prochaine relance</label><input type="datetime-local" value={followUp} onChange={(event) => setFollowUp(event.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                <div><label className="mb-1.5 block text-[10px] text-slate-400">Notes</label><textarea rows={3} maxLength={5000} value={notes} onChange={(event) => setNotes(event.target.value)} className="w-full resize-y rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
                <button disabled={busy || !organizationId} className="w-full rounded-xl bg-[#c9f99a] px-4 py-3 text-[10px] font-bold text-[#10170a] disabled:opacity-50">{busy ? "Enregistrement…" : "Ajouter au pipeline"}</button>
              </form>}
          </section>
        </div>
        <p className="mt-5 text-[9px] leading-relaxed text-slate-600">Les données de contact sont limitées à l’usage commercial de l’organisation. Respectez le consentement, les règles de prospection et les obligations de protection des données applicables.</p>
      </div>
    </main>
  );
}
