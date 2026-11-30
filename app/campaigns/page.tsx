"use client";

import { useCallback,useEffect,useMemo,useState } from "react";
import { useRouter } from "next/navigation";
import { Archive,ArrowLeft,CalendarDays,Clock3,ExternalLink,FileText,Plus,RefreshCw,Target,Trash2 } from "lucide-react";

type Organization={id:string;name:string;role:string};
type Campaign={id:string;name:string;objective:string;channels:string[];status:string;budgetAmount:string|number|null;budgetCurrency:string;startsAt:string|null;endsAt:string|null;landingUrl:string|null;notes:string|null;createdAt:string;updatedAt:string};
const channels=["FACEBOOK","INSTAGRAM","TIKTOK","LINKEDIN","YOUTUBE","X"];
const channelLabels:Record<string,string>={FACEBOOK:"Facebook",INSTAGRAM:"Instagram",TIKTOK:"TikTok",LINKEDIN:"LinkedIn",YOUTUBE:"YouTube",X:"X"};
const objectives:Record<string,string>={BRAND_AWARENESS:"Notoriété",LEAD_GENERATION:"Génération de prospects",WEBSITE_TRAFFIC:"Trafic web",SALES:"Ventes",COMMUNITY_GROWTH:"Développement de communauté",OTHER:"Autre"};
const canManage=(role:string)=>["OWNER","ADMIN","MANAGER"].includes(role);
const dateLabel=(value:string)=>new Intl.DateTimeFormat("fr-FR",{dateStyle:"medium"}).format(new Date(value));

export default function CampaignsPage(){
 const router=useRouter();
 const [organizations,setOrganizations]=useState<Organization[]>([]);
 const [organizationId,setOrganizationId]=useState("");
 const [role,setRole]=useState("");
 const [campaigns,setCampaigns]=useState<Campaign[]>([]);
 const [name,setName]=useState("");
 const [objective,setObjective]=useState("LEAD_GENERATION");
 const [selectedChannels,setSelectedChannels]=useState<string[]>(["FACEBOOK","INSTAGRAM"]);
 const [budget,setBudget]=useState("");
 const [currency,setCurrency]=useState("XAF");
 const [startsAt,setStartsAt]=useState("");
 const [endsAt,setEndsAt]=useState("");
 const [landingUrl,setLandingUrl]=useState("");
 const [notes,setNotes]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const orgRes=await fetch("/api/v1/organizations",{cache:"no-store"});
   if(orgRes.status===401){router.replace("/auth");return;}
   const orgData=await orgRes.json();
   if(!orgRes.ok)throw new Error(orgData.error??"Chargement des organisations impossible.");
   const orgs:Organization[]=orgData.organizations??[];
   setOrganizations(orgs);
   const active=orgs.find(x=>x.id===organizationId)??orgs[0];
   if(!active){setCampaigns([]);setOrganizationId("");setRole("");return;}
   setOrganizationId(active.id);setRole(active.role);
   const res=await fetch("/api/v1/campaigns?organizationId="+encodeURIComponent(active.id),{cache:"no-store"});
   const data=await res.json();
   if(!res.ok)throw new Error(data.error??"Chargement des campagnes impossible.");
   setCampaigns(data.campaigns??[]);
  }catch(e){setError(e instanceof Error?e.message:"Erreur de chargement.");}
  finally{setLoading(false);}
 },[organizationId,router]);
 useEffect(()=>{void load();},[load]);
 const sorted=useMemo(()=>[...campaigns].sort((a,b)=>new Date(b.updatedAt).getTime()-new Date(a.updatedAt).getTime()),[campaigns]);
 const campaignStats=useMemo(()=>({
  total:campaigns.length,
  drafts:campaigns.filter(c=>c.status==="DRAFT").length,
  ready:campaigns.filter(c=>c.status==="READY").length,
  archived:campaigns.filter(c=>c.status==="ARCHIVED").length,
 }),[campaigns]);
 function toggleChannel(channel:string){setSelectedChannels(old=>old.includes(channel)?old.filter(x=>x!==channel):[...old,channel]);}

 async function save(event:React.FormEvent){
  event.preventDefault();
  if(startsAt&&endsAt&&new Date(endsAt).getTime()<new Date(startsAt).getTime()){
   setError("La date de fin doit être postérieure à la date de début.");return;
  }
  if(budget.trim()&&(!Number.isFinite(Number(budget))||Number(budget)<0)){
   setError("Le budget doit être un montant positif valide.");return;
  }
  setBusy(true);setError("");setMessage("");
  try{
   const payload={organizationId,name,objective,channels:selectedChannels,status:"DRAFT",budgetAmount:budget.trim()?Number(budget):null,budgetCurrency:currency,startsAt:startsAt?new Date(startsAt).toISOString():null,endsAt:endsAt?new Date(endsAt).toISOString():null,landingUrl:landingUrl.trim()||null,notes:notes.trim()||null};
   const res=await fetch("/api/v1/campaigns",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
   const data=await res.json();if(!res.ok)throw new Error(data.error??"Enregistrement impossible.");
   setName("");setBudget("");setStartsAt("");setEndsAt("");setLandingUrl("");setNotes("");
   setMessage("Brief de campagne enregistré.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Erreur d’enregistrement.");}
  finally{setBusy(false);}
 }
 async function changeStatus(campaignId:string,next:string){
  try{
   const res=await fetch("/api/v1/campaigns/"+encodeURIComponent(campaignId),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:next})});
   const data=await res.json();if(!res.ok)throw new Error(data.error??"Modification impossible.");
   setMessage("Statut de planification mis à jour.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Erreur de modification.");}
 }
 async function remove(campaignId:string){
  if(!window.confirm("Supprimer définitivement cette campagne ?"))return;
  try{
   const res=await fetch("/api/v1/campaigns/"+encodeURIComponent(campaignId),{method:"DELETE"});
   const data=await res.json();if(!res.ok)throw new Error(data.error??"Suppression impossible.");
   setMessage("Campagne supprimée.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Erreur de suppression.");}
 }

 return <main className="min-h-screen bg-[#090d16] px-4 py-7 text-slate-100 sm:px-8"><div className="mx-auto max-w-6xl">
  <header className="mb-7 flex flex-wrap items-center justify-between gap-3"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-semibold tracking-[.2em] text-[#c9f99a]"><Target size={14}/> WORKSPACE / ACQUISITION</div><h1 className="text-2xl font-extrabold">Campagnes marketing</h1><p className="mt-1 text-[11px] text-slate-500">Structurez vos objectifs, budgets et canaux avant toute activation.</p></div><button onClick={()=>router.push("/")} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-[10px] text-slate-300"><ArrowLeft size={13}/> Tableau de bord</button></header>
  {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-[11px] text-rose-200">{error}</div>}{message&&<div role="status" className="mb-4 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/10 p-3 text-[11px] text-[#d7ffad]">{message}</div>}
  <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-white/[.08] bg-white/[.025] p-4"><label className="text-[10px] font-semibold text-slate-400">Organisation</label><select value={organizationId} onChange={e=>setOrganizationId(e.target.value)} className="min-w-[220px] rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}</select><button onClick={()=>void load()} aria-label="Actualiser" className="ml-auto rounded-lg border border-white/10 p-2 text-slate-400"><RefreshCw size={14}/></button></div>
  <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
   {[
    {label:"Briefs enregistrés",value:campaignStats.total,detail:"Plans créés dans cet espace",icon:FileText},
    {label:"Brouillons",value:campaignStats.drafts,detail:"À compléter ou ajuster",icon:Clock3},
    {label:"Prêts à examiner",value:campaignStats.ready,detail:"Non diffusés, en attente de validation",icon:Target},
    {label:"Archivés",value:campaignStats.archived,detail:"Plans clôturés",icon:Archive},
   ].map(stat=><article key={stat.label} className="rounded-2xl border border-white/[.08] bg-[#111a28] p-4 shadow-[0_12px_30px_rgba(0,0,0,.12)]">
    <div className="flex items-center justify-between"><span className="text-[10px] font-medium text-slate-400">{stat.label}</span><stat.icon size={15} className="text-[#c9f99a]"/></div>
    <div className="mt-3 text-2xl font-bold tracking-tight text-slate-100">{loading?"—":stat.value.toLocaleString("fr-FR")}</div>
    <p className="mt-1 text-[9px] text-slate-500">{stat.detail}</p>
   </article>)}
  </div>
  <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px]">
   <section className="rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-6"><div className="mb-4 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[13px] font-bold"><Target size={15}/> Plans de campagne</h2><span className="text-[10px] text-slate-500">{campaigns.length} élément(s)</span></div>
    {loading?<p className="py-10 text-center text-[11px] text-slate-500">Chargement…</p>:sorted.length===0?<div className="py-12 text-center"><Target className="mx-auto mb-3 text-slate-600" size={25}/><p className="text-[12px] font-semibold text-slate-300">Aucune campagne enregistrée</p><p className="mt-1 text-[10px] text-slate-500">Créez un brief pour structurer votre prochaine action marketing.</p></div>:<div className="space-y-3">{sorted.map(c=><article key={c.id} className="rounded-xl border border-white/[.07] bg-[#0d1320] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h3 className="text-[12px] font-semibold">{c.name}</h3><p className="mt-1 text-[9px] text-slate-500">{objectives[c.objective]??c.objective} · {c.channels.map(x=>channelLabels[x]??x).join(", ")}</p></div><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-slate-400">{c.status==="READY"?"Prête à examiner":c.status==="ARCHIVED"?"Archivée":"Brouillon"}</span></div>
     <div className="mt-3 grid gap-2 text-[10px] text-slate-400 sm:grid-cols-2">{c.budgetAmount!==null&&<div>Budget prévu : {new Intl.NumberFormat("fr-FR",{style:"currency",currency:c.budgetCurrency}).format(Number(c.budgetAmount))}</div>}{c.startsAt&&<div className="flex items-center gap-1"><CalendarDays size={12}/>{dateLabel(c.startsAt)}{c.endsAt?" → "+dateLabel(c.endsAt):""}</div>}{c.landingUrl&&<a href={c.landingUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[#c9f99a]">Destination <ExternalLink size={11}/></a>}</div>
     {c.notes&&<p className="mt-3 whitespace-pre-wrap text-[10px] leading-relaxed text-slate-500">{c.notes}</p>}
     {canManage(role)&&<div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[.06] pt-3"><select aria-label="Statut de planification" value={c.status} onChange={e=>void changeStatus(c.id,e.target.value)} className="rounded-lg border border-white/10 bg-[#111827] px-2 py-1.5 text-[9px]"><option value="DRAFT">Brouillon</option><option value="READY">Prête à examiner</option><option value="ARCHIVED">Archivée</option></select>{["OWNER","ADMIN"].includes(role)&&<button onClick={()=>void remove(c.id)} aria-label="Supprimer la campagne" className="rounded-lg border border-rose-300/15 p-1.5 text-rose-200"><Trash2 size={12}/></button>}</div>}
    </article>)}</div>}
   </section>
   <section className="h-fit rounded-2xl border border-white/[.08] bg-white/[.025] p-4 sm:p-5"><h2 className="mb-4 flex items-center gap-2 text-[13px] font-bold"><Plus size={15}/> Nouveau brief</h2>
    {!canManage(role)?<p className="text-[10px] leading-relaxed text-slate-500">La création de campagnes est réservée aux propriétaires, administrateurs et responsables de l’organisation.</p>:<form onSubmit={save} className="space-y-3">
     <div><label className="mb-1.5 block text-[10px] text-slate-400">Nom de campagne</label><input required minLength={2} maxLength={140} value={name} onChange={e=>setName(e.target.value)} placeholder="Ex. Acquisition nouveaux clients" className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px] outline-none focus:border-[#b7f36b]/40"/></div>
     <div><label className="mb-1.5 block text-[10px] text-slate-400">Objectif</label><select value={objective} onChange={e=>setObjective(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2.5 text-[11px]">{Object.entries(objectives).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div>
     <div><label className="mb-1.5 block text-[10px] text-slate-400">Canaux envisagés</label><div className="grid grid-cols-2 gap-2">{channels.map(channel=><label key={channel} className="flex items-center gap-2 rounded-lg border border-white/[.07] px-2 py-2 text-[9px] text-slate-400"><input type="checkbox" checked={selectedChannels.includes(channel)} onChange={()=>toggleChannel(channel)}/>{channelLabels[channel]}</label>)}</div></div>
     <div className="grid grid-cols-[1fr_90px] gap-2"><div><label className="mb-1.5 block text-[10px] text-slate-400">Budget prévisionnel (facultatif)</label><input type="number" min="0" step="0.01" value={budget} onChange={e=>setBudget(e.target.value)} placeholder="0.00" className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div><div><label className="mb-1.5 block text-[10px] text-slate-400">Devise</label><select value={currency} onChange={e=>setCurrency(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#111827] px-2 py-2.5 text-[11px]"><option>USD</option><option>EUR</option><option>XAF</option><option>GBP</option><option>CAD</option></select></div></div>
     <div className="grid grid-cols-2 gap-2"><div><label className="mb-1.5 block text-[10px] text-slate-400">Début prévu</label><input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-2 py-2.5 text-[10px]"/></div><div><label className="mb-1.5 block text-[10px] text-slate-400">Fin prévue</label><input type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)} className="w-full rounded-xl border border-white/10 bg-white/[.03] px-2 py-2.5 text-[10px]"/></div></div>
     <div><label className="mb-1.5 block text-[10px] text-slate-400">URL de destination (facultatif)</label><input type="url" value={landingUrl} onChange={e=>setLandingUrl(e.target.value)} placeholder="https://…" className="w-full rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
     <div><label className="mb-1.5 block text-[10px] text-slate-400">Notes et brief</label><textarea rows={4} maxLength={5000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Audience, message, offre, livrables, KPI à suivre…" className="w-full resize-y rounded-xl border border-white/10 bg-white/[.03] px-3 py-2.5 text-[11px]"/></div>
     <button disabled={busy||!organizationId||selectedChannels.length===0} className="w-full rounded-xl bg-[#b7f36b] px-4 py-3 text-[11px] font-bold text-[#14200b] disabled:opacity-50">{busy?"Enregistrement…":"Enregistrer le brief"}</button>
    </form>}
    <p className="mt-3 text-[9px] leading-relaxed text-slate-500">Ce module organise un plan de campagne. Il ne lance aucune publicité et ne mesure aucune dépense ou performance sans connexion officielle.</p>
   </section>
  </div>
  <div className="mt-5 rounded-xl border border-amber-300/10 bg-amber-300/[.04] p-3 text-[9px] leading-relaxed text-amber-100/70">Les statuts sont des états de préparation interne. Une campagne « prête à examiner » n&apos;est pas une campagne diffusée.</div>
 </div></main>;
}
