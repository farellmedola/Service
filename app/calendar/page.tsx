"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock3, FileText, Plus, RefreshCw, Send, Trash2 } from "lucide-react";

type Organization = { id: string; name: string; role: string };
type Post = { id: string; title: string; body: string; platform: string; status: string; scheduledAt: string | null; createdAt: string; updatedAt: string };
const platforms = ["FACEBOOK", "INSTAGRAM", "TIKTOK", "LINKEDIN", "YOUTUBE", "X", "MULTI_CHANNEL"];
const labels: Record<string,string> = { FACEBOOK:"Facebook", INSTAGRAM:"Instagram", TIKTOK:"TikTok", LINKEDIN:"LinkedIn", YOUTUBE:"YouTube", X:"X", MULTI_CHANNEL:"Multi-canal" };
const formatDate = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle:"medium", timeStyle:"short" }).format(new Date(value));

export default function CalendarPage() {
  const router = useRouter();
  const [organizations,setOrganizations] = useState<Organization[]>([]);
  const [organizationId,setOrganizationId] = useState("");
  const [posts,setPosts] = useState<Post[]>([]);
  const [title,setTitle] = useState("");
  const [body,setBody] = useState("");
  const [platform,setPlatform] = useState("INSTAGRAM");
  const [scheduledAt,setScheduledAt] = useState("");
  const [status,setStatus] = useState("DRAFT");
  const [editingId,setEditingId] = useState<string | null>(null);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [message,setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const orgResponse = await fetch("/api/v1/organizations", { cache:"no-store" });
      if (orgResponse.status === 401) { router.replace("/auth"); return; }
      const orgPayload = await orgResponse.json();
      if (!orgResponse.ok) throw new Error(orgPayload.error ?? "Chargement des organisations impossible.");
      const orgs: Organization[] = orgPayload.organizations ?? [];
      setOrganizations(orgs);
      const activeId = organizationId && orgs.some(org => org.id === organizationId) ? organizationId : orgs[0]?.id ?? "";
      setOrganizationId(activeId);
      if (!activeId) { setPosts([]); return; }
      const response = await fetch(`/api/v1/content?organizationId=${encodeURIComponent(activeId)}`, { cache:"no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Chargement du calendrier impossible.");
      setPosts(payload.posts ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setLoading(false); }
  }, [organizationId,router]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    (async () => {
      try {
        const response = await fetch(`/api/v1/content?organizationId=${encodeURIComponent(organizationId)}`, { cache:"no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "Chargement impossible.");
        if (active) setPosts(payload.posts ?? []);
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    })();
    return () => { active = false; };
  }, [organizationId]);

  const sorted = useMemo(() => [...posts].sort((a,b) => {
    if (!a.scheduledAt) return 1;
    if (!b.scheduledAt) return -1;
    return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
  }), [posts]);

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(editingId ? `/api/v1/content/${encodeURIComponent(editingId)}` : "/api/v1/content", { method:editingId ? "PATCH" : "POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ ...(editingId ? {} : { organizationId }),title,body,platform,status,scheduledAt:status === "PLANNED" ? new Date(scheduledAt).toISOString() : null }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Enregistrement impossible.");
      setTitle(""); setBody(""); setScheduledAt(""); setStatus("DRAFT"); setEditingId(null); setMessage(editingId ? "Contenu mis à jour." : "Contenu enregistré dans le calendrier.");
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur d’enregistrement."); }
    finally { setBusy(false); }
  }
  function edit(post: Post) {\n    setEditingId(post.id); setTitle(post.title); setBody(post.body); setPlatform(post.platform);\n    setStatus(post.status === "PLANNED" ? "PLANNED" : "DRAFT");\n    setScheduledAt(post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0,16) : "");\n    setError(""); setMessage("Modification du contenu sélectionné.");\n  }\n  function resetEditor() { setEditingId(null); setTitle(""); setBody(""); setScheduledAt(""); setStatus("DRAFT"); }\n  async function cancel(postId: string) {
    if (!window.confirm("Annuler cette planification ?")) return;
    try {
      const response = await fetch(`/api/v1/content/${encodeURIComponent(postId)}`, { method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ status:"CANCELLED" }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Annulation impossible.");
      setMessage("Planification annulée."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur d’annulation."); }
  }
  async function remove(postId: string) {
    if (!window.confirm("Supprimer définitivement ce contenu ?")) return;
    try {
      const response = await fetch(`/api/v1/content/${encodeURIComponent(postId)}`, { method:"DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Suppression impossible.");
      setMessage("Contenu supprimé."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de suppression."); }
  }

  return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8"><div className="mx-auto max-w-6xl">
    <header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.2em] text-[#c9f99a]"><CalendarDays size={14}/> WORKSPACE / CONTENU</div><h1 className="text-2xl font-extrabold">Calendrier éditorial</h1><p className="mt-1 text-[11px] text-slate-500">Préparez, organisez et suivez vos contenus par réseau social.</p></div><button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button></header>
    {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}{message && <div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><label className="text-[10px] font-semibold text-slate-400">Organisation</label><select value={organizationId} onChange={e=>setOrganizationId(e.target.value)} className="min-w-[220px] rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}</select><button onClick={()=>void load()} className="ml-auto rounded-lg border border-white/10 p-2 text-slate-400" aria-label="Actualiser"><RefreshCw size={14}/></button></div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[13px] font-bold"><Clock3 size={15}/> Contenus planifiés & brouillons</h2><span className="text-[10px] text-slate-500">{posts.length} élément(s)</span></div>
        {loading ? <p className="py-10 text-center text-[11px] text-slate-500">Chargement…</p> : sorted.length === 0 ? <div className="py-12 text-center"><FileText className="mx-auto mb-3 text-slate-600" size={25}/><p className="text-[12px] font-semibold text-slate-300">Aucun contenu pour le moment</p><p className="mt-1 text-[10px] text-slate-500">Créez un brouillon ou ajoutez une date de publication prévue.</p></div> : <div className="space-y-3">{sorted.map(post=><article key={post.id} className="rounded-xl border border-white/[.07] bg-[#0d1320] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><div className="text-[12px] font-semibold text-slate-100">{post.title}</div><div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-slate-500"><span>{labels[post.platform] ?? post.platform}</span><span>·</span><span>{post.status === "PLANNED" ? "Planifié" : post.status === "CANCELLED" ? "Annulé" : "Brouillon"}</span>{post.scheduledAt && <><span>·</span><span>{formatDate(post.scheduledAt)}</span></>}</div></div><div className="flex gap-1"><button onClick={()=>edit(post)} className="rounded-lg border border-white/10 px-2 py-1.5 text-[9px] text-slate-300">Modifier</button>{post.status === "PLANNED" && <button onClick={()=>void cancel(post.id)} className="rounded-lg border border-amber-300/20 px-2 py-1.5 text-[9px] text-amber-200">Annuler</button>}<button onClick={()=>void remove(post.id)} aria-label="Supprimer" className="rounded-lg border border-rose-300/15 p-1.5 text-rose-200"><Trash2 size={12}/></button></div></div><p className="mt-3 whitespace-pre-wrap text-[10px] leading-relaxed text-slate-400">{post.body}</p></article>)}</div>}
      </section>
      <section className="h-fit rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-5"><h2 className="mb-4 flex items-center gap-2 text-[13px] font-bold"><Plus size={15}/> {editingId ? "Modifier le contenu" : "Ajouter un contenu"}</h2><form onSubmit={save} className="space-y-3"><div><label className="mb-1.5 block text-[10px] text-slate-400">Titre</label><input required minLength={2} maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex. Présentation d’un service" className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px] outline-none focus:border-[#b7f36b]/40"/></div><div><label className="mb-1.5 block text-[10px] text-slate-400">Réseau social</label><select value={platform} onChange={e=>setPlatform(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{platforms.map(item=><option key={item} value={item}>{labels[item]}</option>)}</select></div><div><label className="mb-1.5 block text-[10px] text-slate-400">Texte / brief</label><textarea required maxLength={10000} rows={6} value={body} onChange={e=>setBody(e.target.value)} placeholder="Rédigez le texte ou le brief de votre publication…" className="w-full resize-y rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px] outline-none focus:border-[#b7f36b]/40"/></div><div><label className="mb-1.5 block text-[10px] text-slate-400">Type</label><select value={status} onChange={e=>setStatus(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]"><option value="DRAFT">Enregistrer comme brouillon</option><option value="PLANNED">Planifier (sans publication automatique)</option></select></div>{status==="PLANNED" && <div><label className="mb-1.5 block text-[10px] text-slate-400">Date et heure prévues</label><input required type="datetime-local" value={scheduledAt} onChange={e=>setScheduledAt(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px] text-slate-200"/></div>}<button disabled={busy || !organizationId} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b] disabled:opacity-50">{busy ? "Enregistrement…" : <><Send size={13}/> {editingId ? "Enregistrer les modifications" : "Enregistrer le contenu"}</>}</button>{editingId && <button type="button" onClick={resetEditor} className="w-full rounded-xl border border-white/10 px-4 py-2.5 text-[10px] text-slate-300">Annuler la modification</button>}</form><p className="mt-3 text-[9px] leading-relaxed text-slate-500">La planification est éditoriale uniquement. La publication réelle nécessite la connexion et l’autorisation officielle du compte social concerné.</p></section>
    </div>
  </div></main>;
}
