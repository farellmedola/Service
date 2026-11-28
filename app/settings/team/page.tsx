"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, MailPlus, RefreshCw, Shield, Trash2, Users } from "lucide-react";

type Organization = { id: string; name: string; slug: string; role: string };
type Member = { id: string; role: string; createdAt: string; user: { id: string; name: string; email: string } };
type Invite = { id: string; email: string; role: string; expiresAt: string; createdAt: string };

export default function TeamSettingsPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [inviteUrl, setInviteUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrganizations = useCallback(async () => {
    const response = await fetch("/api/v1/organizations", { cache: "no-store" });
    if (response.status === 401) { router.replace("/auth"); return; }
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Impossible de charger les organisations.");
    const list: Organization[] = payload.organizations ?? [];
    setOrganizations(list);
    setOrganizationId(current => current && list.some(org => org.id === current) ? current : list[0]?.id ?? "");
  }, [router]);

  const loadTeam = useCallback(async (id: string) => {
    if (!id) { setMembers([]); setInvites([]); return; }
    const response = await fetch(`/api/v1/organizations/${encodeURIComponent(id)}/invites`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Impossible de charger l’équipe.");
    setMembers(payload.members ?? []);
    setInvites(payload.invites ?? []);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try { await loadOrganizations(); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setLoading(false); }
  }, [loadOrganizations]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (organizationId) void loadTeam(organizationId).catch(e => setError(e instanceof Error ? e.message : "Erreur de chargement.")); }, [organizationId, loadTeam]);

  const currentOrganization = organizations.find(org => org.id === organizationId);
  const canManage = currentOrganization?.role === "OWNER" || currentOrganization?.role === "ADMIN";
  const date = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));

  async function createInvite(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage(""); setInviteUrl("");
    try {
      const response = await fetch(`/api/v1/organizations/${encodeURIComponent(organizationId)}/invites`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, role }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Invitation impossible.");
      setInviteUrl(payload.inviteUrl); setEmail(""); setMessage("Invitation créée. Copiez le lien et transmettez-le uniquement au destinataire.");
      await loadTeam(organizationId);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur lors de l’invitation."); }
    finally { setBusy(false); }
  }

  async function revokeInvite(inviteId: string) {
    if (!window.confirm("Révoquer cette invitation ? Le lien cessera de fonctionner.")) return;
    setError(""); setMessage("");
    try {
      const response = await fetch(`/api/v1/organizations/${encodeURIComponent(organizationId)}/invites?inviteId=${encodeURIComponent(inviteId)}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Révocation impossible.");
      setMessage("Invitation révoquée."); await loadTeam(organizationId);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de révocation."); }
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(inviteUrl); setMessage("Lien copié."); }
    catch { setError("Copie impossible sur cet appareil. Sélectionnez et copiez le lien manuellement."); }
  }

  return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8">
    <div className="mx-auto max-w-5xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-[#c9f99a]"><Users size={13}/> ORGANISATION</div><h1 className="text-2xl font-extrabold">Équipe & invitations</h1><p className="mt-1 text-[11px] text-slate-500">Gérez les accès à votre espace de travail.</p><p className="mt-2 text-[10px] text-amber-200/80">Le destinataire doit disposer d’un compte dont l’adresse e-mail est vérifiée pour accepter l’invitation. La vérification par e-mail nécessite encore la configuration du service d’envoi.</p></div>
        <button onClick={() => router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button>
      </header>
      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
      {message && <div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}
      <section className="mb-5 rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-[13px] font-bold">Organisation active</h2><button onClick={() => void refresh()} className="rounded-lg border border-white/10 p-2 text-slate-400" aria-label="Actualiser"><RefreshCw size={14}/></button></div>
        {loading ? <p className="py-6 text-[11px] text-slate-500">Chargement…</p> : organizations.length === 0 ? <p className="py-6 text-[11px] text-slate-500">Aucune organisation associée à ce compte.</p> : <select value={organizationId} onChange={e => setOrganizationId(e.target.value)} className="w-full max-w-md rounded-xl border border-white/10 bg-[#111827] px-3 py-3 text-[11px] text-slate-200 outline-none">{organizations.map(org => <option key={org.id} value={org.id}>{org.name} · {org.role}</option>)}</select>}
        {currentOrganization && !canManage && <p className="mt-3 text-[10px] text-amber-200">Votre rôle ({currentOrganization.role}) permet de consulter les membres, mais pas de gérer les invitations.</p>}
      </section>
      {canManage && <section className="mb-5 rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2 text-[13px] font-bold"><MailPlus size={16}/> Inviter un collaborateur</div>
        <form onSubmit={createInvite} className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto]">
          <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="adresse@exemple.com" className="rounded-xl border border-white/10 bg-white/[.03] px-3 py-3 text-[11px] outline-none focus:border-[#b7f36b]/40"/>
          <select value={role} onChange={e => setRole(e.target.value)} className="rounded-xl border border-white/10 bg-[#111827] px-3 py-3 text-[11px]"><option value="MEMBER">Membre</option><option value="MANAGER">Gestionnaire</option><option value="BILLING">Facturation</option></select>
          <button disabled={busy || !organizationId} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b] disabled:opacity-50">{busy ? "Création…" : "Créer l’invitation"}</button>
        </form>
        {inviteUrl && <div className="mt-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/[.05] p-3"><div className="mb-2 text-[10px] font-semibold text-[#d7ffad]">Lien à transmettre (valable 7 jours)</div><div className="flex flex-col gap-2 sm:flex-row"><input readOnly value={inviteUrl} className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-[10px] text-slate-300"/><button onClick={() => void copyLink()} className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#b7f36b]/20 px-3 py-2 text-[10px] text-[#d7ffad]"><Copy size={13}/> Copier</button></div><p className="mt-2 text-[9px] text-slate-500">Aucun e-mail automatique n’est envoyé. Le lien est un secret : partagez-le uniquement avec la personne invitée.</p></div>}
      </section>}
      <section className="mb-5 rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <h2 className="mb-4 flex items-center gap-2 text-[13px] font-bold"><Shield size={15}/> Membres ({members.length})</h2>
        {members.length === 0 ? <p className="py-6 text-[11px] text-slate-500">Aucun membre à afficher.</p> : <div className="divide-y divide-white/[.06]">{members.map(member => <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><div className="text-[11px] font-semibold text-slate-200">{member.user.name}</div><div className="mt-1 text-[10px] text-slate-500">{member.user.email}</div></div><span className="rounded-full border border-white/10 px-2.5 py-1 text-[9px] text-slate-300">{member.role}</span></div>)}</div>}
      </section>
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <h2 className="mb-4 text-[13px] font-bold">Invitations en attente ({invites.length})</h2>
        {invites.length === 0 ? <p className="py-6 text-[11px] text-slate-500">Aucune invitation active.</p> : <div className="divide-y divide-white/[.06]">{invites.map(invite => <div key={invite.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><div className="text-[11px] font-semibold text-slate-200">{invite.email}</div><div className="mt-1 text-[9px] text-slate-500">{invite.role} · expire le {date(invite.expiresAt)}</div></div>{canManage && <button onClick={() => void revokeInvite(invite.id)} className="inline-flex items-center gap-1 rounded-lg border border-rose-400/20 px-2.5 py-2 text-[9px] text-rose-200"><Trash2 size={12}/> Révoquer</button>}</div>)}</div>}
      </section>
    </div>
  </main>;
}
