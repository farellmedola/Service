"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Clock3, FileText,
  Plus, RefreshCw, Trash2, X
} from "lucide-react";

type Organization = { id: string; name: string; role: string };
type Post = {
  id: string; title: string; body: string; platform: string; status: string;
  scheduledAt: string | null; createdAt: string; updatedAt: string;
};

const platforms = ["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"];
const labels: Record<string, string> = {
  FACEBOOK: "Facebook", INSTAGRAM: "Instagram", TIKTOK: "TikTok",
  LINKEDIN: "LinkedIn", YOUTUBE: "YouTube", X: "X", MULTI_CHANNEL: "Multi-canal"
};
const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const localKey = (date: Date) =>
  date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
const toLocalInput = (value: string) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const formatTime = (value: string) =>
  new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const formatLongDate = (key: string) => {
  const parts = key.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" })
    .format(new Date(parts[0], parts[1] - 1, parts[2]));
};

export default function CalendarPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState(() => localKey(new Date()));
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [platform, setPlatform] = useState("INSTAGRAM");
  const [scheduledAt, setScheduledAt] = useState("");
  const [status, setStatus] = useState("DRAFT");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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
      const activeId = orgs.some((org) => org.id === requested) ? requested : (orgs[0]?.id ?? "");
      setOrganizationId(activeId);
      if (!activeId) { setPosts([]); return; }
      const response = await fetch("/api/v1/content?organizationId=" + encodeURIComponent(activeId), { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Chargement du calendrier impossible.");
      setPosts(payload.posts ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement.");
    } finally {
      setLoading(false);
    }
  }, [organizationId, router]);

  useEffect(() => { void load(); }, [load]);

  const filteredPosts = useMemo(
    () => channelFilter === "ALL" ? posts : posts.filter((post) => post.platform === channelFilter),
    [posts, channelFilter]
  );
  const monthDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (first.getDay() + 6) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - mondayOffset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const postsByDay = useMemo(() => {
    const grouped: Record<string, Post[]> = {};
    filteredPosts.forEach((post) => {
      if (!post.scheduledAt || post.status !== "PLANNED") return;
      const key = localKey(new Date(post.scheduledAt));
      grouped[key] = grouped[key] ?? [];
      grouped[key].push(post);
    });
    Object.values(grouped).forEach((items) =>
      items.sort((a, b) => new Date(a.scheduledAt ?? 0).getTime() - new Date(b.scheduledAt ?? 0).getTime())
    );
    return grouped;
  }, [filteredPosts]);
  const selectedPosts = postsByDay[selectedDay] ?? [];
  const unscheduled = filteredPosts.filter((post) => post.status === "DRAFT" || post.status === "CANCELLED");
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(month);

  function openNewPost() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setPlatform(channelFilter === "ALL" ? "INSTAGRAM" : channelFilter);
    setStatus("PLANNED");
    setScheduledAt(selectedDay + "T09:00");
    setError("");
    setMessage("");
    setEditorOpen(true);
  }

  function editPost(post: Post) {
    setEditingId(post.id);
    setTitle(post.title);
    setBody(post.body);
    setPlatform(post.platform);
    setStatus(post.status === "PLANNED" ? "PLANNED" : "DRAFT");
    setScheduledAt(post.scheduledAt ? toLocalInput(post.scheduledAt) : "");
    setError("");
    setMessage("");
    setEditorOpen(true);
  }

  function resetEditor() {
    setEditingId(null);
    setTitle("");
    setBody("");
    setScheduledAt("");
    setStatus("DRAFT");
    setEditorOpen(false);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "PLANNED" && !scheduledAt) {
      setError("Choisissez une date et une heure pour planifier ce contenu.");
      return;
    }
    if (status === "PLANNED" && new Date(scheduledAt).getTime() <= Date.now()) {
      setError("La date de planification doit être dans le futur.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(
        editingId ? "/api/v1/content/" + encodeURIComponent(editingId) : "/api/v1/content",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(editingId ? {} : { organizationId }),
            title, body, platform, status,
            scheduledAt: status === "PLANNED" ? new Date(scheduledAt).toISOString() : null
          })
        }
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Enregistrement impossible.");
      setSelectedDay(status === "PLANNED" ? localKey(new Date(scheduledAt)) : selectedDay);
      setMessage(editingId ? "Contenu mis à jour." : "Contenu enregistré.");
      resetEditor();
      await load(organizationId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d’enregistrement.");
    } finally {
      setBusy(false);
    }
  }

  async function cancel(postId: string) {
    if (!window.confirm("Annuler cette planification ?")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/content/" + encodeURIComponent(postId), {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Annulation impossible.");
      setMessage("Planification annulée.");
      await load(organizationId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d’annulation.");
    } finally { setBusy(false); }
  }

  async function remove(postId: string) {
    if (!window.confirm("Supprimer définitivement ce contenu ?")) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/content/" + encodeURIComponent(postId), { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Suppression impossible.");
      setMessage("Contenu supprimé.");
      await load(organizationId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de suppression.");
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-7 lg:px-9">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <button onClick={() => router.push("/")} className="mb-5 inline-flex items-center gap-2 text-xs text-slate-500 transition hover:text-white">
              <ArrowLeft size={14} /> Tableau de bord
            </button>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.18em] text-[#c9f99a]">
              <CalendarDays size={14} /> WORKSPACE / CONTENU
            </div>
            <h1 className="font-[Manrope] text-3xl font-bold tracking-tight">Calendrier éditorial</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">Organisez les contenus prévus par canal, repérez les journées chargées et gardez vos brouillons à portée de main.</p>
          </div>
          <button onClick={openNewPost} disabled={!organizationId} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#b7f36b] px-4 text-sm font-semibold text-[#14200b] transition hover:bg-[#c9f99a] disabled:opacity-40">
            <Plus size={16} /> Nouveau contenu
          </button>
        </header>

        {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>}
        {message && <div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 px-4 py-3 text-sm text-[#d7ffad]">{message}</div>}

        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-[#101725] p-3">
          <div className="min-w-[190px] flex-1">
            <label htmlFor="calendar-organization" className="sr-only">Organisation</label>
            <select id="calendar-organization" value={organizationId} onChange={(e) => { setOrganizationId(e.target.value); void load(e.target.value); }} className="h-10 w-full rounded-lg border border-white/10 bg-[#0b111c] px-3 text-sm text-slate-200">
              {organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0b111c] p-1">
            <button aria-label="Mois précédent" onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() - 1, 1); setMonth(next); setSelectedDay(localKey(next)); }} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-white/5 hover:text-white"><ChevronLeft size={16}/></button>
            <div className="min-w-[145px] text-center text-sm font-semibold capitalize text-slate-200">{monthLabel}</div>
            <button aria-label="Mois suivant" onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() + 1, 1); setMonth(next); setSelectedDay(localKey(next)); }} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 hover:bg-white/5 hover:text-white"><ChevronRight size={16}/></button>
          </div>
          <button onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDay(localKey(now)); }} className="h-10 rounded-lg border border-white/10 px-3 text-xs font-medium text-slate-300 hover:bg-white/5">Aujourd’hui</button>
          <label className="min-w-[160px] flex-1 sm:flex-none">
            <span className="sr-only">Filtrer par réseau social</span>
            <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="h-10 w-full rounded-lg border border-white/10 bg-[#0b111c] px-3 text-xs text-slate-300">
              <option value="ALL">Tous les canaux</option>
              {platforms.map((item) => <option key={item} value={item}>{labels[item]}</option>)}
            </select>
          </label>
          <button onClick={() => void load(organizationId)} disabled={loading} aria-label="Actualiser le calendrier" className="grid h-10 w-10 place-items-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5 disabled:opacity-40"><RefreshCw size={14} className={loading ? "animate-spin" : ""}/></button>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101725]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-sm font-semibold text-white">Planning mensuel</h2>
                <p className="mt-1 text-xs text-slate-500">{loading ? "Synchronisation des contenus…" : filteredPosts.filter((post) => post.status === "PLANNED" && post.scheduledAt && new Date(post.scheduledAt).getMonth() === month.getMonth() && new Date(post.scheduledAt).getFullYear() === month.getFullYear()).length + " publication(s) planifiée(s) ce mois"}</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-500"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#b7f36b]"/> Planifié</span><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-500"/> Brouillon</span></div>
            </div>
            <div className="grid grid-cols-7 border-b border-white/[.07] bg-[#0c1320]">
              {weekdays.map((day) => <div key={day} className="py-3 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500">{day}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {monthDays.map((date, index) => {
                const key = localKey(date);
                const isCurrentMonth = date.getMonth() === month.getMonth();
                const isToday = key === localKey(new Date());
                const isSelected = key === selectedDay;
                const dayPosts = postsByDay[key] ?? [];
                return (
                  <button key={key} onClick={() => setSelectedDay(key)} className={"group min-h-[112px] border-b border-r border-white/[.06] p-2 text-left transition sm:min-h-[132px] sm:p-3 " + (isSelected ? "bg-[#b7f36b]/[.07] ring-1 ring-inset ring-[#b7f36b]/35 " : "hover:bg-white/[.025] ") + (!isCurrentMonth ? "opacity-35 " : "") + (index % 7 === 6 ? "border-r-0 " : "")}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className={"grid h-7 w-7 place-items-center rounded-full text-xs font-medium " + (isToday ? "bg-[#b7f36b] font-bold text-[#14200b]" : isSelected ? "text-[#d9ffb5]" : "text-slate-400")}>{date.getDate()}</span>
                      {dayPosts.length > 0 && <span className="text-[9px] tabular-nums text-slate-500">{dayPosts.length}</span>}
                    </div>
                    <div className="space-y-1">
                      {dayPosts.slice(0, 2).map((post) => <div key={post.id} className="truncate rounded-md border border-[#b7f36b]/15 bg-[#b7f36b]/[.08] px-1.5 py-1 text-[9px] font-medium text-[#d8ffb0]">{formatTime(post.scheduledAt!)} · {post.title}</div>)}
                      {dayPosts.length > 2 && <div className="px-1 text-[9px] text-slate-500">+{dayPosts.length - 2} autres</div>}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[.07] px-4 py-3 text-[10px] text-slate-500">
              <span>Les dates et heures sont affichées dans le fuseau horaire de votre appareil.</span>
              <span>{unscheduled.length} brouillon(s) ou contenu(s) annulé(s)</span>
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-white/[.08] bg-[#101725] p-4 sm:p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div><div className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#c9f99a]">Sélection du jour</div><h2 className="mt-1 text-base font-semibold capitalize text-white">{formatLongDate(selectedDay)}</h2></div>
                <button onClick={openNewPost} aria-label="Ajouter un contenu à cette date" className="grid h-9 w-9 place-items-center rounded-lg border border-[#b7f36b]/20 bg-[#b7f36b]/[.08] text-[#c9f99a] hover:bg-[#b7f36b]/15"><Plus size={16}/></button>
              </div>
              {loading ? <p className="py-7 text-center text-xs text-slate-500">Chargement…</p> : selectedPosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 px-4 py-7 text-center"><Clock3 size={20} className="mx-auto text-slate-600"/><p className="mt-2 text-xs font-medium text-slate-300">Aucun contenu planifié</p><p className="mt-1 text-[11px] text-slate-500">Cette journée est libre pour le moment.</p><button onClick={openNewPost} className="mt-4 text-xs font-semibold text-[#c9f99a] hover:text-white">Planifier un contenu</button></div>
              ) : <div className="space-y-2">{selectedPosts.map((post) => <article key={post.id} className="rounded-xl border border-white/[.07] bg-[#0b111c] p-3">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[#d8ffb0]">{formatTime(post.scheduledAt!)}</span><span className="text-[10px] text-slate-500">{labels[post.platform] ?? post.platform}</span></div>
                <h3 className="mt-2 text-sm font-semibold text-slate-100">{post.title}</h3>
                <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-500">{post.body}</p>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[.06] pt-2"><button onClick={() => editPost(post)} className="text-[11px] font-medium text-slate-300 hover:text-white">Modifier</button><div className="flex items-center gap-3"><button disabled={busy} onClick={() => void cancel(post.id)} className="text-[11px] text-amber-300 hover:text-amber-200 disabled:opacity-40">Annuler la date</button><button disabled={busy} onClick={() => void remove(post.id)} aria-label={"Supprimer " + post.title} className="text-slate-500 transition hover:text-rose-300 disabled:opacity-40"><Trash2 size={13}/></button></div></div>
              </article>)}</div>}
            </section>

            <section className="rounded-2xl border border-white/[.08] bg-[#101725] p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold text-white">À organiser</h2><span className="rounded-full bg-white/[.06] px-2 py-1 text-[10px] text-slate-400">{unscheduled.length}</span></div>
              {unscheduled.length === 0 ? <p className="py-4 text-xs text-slate-500">Aucun brouillon en attente.</p> : <div className="space-y-2">{unscheduled.slice(0, 5).map((post) => <div key={post.id} className="flex items-center gap-2 rounded-lg border border-white/[.06] bg-[#0b111c] p-2.5"><FileText size={14} className="shrink-0 text-slate-500"/><button onClick={() => editPost(post)} className="min-w-0 flex-1 truncate text-left text-xs font-medium text-slate-300 hover:text-white">{post.title}</button><span className="text-[9px] text-slate-600">{labels[post.platform] ?? post.platform}</span></div>)}</div>}
            </section>
          </aside>
        </div>

        {editorOpen && <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) resetEditor(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="content-editor-title" className="flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#0d1421] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4"><div><div className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#c9f99a]">Calendrier éditorial</div><h2 id="content-editor-title" className="mt-1 text-lg font-semibold text-white">{editingId ? "Modifier le contenu" : "Nouveau contenu"}</h2></div><button onClick={resetEditor} aria-label="Fermer" className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/5"><X size={16}/></button></div>
            <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Titre du contenu</span><input required minLength={2} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Présentation d’un service" className="h-11 w-full rounded-lg border border-white/10 bg-white/[.03] px-3 text-sm outline-none transition focus:border-[#b7f36b]/45"/></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Canal</span><select value={platform} onChange={(e) => setPlatform(e.target.value)} className="h-11 w-full rounded-lg border border-white/10 bg-[#111b2b] px-3 text-sm">{platforms.map((item) => <option key={item} value={item}>{labels[item]}</option>)}</select></label>
                  <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">État</span><select value={status} onChange={(e) => { setStatus(e.target.value); if (e.target.value === "DRAFT") setScheduledAt(""); }} className="h-11 w-full rounded-lg border border-white/10 bg-[#111b2b] px-3 text-sm"><option value="DRAFT">Brouillon</option><option value="PLANNED">Planifié</option></select></label>
                </div>
                {status === "PLANNED" && <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Date et heure de publication prévue</span><input required type="datetime-local" min={toLocalInput(new Date().toISOString())} value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="h-11 w-full rounded-lg border border-white/10 bg-white/[.03] px-3 text-sm text-slate-200"/></label>}
                <label className="block"><span className="mb-2 block text-xs font-medium text-slate-300">Texte / brief</span><textarea required maxLength={10000} rows={10} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Rédigez le texte ou le brief de votre contenu…" className="w-full resize-y rounded-lg border border-white/10 bg-white/[.03] px-3 py-3 text-sm leading-relaxed outline-none transition focus:border-[#b7f36b]/45"/></label>
                <p className="text-[11px] leading-relaxed text-slate-500">L’état « Planifié » réserve une date dans votre calendrier. La publication automatique n’est pas activée tant qu’une intégration officielle n’est pas configurée.</p>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-white/[.08] px-5 py-4"><button type="button" onClick={resetEditor} className="text-xs font-medium text-slate-400 hover:text-white">Fermer</button><button type="submit" disabled={busy || !organizationId} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#b7f36b] px-4 text-xs font-bold text-[#14200b] hover:bg-[#c9f99a] disabled:opacity-50">{busy ? "Enregistrement…" : editingId ? "Enregistrer les modifications" : "Enregistrer le contenu"}</button></div>
            </form>
          </section>
        </div>}
      </div>
    </main>
  );
}
