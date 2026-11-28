"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, ShieldCheck, Users, UserCheck, UserMinus, CircleAlert, Check } from "lucide-react";

type UserRow = {
  id: string; name: string; email: string; systemRole: "CUSTOMER" | "STAFF" | "ADMIN";
  emailVerified: string | null; createdAt: string;
  _count: { memberships: number; createdOrders: number };
};
type AuditRow = {
  id: string; action: string; createdAt: string;
  actor: { name: string; email: string }; targetUser: { name: string; email: string };
  details: { from?: string; to?: string } | null;
};

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/v1/admin/users", { cache: "no-store" });
      if (response.status === 401) { router.replace("/auth"); return; }
      if (response.status === 403) { setError("Cette section est réservée aux administrateurs globaux."); return; }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Chargement impossible.");
      setUsers(payload.users ?? []); setAudit(payload.audit ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setLoading(false); }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function changeRole(user: UserRow, role: "CUSTOMER" | "STAFF") {
    const action = role === "STAFF" ? "accorder l'accès personnel" : "retirer l'accès personnel";
    if (!window.confirm(`Confirmer : ${action} pour ${user.email} ?`)) return;
    setBusy(user.id); setError(""); setSuccess("");
    try {
      const response = await fetch("/api/v1/admin/users", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, data: { systemRole: role } }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Modification refusée.");
      setSuccess("Rôle mis à jour et opération journalisée.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.");
    } finally { setBusy(""); }
  }

  const date = (value: string) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-widest text-[#c9f99a]"><ShieldCheck size={13}/> ADMINISTRATION GLOBALE</div><h1 className="text-2xl font-extrabold">Utilisateurs & accès</h1><p className="mt-1 text-[11px] text-slate-500">Gestion des rôles internes. Les comptes ADMIN sont protégés contre les modifications depuis cette interface.</p></div>
        <button onClick={() => router.push("/admin/catalog")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Catalogue</button>
      </header>
      {error && <div role="alert" className="mb-4 flex gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200"><CircleAlert size={14}/>{error}</div>}
      {success && <div role="status" className="mb-4 flex gap-2 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]"><Check size={14}/>{success}</div>}
      <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 text-[13px] font-bold"><Users size={16}/> Comptes enregistrés</div><button onClick={() => void load()} aria-label="Actualiser" className="rounded-lg border border-white/10 p-2 text-slate-400"><RefreshCw size={14}/></button></div>
        {loading ? <div className="grid min-h-40 place-items-center text-[11px] text-slate-500">Chargement…</div> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-[10px]"><thead className="text-slate-500"><tr><th className="pb-3">Utilisateur</th><th className="pb-3">Rôle global</th><th className="pb-3">Organisations</th><th className="pb-3">Commandes</th><th className="pb-3">Inscription</th><th className="pb-3">Action</th></tr></thead><tbody>{users.map(user=><tr key={user.id} className="border-t border-white/[.06]"><td className="py-3"><div className="font-semibold text-slate-200">{user.name}</div><div className="mt-0.5 text-slate-500">{user.email}</div><div className="mt-0.5 text-[9px] text-slate-600">{user.emailVerified ? "E-mail vérifié" : "E-mail non vérifié"}</div></td><td className="py-3"><span className={`rounded-full border px-2 py-1 ${user.systemRole==="ADMIN"?"border-violet-400/20 bg-violet-400/10 text-violet-200":user.systemRole==="STAFF"?"border-[#b7f36b]/20 bg-[#b7f36b]/10 text-[#c9f99a]":"border-white/10 text-slate-400"}`}>{user.systemRole}</span></td><td className="py-3 text-slate-300">{user._count.memberships}</td><td className="py-3 text-slate-300">{user._count.createdOrders}</td><td className="py-3 text-slate-500">{date(user.createdAt)}</td><td className="py-3">{user.systemRole==="ADMIN" ? <span className="text-slate-600">Protégé</span> : user.systemRole==="STAFF" ? <button disabled={busy===user.id} onClick={()=>void changeRole(user,"CUSTOMER")} className="inline-flex items-center gap-1 rounded-lg border border-amber-300/20 px-2 py-1.5 text-amber-200 disabled:opacity-40"><UserMinus size={12}/> Retirer</button> : <button disabled={busy===user.id} onClick={()=>void changeRole(user,"STAFF")} className="inline-flex items-center gap-1 rounded-lg border border-[#b7f36b]/20 px-2 py-1.5 text-[#c9f99a] disabled:opacity-40"><UserCheck size={12}/> Autoriser</button>}</td></tr>)}</tbody></table>{users.length===0&&<p className="py-12 text-center text-[11px] text-slate-500">Aucun compte enregistré.</p>}</div>}
      </section>
      <section className="mt-5 rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6"><div className="mb-4 text-[13px] font-bold">Journal des changements de rôles</div>{audit.length===0?<p className="py-8 text-center text-[10px] text-slate-500">Aucun changement enregistré.</p>:<div className="space-y-2">{audit.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[.06] p-3"><div><div className="text-[10px] font-semibold text-slate-200">{row.targetUser.name} · {row.details?.from ?? "?"} → {row.details?.to ?? "?"}</div><div className="mt-1 text-[9px] text-slate-500">Par {row.actor.name} ({row.actor.email})</div></div><div className="text-[9px] text-slate-600">{date(row.createdAt)}</div></div>)}</div>}</section>
      <p className="mt-5 text-[9px] text-slate-600">La création d'un ADMIN et les changements touchant un ADMIN restent des opérations hors ligne, avec accès direct à la base et procédure de vérification.</p>
    </div>
  </main>;
}
