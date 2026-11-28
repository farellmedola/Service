"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert, Loader2, Users } from "lucide-react";

function AcceptInviteContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Vérification de votre invitation…");

  useEffect(() => {
    let active = true;
    async function accept() {
      if (!token) { setStatus("error"); setMessage("Le lien d’invitation ne contient aucun jeton."); return; }
      try {
        const response = await fetch("/api/v1/organizations/invites/accept", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
        });
        const payload = await response.json();
        if (!response.ok) {
          if (response.status === 401) {
            setStatus("login"); setMessage("Connectez-vous avec l’adresse e-mail invitée, puis ouvrez à nouveau ce lien.");
            return;
          }
          throw new Error(payload.error ?? "Invitation impossible à accepter.");
        }
        if (!active) return;
        setStatus("success"); setMessage("Vous avez rejoint l’organisation. Redirection vers votre espace…");
        window.setTimeout(() => router.replace("/"), 1400);
      } catch (error) {
        if (!active) return;
        setStatus("error"); setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
      }
    }
    void accept();
    return () => { active = false; };
  }, [token, router]);

  return <main className="grid min-h-screen place-items-center bg-[#090d16] px-4 text-slate-100">
    <section className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[.03] p-7 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#b7f36b]/10 text-[#c9f99a]">{status === "success" ? <CheckCircle2 size={22}/> : status === "loading" ? <Loader2 size={22} className="animate-spin"/> : status === "login" ? <Users size={22}/> : <CircleAlert size={22}/>}</div>
      <h1 className="mt-5 text-xl font-extrabold">Invitation FARELL BOOST</h1>
      <p className="mt-3 text-[11px] leading-relaxed text-slate-400">{message}</p>
      {status === "login" && <button onClick={() => router.push(`/auth?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)} className="mt-5 rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b]">Se connecter</button>}
      {status === "error" && <button onClick={() => router.push("/")} className="mt-5 rounded-xl border border-white/10 px-4 py-3 text-[11px] text-slate-300">Retour à l’accueil</button>}
    </section>
  </main>;
}


export default function AcceptInvitePage() {
  return <Suspense fallback={<main className="grid min-h-screen place-items-center bg-[#090d16] text-[11px] text-slate-400">Chargement de l’invitation…</main>}>
    <AcceptInviteContent />
  </Suspense>;
}
