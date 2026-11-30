"use client";

import { useCallback,useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft,Facebook,Instagram,Linkedin,RefreshCw,ShieldCheck,Unplug,Youtube } from "lucide-react";

type Organization={id:string;name:string;role:string};
type Account={id:string;platform:string;username:string;displayName:string|null;scopes:string[];tokenExpiresAt:string|null};
const platforms=[
 {key:"facebook",name:"Facebook",detail:"Pages et contenus professionnels"},
 {key:"instagram",name:"Instagram",detail:"Comptes professionnels éligibles"},
 {key:"tiktok",name:"TikTok",detail:"Comptes et autorisations TikTok"},
 {key:"linkedin",name:"LinkedIn",detail:"Pages et profils selon les droits API"},
 {key:"youtube",name:"YouTube",detail:"Chaînes et publications compatibles"},
 {key:"x",name:"X",detail:"Comptes et accès API autorisés"},
];
const labels:Record<string,string>={facebook:"Facebook",instagram:"Instagram",tiktok:"TikTok",linkedin:"LinkedIn",youtube:"YouTube",x:"X"};
function PlatformIcon({name}:{name:string}){
 if(name==="facebook")return <Facebook size={17}/>;
 if(name==="instagram")return <Instagram size={17}/>;
 if(name==="linkedin")return <Linkedin size={17}/>;
 if(name==="youtube")return <Youtube size={17}/>;
 return <ShieldCheck size={17}/>;
}

export default function SocialPage(){
 const router=useRouter();
 const [organizations,setOrganizations]=useState<Organization[]>([]);
 const [organizationId,setOrganizationId]=useState("");
 const [accounts,setAccounts]=useState<Account[]>([]);
 const [available,setAvailable]=useState<string[]>([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const load=useCallback(async(id:string)=>{
  if(!id){setAccounts([]);setAvailable([]);return;}
  const response=await fetch("/api/v1/social/connections?organizationId="+encodeURIComponent(id),{cache:"no-store"});
  const payload=await response.json();
  if(!response.ok)throw new Error(payload.error??"Chargement impossible.");
  setAccounts(payload.accounts??[]);
  setAvailable(payload.availablePlatforms??[]);
 },[]);
 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    const response=await fetch("/api/v1/organizations",{cache:"no-store"});
    if(response.status===401){router.replace("/auth");return;}
    const payload=await response.json();
    if(!response.ok)throw new Error(payload.error??"Chargement impossible.");
    const orgs:Organization[]=payload.organizations??[];
    if(!active)return;
    setOrganizations(orgs);
    const id=orgs[0]?.id??"";
    setOrganizationId(id);
    if(id)await load(id);
   }catch(e){if(active)setError(e instanceof Error?e.message:"Erreur de chargement.");}
   finally{if(active)setLoading(false);}
  })();
  return()=>{active=false;};
 },[load,router]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("connected"))setMessage("Compte social connecté.");
  if(params.get("error"))setError("La connexion n’a pas abouti. Vérifiez les autorisations et réessayez.");
 },[]);
 useEffect(()=>{if(organizationId)void load(organizationId).catch(e=>setError(e instanceof Error?e.message:"Erreur de chargement."));},[organizationId,load]);
 async function connect(platform:string){
  setBusy(platform);setError("");setMessage("");
  try{
   const response=await fetch("/api/v1/social/connections",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({organizationId,platform})});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error??"Connexion impossible.");
   if(typeof payload.authorizationUrl!=="string")throw new Error("URL d’autorisation invalide.");
   window.location.assign(payload.authorizationUrl);
  }catch(e){setError(e instanceof Error?e.message:"Erreur de connexion.");}
  finally{setBusy("");}
 }
 async function disconnect(id:string){
  if(!window.confirm("Retirer ce compte de FARELL BOOST ?"))return;
  setBusy(id);setError("");
  try{
   const response=await fetch("/api/v1/social/connections/"+encodeURIComponent(id),{method:"DELETE"});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload.error??"Déconnexion impossible.");
   setMessage("Compte retiré de l’espace de travail.");
   await load(organizationId);
  }catch(e){setError(e instanceof Error?e.message:"Erreur de déconnexion.");}
  finally{setBusy("");}
 }
 return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8"><div className="mx-auto max-w-6xl">
  <header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.2em] text-[#c9f99a]"><ShieldCheck size={14}/> WORKSPACE / INTÉGRATIONS</div><h1 className="text-2xl font-extrabold">Comptes sociaux</h1><p className="mt-1 text-[11px] text-slate-500">Connectez les comptes via les autorisations officielles des plateformes.</p></div><button onClick={()=>router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button></header>
  {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}
  {message&&<div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}
  <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><label className="text-[10px] font-semibold text-slate-400">Organisation</label><select value={organizationId} onChange={e=>setOrganizationId(e.target.value)} className="min-w-[220px] rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}</select><button onClick={()=>void load(organizationId)} className="ml-auto rounded-lg border border-white/10 p-2 text-slate-400" aria-label="Actualiser"><RefreshCw size={14}/></button></div>
  <section className="mb-6 rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6"><h2 className="mb-4 text-[13px] font-bold">Comptes connectés ({accounts.length})</h2>
   {loading?<p className="py-6 text-[11px] text-slate-500">Chargement…</p>:accounts.length===0?<p className="py-8 text-center text-[11px] text-slate-500">Aucun compte social connecté à cette organisation.</p>:<div className="grid gap-3 md:grid-cols-2">{accounts.map(account=><article key={account.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[.07] bg-[#0d1320] p-4"><div className="flex min-w-0 items-center gap-3"><div className="rounded-xl border border-white/10 p-2 text-[#c9f99a]"><PlatformIcon name={account.platform.toLowerCase()}/></div><div className="min-w-0"><div className="text-[11px] font-semibold">{account.displayName||account.username}</div><div className="text-[10px] text-slate-500">{labels[account.platform.toLowerCase()]??account.platform} · @{account.username}</div><div className="mt-1 text-[9px] text-slate-600">{account.scopes.length} autorisation(s)</div></div></div><button disabled={busy===account.id} onClick={()=>void disconnect(account.id)} className="rounded-lg border border-rose-300/15 p-2 text-rose-200 disabled:opacity-50" aria-label="Déconnecter"><Unplug size={13}/></button></article>)}</div>}
  </section>
  <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6"><h2 className="mb-1 text-[13px] font-bold">Ajouter un compte</h2><p className="mb-4 text-[10px] text-slate-500">Aucun mot de passe de réseau social n’est demandé. Les jetons OAuth sont chiffrés côté serveur.</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{platforms.map(item=>{const enabled=available.includes(item.key);return <article key={item.key} className="rounded-xl border border-white/[.07] bg-[#0d1320] p-4"><div className="mb-3 flex items-center gap-2 text-[#c9f99a]"><PlatformIcon name={item.key}/><span className="text-[11px] font-semibold text-slate-100">{item.name}</span></div><p className="mb-4 min-h-8 text-[9px] text-slate-500">{item.detail}</p><button disabled={!enabled||!organizationId||!!busy} onClick={()=>void connect(item.key)} className="w-full rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 disabled:cursor-not-allowed disabled:opacity-40">{busy===item.key?"Connexion…":enabled?"Connecter":"Intégration en préparation"}</button></article>})}</div><p className="mt-4 text-[9px] leading-relaxed text-amber-200/70">Les connexions restent désactivées tant que les applications développeur, les autorisations OAuth et les adaptateurs officiels ne sont pas configurés et vérifiés.</p></section>
 </div></main>;
}
