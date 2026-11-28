"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowUpRight, Bell, CalendarDays, ChevronDown,
  ChevronRight, CircleHelp, CreditCard, Download,
  Eye, FileText, Globe2, LayoutDashboard, LifeBuoy, Link2, Menu,
  MessageCircle, MoreHorizontal, Plus, Search, Settings2, ShieldCheck,
  Sparkles, Target, TrendingUp, Users, Wallet, X, Zap
} from "lucide-react";

type NavItem = { label: string; icon: React.ElementType; section: string };
const navigation: NavItem[] = [
  { label: "Vue d'ensemble", icon: LayoutDashboard, section: "WORKSPACE" },
  { label: "Campagnes", icon: Target, section: "WORKSPACE" },
  { label: "Calendrier", icon: CalendarDays, section: "WORKSPACE" },
  { label: "Comptes sociaux", icon: Link2, section: "WORKSPACE" },
  { label: "Audience & leads", icon: Users, section: "WORKSPACE" },
  { label: "Catalogue", icon: Sparkles, section: "BUSINESS" },
  { label: "Commandes", icon: FileText, section: "BUSINESS" },
  { label: "Facturation", icon: Wallet, section: "BUSINESS" },
];
const chartValues = [34, 38, 35, 48, 44, 53, 50, 62, 58, 67, 63, 75, 72, 82, 78, 91, 87, 96, 92, 108, 103, 116, 112, 124];

function Logo() {
  return <div className="flex items-center gap-3">
    <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-[#b7f36b] text-[#10180b] shadow-[0_0_28px_rgba(183,243,107,.18)]">
      <Zap size={19} strokeWidth={2.7} fill="currentColor" />
    </div>
    <div className="leading-none"><div className="font-[Manrope] text-[15px] font-extrabold tracking-[.13em]">FARELL<span className="text-[#b7f36b]">BOOST</span></div><div className="mt-1.5 text-[9px] font-semibold tracking-[.22em] text-slate-500">GROWTH PLATFORM</div></div>
  </div>;
}

function Sidebar({ active, setActive, open, onClose, onSelect }: { active: string; setActive: (v:string)=>void; open:boolean; onClose:()=>void; onSelect: (v:string)=>void }) {
  return <>
    {open && <button aria-label="Fermer le menu" onClick={onClose} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[254px] flex-col border-r border-white/[.07] bg-[#0d1320] px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex items-center justify-between px-2"><Logo/><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-white/5 lg:hidden"><X size={18}/></button></div>
      <div className="mt-9 rounded-2xl border border-white/[.08] bg-white/[.025] p-3">
        <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-xs font-bold text-violet-300">FI</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-slate-200">Farell Industry</div><div className="mt-0.5 text-[10px] text-slate-500">Espace entreprise</div></div><ChevronDown size={14} className="text-slate-500"/></div>
      </div>
      <div className="mt-8 flex-1 space-y-7 overflow-y-auto scrollbar-hide">
        {["WORKSPACE","BUSINESS"].map(section=><div key={section}><div className="mb-2 px-3 text-[9px] font-bold tracking-[.2em] text-slate-600">{section}</div><div className="space-y-1">{navigation.filter(n=>n.section===section).map(item=><button key={item.label} onClick={()=>{setActive(item.label);onSelect(item.label);onClose();}} className={`nav-item flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active===item.label?"active":"text-slate-400"}`}><item.icon size={16} strokeWidth={1.8}/><span className="flex-1">{item.label}</span>{item.label==="Audience & leads"&&<span className="rounded-md bg-[#b7f36b]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#b7f36b]">12</span>}</button>)}</div></div>)}
        <div><div className="mb-2 px-3 text-[9px] font-bold tracking-[.2em] text-slate-600">PILOTAGE</div><button onClick={()=>setActive("Analyses")} className={`nav-item flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active==="Analyses"?"active":"text-slate-400"}`}><Activity size={16}/><span>Analyses</span></button></div>
      </div>
      <div className="rounded-2xl border border-[#b7f36b]/15 bg-gradient-to-br from-[#b7f36b]/[.09] to-transparent p-3.5">
        <div className="flex items-center gap-2 text-[#c9f99a]"><Sparkles size={14}/><span className="text-[11px] font-semibold">Boost Intelligence</span></div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Votre copilote de croissance sera bientôt disponible.</p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[28%] rounded-full bg-[#b7f36b]"/></div>
        <div className="mt-1.5 text-[9px] text-slate-500">En préparation · 28%</div>
      </div>
      <div className="mt-4 flex items-center gap-2 border-t border-white/[.07] pt-4"><div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#d9f99d] to-[#789c4b] text-[10px] font-bold text-[#14200b]">FM</div><div className="min-w-0 flex-1"><div className="text-[11px] font-semibold text-slate-200">Farell Medola</div><div className="text-[9px] text-slate-500">Administrateur</div></div><Settings2 size={16} className="text-slate-500"/></div>
    </aside>
  </>;
}

function MetricCard({ title, value, change, icon: Icon, note }: {title:string;value:string;change:string;icon:React.ElementType;note:string}) {
  return <motion.div whileHover={{y:-3}} transition={{duration:.2}} className="glass metric-glow rounded-2xl p-4 sm:p-5">
    <div className="flex items-center justify-between"><div className="text-[11px] font-medium text-slate-400">{title}</div><div className="grid h-8 w-8 place-items-center rounded-xl border border-white/[.07] bg-white/[.035] text-slate-300"><Icon size={15}/></div></div>
    <div className="mt-4 flex items-end justify-between gap-2"><div className="font-[Manrope] text-[25px] font-bold tracking-tight text-slate-100 sm:text-[29px]">{value}</div><span className="mb-1 inline-flex items-center gap-1 rounded-md bg-[#b7f36b]/10 px-1.5 py-1 text-[9px] font-bold text-[#c9f99a]"><ArrowUpRight size={11}/>{change}</span></div>
    <div className="mt-2 text-[10px] text-slate-500">{note}</div>
  </motion.div>;
}

function PerformanceChart() {
  const [range,setRange]=useState("30 jours");
  const points=useMemo(()=>chartValues.map((v,i)=>`${(i/(chartValues.length-1))*100},${100-v/1.4}`).join(" "),[]);
  return <section className="glass rounded-2xl p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[13px] font-semibold text-slate-100">Performance globale</div><div className="mt-1 text-[10px] text-slate-500">Évolution de l&apos;activité sur vos canaux</div></div><div className="flex rounded-lg border border-white/[.08] bg-black/10 p-1">{["7 jours","30 jours","90 jours"].map(v=><button key={v} onClick={()=>setRange(v)} className={`rounded-md px-2.5 py-1.5 text-[9px] font-medium transition ${range===v?"bg-white/10 text-slate-100":"text-slate-500 hover:text-slate-300"}`}>{v}</button>)}</div></div>
    <div className="mt-5 flex items-end gap-3"><div className="font-[Manrope] text-[27px] font-bold tracking-tight">24 860</div><div className="mb-1 text-[10px] text-[#c9f99a]">+18,6% <span className="text-slate-500">vs période précédente</span></div></div>
    <div className="relative mt-3 h-[185px] w-full">
      <div className="absolute inset-0 flex flex-col justify-between">{[0,1,2,3].map(i=><div key={i} className="border-t border-dashed border-white/[.07]"/>)}</div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#b7f36b" stopOpacity=".22"/><stop offset="100%" stopColor="#b7f36b" stopOpacity="0"/></linearGradient></defs><polygon points={`0,100 ${points} 100,100`} fill="url(#area)"/><polyline className="chart-line" points={points} fill="none" stroke="#b7f36b" strokeWidth="1.35" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/><circle cx="100" cy={100-chartValues[chartValues.length-1]/1.4} r="1.7" fill="#b7f36b" stroke="#111827" strokeWidth=".8" vectorEffect="non-scaling-stroke"/></svg>
    </div>
    <div className="mt-2 flex justify-between text-[9px] text-slate-600"><span>01 Nov</span><span>07 Nov</span><span>14 Nov</span><span>21 Nov</span><span>28 Nov</span></div>
    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/[.06] pt-4"><div className="flex items-center gap-2 text-[10px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b]"/>Interactions</div><div className="flex items-center gap-2 text-[10px] text-slate-400"><span className="h-1.5 w-1.5 rounded-full bg-violet-400"/>Audience qualifiée</div><div className="ml-auto text-[9px] text-slate-600">Données de démonstration</div></div>
  </section>;
}

function App() {
  const router = useRouter();
  const [userName,setUserName] = useState("");
  const [authReady,setAuthReady] = useState(false);
  const [active,setActive]=useState("Vue d'ensemble");
  const [menuOpen,setMenuOpen]=useState(false);
  const [notice,setNotice]=useState(false);
  const [search,setSearch]=useState("");
  useEffect(() => {
    let mounted = true;
    fetch("/api/v1/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) { router.replace("/auth"); return; }
        const payload = await response.json();
        if (mounted) setUserName(payload.user.name);
      })
      .catch(() => router.replace("/auth"))
      .finally(() => { if (mounted) setAuthReady(true); });
    return () => { mounted = false; };
  }, [router]);
  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.replace("/auth");
    router.refresh();
  }
  if (!authReady) return <div className="grid min-h-screen place-items-center bg-[#090d16] text-sm text-slate-400">Chargement de votre espace sécurisé…</div>;
  return <div className="min-h-screen bg-[#090d16]">
    <Sidebar active={active} setActive={setActive} open={menuOpen} onClose={()=>setMenuOpen(false)} onSelect={(label)=>{if(label==="Commandes") router.push("/orders");}}/>
    <main className="min-h-screen lg:pl-[254px]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-white/[.07] bg-[#090d16]/85 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
        <div className="flex items-center gap-3"><button onClick={()=>setMenuOpen(true)} className="rounded-lg border border-white/10 p-2 text-slate-300 lg:hidden"><Menu size={17}/></button><div><div className="text-[12px] font-semibold text-slate-100">{active}</div><div className="mt-0.5 hidden text-[9px] text-slate-500 sm:block">Samedi 28 novembre 2026 <span className="mx-1.5 text-slate-700">/</span> Votre espace de croissance</div></div></div>
        <div className="flex items-center gap-2 sm:gap-3"><div className="relative hidden md:block"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher..." className="h-9 w-48 rounded-xl border border-white/[.08] bg-white/[.025] pl-9 pr-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-[#b7f36b]/40"/></div><button onClick={()=>setNotice(!notice)} className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/[.08] bg-white/[.025] text-slate-400 hover:text-white"><Bell size={15}/></button><button onClick={logout} className="h-9 rounded-xl border border-white/[.08] px-3 text-[10px] font-semibold text-slate-300 hover:bg-white/[.05]">Déconnexion</button><button className="hidden h-9 items-center gap-2 rounded-xl bg-[#b7f36b] px-3 text-[10px] font-bold text-[#14200b] transition hover:bg-[#c9f99a] sm:flex"><Plus size={14}/> Nouvelle campagne</button></div>
        <AnimatePresence>{notice&&<motion.div initial={{opacity:0,y:-5}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} className="absolute right-5 top-[62px] w-64 rounded-xl border border-white/10 bg-[#151e2f] p-4 shadow-2xl"><div className="text-xs font-semibold">Notifications</div><p className="mt-2 text-[10px] leading-relaxed text-slate-400">Aucune nouvelle notification. Les alertes apparaîtront ici.</p></motion.div>}</AnimatePresence>
      </header>
      <div className="dashboard-grid min-h-[calc(100vh-70px)] px-4 py-7 sm:px-7 lg:px-9">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-semibold tracking-wide text-[#c9f99a]"><span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b] shadow-[0_0_8px_#b7f36b]"/> ESPACE DE PILOTAGE</div><h1 className="font-[Manrope] text-[24px] font-extrabold tracking-tight text-white sm:text-[30px]">Bonjour, {userName || 'votre espace'} <span className="inline-block origin-[70%_70%] animate-[wave_1.8s_ease-in-out_infinite]">✦</span></h1><p className="mt-1.5 text-[11px] text-slate-500">Voici le résumé de votre activité digitale.</p></div><div className="flex items-center gap-2"><button className="inline-flex items-center gap-2 rounded-xl border border-white/[.09] bg-white/[.025] px-3 py-2.5 text-[10px] font-medium text-slate-300 hover:bg-white/[.05]"><CalendarDays size={13}/> 30 derniers jours <ChevronDown size={12}/></button><button className="grid h-9 w-9 place-items-center rounded-xl border border-white/[.09] bg-white/[.025] text-slate-400 hover:text-white"><Download size={14}/></button></div></div>
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard title="Audience suivie" value="18 420" change="+12,8%" icon={Users} note="Sur les comptes connectés"/><MetricCard title="Interactions" value="24 860" change="+18,6%" icon={Activity} note="Engagement observé"/><MetricCard title="Leads générés" value="148" change="+9,2%" icon={Target} note="Contacts qualifiés"/><MetricCard title="Dépenses campagnes" value="426 €" change="-4,3%" icon={CreditCard} note="Budget publicitaire suivi"/></div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,.85fr)]"><div className="space-y-4"><PerformanceChart/>
            <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><div><div className="text-[13px] font-semibold">Canaux connectés</div><div className="mt-1 text-[10px] text-slate-500">Vue consolidée de vos plateformes</div></div><button onClick={()=>setActive("Comptes sociaux")} className="text-[10px] font-semibold text-[#c9f99a] hover:text-white">Gérer les comptes <ArrowUpRight size={12} className="inline"/></button></div>
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">{[{name:"Instagram",handle:"@farell.industry",color:"from-fuchsia-500 to-orange-400",initial:"◎",metric:"8 240",change:"+8,4%"},{name:"Facebook",handle:"Farell Industry",color:"from-blue-500 to-cyan-400",initial:"f",metric:"6 120",change:"+5,2%"},{name:"LinkedIn",handle:"Farell Industry",color:"from-sky-500 to-blue-700",initial:"in",metric:"4 060",change:"+3,8%"}].map(s=><div key={s.name} className="rounded-xl border border-white/[.07] bg-white/[.02] p-3.5"><div className="flex items-center gap-2"><div className={`grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br ${s.color} text-xs font-bold text-white`}>{s.initial}</div><div><div className="text-[10px] font-semibold">{s.name}</div><div className="text-[9px] text-slate-500">{s.handle}</div></div><span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-400"/></div><div className="mt-4 flex items-end justify-between"><div><div className="text-[17px] font-bold">{s.metric}</div><div className="text-[9px] text-slate-500">Audience</div></div><div className="text-[9px] font-semibold text-[#c9f99a]">{s.change}</div></div></div>)}</div>
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-white/[.12] px-3 py-2.5 text-[10px] text-slate-500"><ShieldCheck size={13} className="text-[#b7f36b]"/> Connexions sociales à activer via les API officielles.</div>
            </section>
          </div>
          <div className="space-y-4">
            <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><div><div className="text-[13px] font-semibold">Actions prioritaires</div><div className="mt-1 text-[10px] text-slate-500">À traiter cette semaine</div></div><span className="rounded-md bg-amber-400/10 px-2 py-1 text-[9px] font-semibold text-amber-300">3 actions</span></div>
              <div className="mt-4 space-y-3">{[{icon:Link2,title:"Connecter Instagram",desc:"Autoriser l'accès aux statistiques",tone:"text-fuchsia-300 bg-fuchsia-400/10"},{icon:CalendarDays,title:"Planifier du contenu",desc:"Votre calendrier est encore vide",tone:"text-sky-300 bg-sky-400/10"},{icon:Target,title:"Créer une campagne",desc:"Définir votre prochain objectif",tone:"text-[#c9f99a] bg-[#b7f36b]/10"}].map(a=><div key={a.title} className="flex gap-3"><div className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${a.tone}`}><a.icon size={14}/></div><div className="min-w-0 flex-1"><div className="text-[10px] font-semibold text-slate-200">{a.title}</div><div className="mt-0.5 text-[9px] text-slate-500">{a.desc}</div></div><button aria-label={a.title} className="text-slate-600 hover:text-[#c9f99a]"><ChevronRight size={15}/></button></div>)}</div>
            </section>
            <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><div className="text-[13px] font-semibold">Dernières activités</div><MoreHorizontal size={16} className="text-slate-500"/></div><div className="mt-4 space-y-4">{[{icon:MessageCircle,title:"Nouveau lead enregistré",time:"Il y a 24 min",desc:"Formulaire de contact"},{icon:TrendingUp,title:"Rapport hebdomadaire prêt",time:"Hier, 16:42",desc:"Performance des réseaux"},{icon:Eye,title:"Audit de présence consulté",time:"Hier, 10:18",desc:"Diagnostic de visibilité"}].map(a=><div key={a.title} className="flex gap-3"><div className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/[.07] bg-white/[.03] text-slate-400"><a.icon size={12}/></div><div className="min-w-0 flex-1"><div className="text-[10px] font-medium text-slate-300">{a.title}</div><div className="mt-0.5 text-[9px] text-slate-600">{a.desc} · {a.time}</div></div></div>)}</div></section>
            <section className="relative overflow-hidden rounded-2xl border border-[#b7f36b]/15 bg-gradient-to-br from-[#b7f36b]/[.12] via-[#17251b] to-[#111827] p-5"><div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#b7f36b]/10 blur-2xl"/><div className="relative"><div className="flex items-center gap-2 text-[#c9f99a]"><Sparkles size={15}/><span className="text-[11px] font-bold">Le prochain niveau</span></div><p className="mt-2 text-[12px] font-semibold leading-relaxed text-white">Une croissance qui se pilote. Pas qui se devine.</p><p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">Centralisez vos canaux, vos campagnes et vos prospects dans un seul espace.</p><button className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#b7f36b] px-3 py-2 text-[9px] font-bold text-[#14200b] transition hover:translate-y-[-1px] hover:bg-[#c9f99a]">Découvrir la plateforme <ArrowUpRight size={12}/></button></div></section>
          </div></div>
          <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600 sm:flex-row"><span>© 2026 FARELL BOOST · Un produit Farell Industry</span><span className="flex items-center gap-3"><span className="flex items-center gap-1"><Globe2 size={10}/> Global</span><span className="flex items-center gap-1"><CircleHelp size={10}/> Centre d&apos;aide</span><span className="flex items-center gap-1"><LifeBuoy size={10}/> Support</span></span></footer>
        </div>
      </div>
    </main>
  </div>;
}

export default App;
