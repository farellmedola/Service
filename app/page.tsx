"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity, Bell, CalendarDays, ChevronDown, ChevronRight,
  CircleHelp, FileText, Globe2, LayoutDashboard, LifeBuoy, Link2,
  Menu, Plus, Search, Settings2, ShieldCheck, Sparkles, Target,
  Users, Wallet, X
} from "lucide-react";

type NavItem = { label: string; icon: React.ElementType; section: string; available: boolean };
const navigation: NavItem[] = [
  { label: "Vue d'ensemble", icon: LayoutDashboard, section: "WORKSPACE", available: true },
  { label: "Campagnes", icon: Target, section: "WORKSPACE", available: true },
  { label: "Calendrier", icon: CalendarDays, section: "WORKSPACE", available: true },
  { label: "Comptes sociaux", icon: Link2, section: "WORKSPACE", available: true },
  { label: "Audience & leads", icon: Users, section: "WORKSPACE", available: true },
  { label: "Catalogue", icon: Sparkles, section: "BUSINESS", available: true },
  { label: "Commandes", icon: FileText, section: "BUSINESS", available: true },
  { label: "Équipe", icon: Users, section: "BUSINESS", available: true },
  { label: "Facturation", icon: Wallet, section: "BUSINESS", available: false },
];
function Logo() {
  return (
    <div className="flex min-w-0 items-center">
      <img
        src="/farell-boost-logo.svg"
        alt="FARELL BOOST"
        width="620"
        height="150"
        className="h-auto w-[188px] max-w-full object-contain"
      />
    </div>
  );
}

function Sidebar({ active, setActive, open, onClose, onSelect, isStaff, isAdmin, userName, organizationName }: { active: string; setActive: (v:string)=>void; open:boolean; onClose:()=>void; onSelect: (v:string)=>void; isStaff:boolean; isAdmin:boolean; userName:string; organizationName:string }) {
  return <>
    {open && <button aria-label="Fermer le menu" onClick={onClose} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[254px] flex-col border-r border-white/[.07] bg-[#0d1320] px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex items-center justify-between px-2"><Logo/><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-white/5 lg:hidden"><X size={18}/></button></div>
      <button type="button" onClick={()=>onSelect("Paramètres de l’organisation")} className="mt-9 w-full rounded-2xl border border-white/[.08] bg-white/[.025] p-3 text-left transition hover:border-white/15">
        <div className="flex items-center gap-2"><div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-500/15 text-xs font-bold text-violet-300">FI</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-slate-200">{organizationName || "Votre organisation"}</div><div className="mt-0.5 text-[10px] text-slate-500">Espace entreprise</div></div><ChevronDown size={14} className="text-slate-500"/></div>
      </button>
      <div className="mt-8 flex-1 space-y-7 overflow-y-auto scrollbar-hide">
        {["WORKSPACE","BUSINESS"].map(section=><div key={section}><div className="mb-2 px-3 text-[9px] font-bold tracking-[.2em] text-slate-600">{section}</div><div className="space-y-1">{navigation.filter(n=>n.section===section).map(item=><button key={item.label} disabled={!item.available} onClick={()=>{if(!item.available)return;setActive(item.label);onSelect(item.label);onClose();}} className={`nav-item flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active===item.label?"active":"text-slate-400"} ${item.available?"":"cursor-not-allowed opacity-45"}`}><item.icon size={16} strokeWidth={1.8}/><span className="flex-1">{item.label}</span>{!item.available&&<span className="text-[8px] text-slate-600">À venir</span>}</button>)}</div></div>)}
        <div><div className="mb-2 px-3 text-[9px] font-bold tracking-[.2em] text-slate-600">PILOTAGE</div><button onClick={()=>{setActive("Analyses");onSelect("Analyses");onClose();}} className={`nav-item flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active==="Analyses"?"active":"text-slate-400"}`}><Activity size={16}/><span className="flex-1">Analyses</span></button>{isStaff && <button onClick={()=>{setActive("Traitement commandes");onSelect("Traitement commandes");onClose();}} className={`nav-item mt-1 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active==="Traitement commandes"?"active":"text-slate-400"}`}><FileText size={16}/><span>Traitement commandes</span></button>}{isStaff && <button onClick={()=>{setActive("Administration");onSelect("Administration");onClose();}} className={`nav-item mt-1 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active==="Administration"?"active":"text-slate-400"}`}><ShieldCheck size={16}/><span>Catalogue admin</span></button>}{isAdmin && <button onClick={()=>{setActive("Utilisateurs");onSelect("Utilisateurs");onClose();}} className={`nav-item mt-1 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-[12px] font-medium ${active==="Utilisateurs"?"active":"text-slate-400"}`}><Users size={16}/><span>Utilisateurs</span></button>}</div>
      </div>
      <div className="rounded-2xl border border-[#b7f36b]/15 bg-gradient-to-br from-[#b7f36b]/[.09] to-transparent p-3.5">
        <div className="flex items-center gap-2 text-[#c9f99a]"><Sparkles size={14}/><span className="text-[11px] font-semibold">Boost Intelligence</span></div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-400">Votre copilote de croissance sera bientôt disponible.</p>
        <div className="mt-1.5 text-[9px] text-slate-500">En préparation</div>
      </div>
      <div className="mt-4 flex items-center gap-2 border-t border-white/[.07] pt-4"><div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[#d9f99d] to-[#789c4b] text-[10px] font-bold text-[#14200b]">{userName.trim().split(/\s+/).map(part=>part[0]).slice(0,2).join("").toUpperCase() || "U"}</div><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-semibold text-slate-200">{userName || "Utilisateur"}</div><div className="text-[9px] text-slate-500">Compte connecté</div></div><button type="button" onClick={()=>onSelect("Paramètres du compte")} aria-label="Paramètres du compte" title="Paramètres du compte" className="rounded-lg p-1 text-slate-500 transition hover:bg-white/5 hover:text-slate-200"><Settings2 size={16}/></button></div>
    </aside>
  </>;
}

type DashboardOrder = {
  id: string;
  status: string;
  createdAt: string;
  items: Array<{ serviceName: string; platformName: string; quantity: number }>;
  events?: Array<{ status: string; message: string | null; createdAt: string }>;
};
type DashboardLead = { id: string; status: string; nextFollowUpAt: string | null };
type DashboardCampaign = { id: string; status: string };
const statusLabels: Record<string, string> = {
  PENDING_REVIEW: "À vérifier", AWAITING_PAYMENT: "En attente de paiement",
  PAID: "Payée", QUEUED: "En file d'attente", IN_PROGRESS: "En cours",
  COMPLETED: "Terminée", PARTIALLY_COMPLETED: "Partiellement terminée",
  FAILED: "Échec", CANCELLED: "Annulée", REFUNDED: "Remboursée",
};
const dateLabel = (value: string) => new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "medium", timeStyle: "short"
}).format(new Date(value));

function App() {
  const router = useRouter();
  const [userName,setUserName] = useState("");
  const [organizationName,setOrganizationName] = useState("");
  const [isStaff,setIsStaff] = useState(false);
  const [isAdmin,setIsAdmin] = useState(false);
  const [authReady,setAuthReady] = useState(false);
  const [active,setActive]=useState("Vue d'ensemble");
  const [menuOpen,setMenuOpen]=useState(false);
  const [notice,setNotice]=useState(false);
  const [search,setSearch]=useState("");
  const [dashboardOrders,setDashboardOrders]=useState<DashboardOrder[]>([]);
  const [dashboardLeads,setDashboardLeads]=useState<DashboardLead[]>([]);
  const [dashboardCampaigns,setDashboardCampaigns]=useState<DashboardCampaign[]>([]);
  const [dueFollowUpCount,setDueFollowUpCount]=useState(0);
  const [dataLoading,setDataLoading]=useState(true);
  const [dataError,setDataError]=useState("");
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const meResponse = await fetch("/api/v1/auth/me", { cache: "no-store" });
        if (!meResponse.ok) { router.replace("/auth"); return; }
        const mePayload = await meResponse.json();
        if (mounted) { setUserName(mePayload.user.name); setIsStaff(mePayload.user.systemRole === "STAFF" || mePayload.user.systemRole === "ADMIN"); setIsAdmin(mePayload.user.systemRole === "ADMIN"); }
        const orgResponse = await fetch("/api/v1/organizations", { cache: "no-store" });
        if (!orgResponse.ok) throw new Error("Impossible de charger votre espace entreprise.");
        const orgPayload = await orgResponse.json();
        const organizationId = orgPayload.organizations?.[0]?.id;
        if (!organizationId) return;
        if (mounted) setOrganizationName(orgPayload.organizations?.[0]?.name ?? "Votre organisation");
        const [ordersResponse, leadsResponse, campaignsResponse] = await Promise.all([
          fetch(`/api/v1/orders?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" }),
          fetch(`/api/v1/leads?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" }),
          fetch(`/api/v1/campaigns?organizationId=${encodeURIComponent(organizationId)}`, { cache: "no-store" })
        ]);
        if (!ordersResponse.ok || !leadsResponse.ok || !campaignsResponse.ok) {
          throw new Error("Impossible de charger les indicateurs de votre espace.");
        }
        const [ordersPayload, leadsPayload, campaignsPayload] = await Promise.all([
          ordersResponse.json(), leadsResponse.json(), campaignsResponse.json()
        ]);
        const leads: DashboardLead[] = leadsPayload.leads ?? [];
        const now = Date.now();
        const dueCount = leads.filter(lead =>
          lead.nextFollowUpAt &&
          new Date(lead.nextFollowUpAt).getTime() <= now &&
          !["WON", "LOST"].includes(lead.status)
        ).length;
        if (mounted) {
          setDashboardOrders(ordersPayload.orders ?? []);
          setDashboardLeads(leads);
          setDueFollowUpCount(dueCount);
          setDashboardCampaigns(campaignsPayload.campaigns ?? []);
        }
      } catch (error) {
        if (mounted) setDataError(error instanceof Error ? error.message : "Erreur de chargement.");
      } finally {
        if (mounted) { setDataLoading(false); setAuthReady(true); }
      }
    })();
    return () => { mounted = false; };
  }, [router]);
  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.replace("/auth");
    router.refresh();
  }
  const activeLeadCount = dashboardLeads.filter(lead => ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL"].includes(lead.status)).length;
  const activeCampaignCount = dashboardCampaigns.filter(campaign => campaign.status !== "ARCHIVED").length;
  const activeOrderCount = dashboardOrders.filter(order =>
    ["PENDING_REVIEW", "AWAITING_PAYMENT", "PAID", "QUEUED", "IN_PROGRESS", "PARTIALLY_COMPLETED"].includes(order.status)
  ).length;
  const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
  const visibleOrders = dashboardOrders.filter(order => {
    if (!normalizedSearch) return true;
    const searchable = [order.id, statusLabels[order.status] ?? order.status, ...order.items.map(item => item.serviceName)].join(" ").toLocaleLowerCase("fr-FR");
    return searchable.includes(normalizedSearch);
  });
  if (!authReady) return (
    <main
      className="grid min-h-screen place-items-center overflow-hidden bg-[#090d16]"
      role="status"
      aria-label="Chargement de FARELL BOOST"
    >
      <div className="flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0.72, scale: 0.97 }}
          animate={{ opacity: [0.72, 1, 0.72], scale: [0.97, 1, 0.97] }}
          transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity }}
          className="w-[210px] sm:w-[248px]"
        >
          <img
            src="/farell-boost-logo.svg"
            alt="FARELL BOOST"
            width="620"
            height="150"
            className="h-auto w-full object-contain"
          />
        </motion.div>
        <span className="sr-only">Vérification de votre session et préparation de votre espace.</span>
      </div>
    </main>
  );
  return <div className="min-h-screen bg-[#090d16]">
    <Sidebar active={active} setActive={setActive} open={menuOpen} onClose={()=>setMenuOpen(false)} isStaff={isStaff} isAdmin={isAdmin} userName={userName} organizationName={organizationName} onSelect={(label)=>{if(label==="Campagnes") router.push("/campaigns"); if(label==="Calendrier") router.push("/calendar"); if(label==="Comptes sociaux") router.push("/social"); if(label==="Audience & leads") router.push("/leads"); if(label==="Analyses") router.push("/analytics"); if(label==="Commandes") router.push("/orders"); if(label==="Catalogue") router.push("/catalog"); if(label==="Administration") router.push("/admin/catalog"); if(label==="Utilisateurs") router.push("/admin/users"); if(label==="Équipe") router.push("/settings/team"); if(label==="Paramètres du compte") router.push("/settings/profile"); if(label==="Paramètres de l’organisation") router.push("/settings/organization"); if(label==="Traitement commandes") router.push("/admin/orders");}}/>
    <main className="min-h-screen lg:pl-[254px]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-white/[.07] bg-[#090d16]/85 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
        <div className="flex items-center gap-3"><button onClick={()=>setMenuOpen(true)} className="rounded-lg border border-white/10 p-2 text-slate-300 lg:hidden"><Menu size={17}/></button><div><div className="text-[12px] font-semibold text-slate-100">{active}</div><div className="mt-0.5 hidden text-[9px] text-slate-500 sm:block">{new Intl.DateTimeFormat("fr-FR",{dateStyle:"full"}).format(new Date())} <span className="mx-1.5 text-slate-700">/</span> Votre espace de croissance</div></div></div>
        <div className="flex items-center gap-2 sm:gap-3"><div className="relative hidden md:block"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher une commande..." className="h-9 w-48 rounded-xl border border-white/[.08] bg-white/[.025] pl-9 pr-3 text-[10px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-[#b7f36b]/40"/></div><button onClick={()=>setNotice(!notice)} className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/[.08] bg-white/[.025] text-slate-400 hover:text-white"><Bell size={15}/></button><button onClick={logout} className="h-9 rounded-xl border border-white/[.08] px-3 text-[10px] font-semibold text-slate-300 hover:bg-white/[.05]">Déconnexion</button><button onClick={()=>router.push("/campaigns")} className="hidden h-9 items-center gap-2 rounded-xl border border-[#b7f36b]/20 bg-[#b7f36b]/[.07] px-3 text-[10px] font-semibold text-[#c9f99a] transition hover:bg-[#b7f36b]/[.12] sm:flex"><Plus size={14}/> Nouvelle campagne</button></div>
        <AnimatePresence>{notice&&<motion.div initial={{opacity:0,y:-5}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-5}} className="absolute right-5 top-[62px] w-64 rounded-xl border border-white/10 bg-[#151e2f] p-4 shadow-2xl"><div className="text-xs font-semibold">Notifications</div><p className="mt-2 text-[10px] leading-relaxed text-slate-400">Aucune nouvelle notification. Les alertes apparaîtront ici.</p></motion.div>}</AnimatePresence>
      </header>
      <div className="dashboard-grid min-h-[calc(100vh-70px)] px-4 py-7 sm:px-7 lg:px-9">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#b7f36b]/15 bg-[#b7f36b]/[.06] px-2.5 py-1 text-[9px] font-semibold tracking-wide text-[#c9f99a]"><span className="h-1.5 w-1.5 rounded-full bg-[#b7f36b]"/> ESPACE DE PILOTAGE</div>
              <h1 className="font-[Manrope] text-[24px] font-extrabold tracking-tight text-white sm:text-[30px]">Bonjour, {userName || "votre espace"}</h1>
              <p className="mt-1.5 text-[11px] text-slate-500">État réel de votre activité dans FARELL BOOST.</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-white/[.09] bg-white/[.025] px-3 py-2.5 text-[10px] text-slate-400"><CalendarDays size={13}/>{new Intl.DateTimeFormat("fr-FR",{dateStyle:"long"}).format(new Date())}</div>
          </div>
          {dataError && <div role="alert" className="mb-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-[11px] text-rose-200">{dataError}</div>}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {label:"Prospects actifs",value:activeLeadCount,detail:"Opportunités non clôturées",icon:Users},
              {label:"Relances à effectuer",value:dueFollowUpCount,detail:"Échéances atteintes ou dépassées",icon:CalendarDays},
              {label:"Campagnes préparées",value:activeCampaignCount,detail:"Campagnes non archivées",icon:Target},
              {label:"Commandes actives",value:activeOrderCount,detail:"À traiter ou en cours d’exécution",icon:FileText},
            ].map(metric=><div key={metric.label} className="glass metric-glow rounded-2xl p-4 sm:p-5"><div className="flex items-center justify-between"><div className="text-[11px] font-medium text-slate-400">{metric.label}</div><div className="grid h-8 w-8 place-items-center rounded-xl border border-white/[.07] bg-white/[.035] text-slate-300"><metric.icon size={15}/></div></div><div className="mt-4 font-[Manrope] text-[27px] font-bold tracking-tight text-slate-100">{dataLoading?"—":metric.value.toLocaleString("fr-FR")}</div><div className="mt-2 text-[10px] text-slate-500">{metric.detail}</div></div>)}
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(290px,.85fr)]">
            <div className="space-y-4">
              <section className="glass rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="text-[13px] font-semibold text-slate-100">Commandes récentes</div><div className="mt-1 text-[10px] text-slate-500">Activité enregistrée dans votre espace</div></div><button onClick={()=>router.push("/orders")} className="text-[10px] font-semibold text-[#c9f99a] hover:text-white">Toutes les commandes <ChevronRight size={12} className="inline"/></button></div>
                {dataLoading ? <div className="grid min-h-40 place-items-center text-[11px] text-slate-500">Chargement des données…</div>
                : visibleOrders.length===0 ? <div className="grid min-h-48 place-items-center text-center"><div><FileText size={24} className="mx-auto text-slate-500"/><div className="mt-3 text-[12px] font-semibold text-slate-300">{normalizedSearch ? "Aucune commande correspondante" : "Aucune commande enregistrée"}</div><p className="mt-1 max-w-sm text-[10px] leading-relaxed text-slate-500">{normalizedSearch ? "Essayez un autre numéro, service ou statut." : "Les commandes réelles apparaîtront ici dès leur création. Aucun chiffre de démonstration n'est utilisé."}</p><button onClick={()=>router.push("/orders")} className="mt-4 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 hover:bg-white/5">Ouvrir les commandes</button></div></div>
                : <div className="mt-4 divide-y divide-white/[.06]">{visibleOrders.slice(0,5).map(order=><div key={order.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="text-[11px] font-semibold text-slate-200">CMD-{order.id.slice(-8).toUpperCase()}</div><div className="mt-1 truncate text-[10px] text-slate-500">{order.items.map(item=>item.serviceName).join(", ") || "Prestation"}</div></div><div className="flex items-center justify-between gap-4 sm:justify-end"><span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[9px] text-slate-300">{statusLabels[order.status] ?? order.status}</span><span className="text-[9px] text-slate-600">{dateLabel(order.createdAt)}</span></div></div>)}</div>}
              </section>
              <section className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between"><div><div className="text-[13px] font-semibold">Comptes sociaux</div><div className="mt-1 text-[10px] text-slate-500">État des connexions aux plateformes</div></div><Link2 size={16} className="text-slate-500"/></div>
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-white/[.12] px-4 py-4"><ShieldCheck size={17} className="mt-0.5 text-[#b7f36b]"/><div><div className="text-[11px] font-semibold text-slate-200">Aucun compte social connecté</div><p className="mt-1 text-[10px] leading-relaxed text-slate-500">Les statistiques d&apos;audience et les performances seront affichées uniquement après activation d’une intégration officielle et autorisée.</p></div></div>
              </section>
            </div>
            <div className="space-y-4">
              <section className="glass rounded-2xl p-5"><div className="text-[13px] font-semibold">Configuration de l’espace</div><p className="mt-1 text-[10px] text-slate-500">Fonctionnalités à connecter pour exploiter la plateforme.</p><div className="mt-4 space-y-3">{[{icon:Link2,title:"Comptes sociaux",desc:"Connexion OAuth via les API officielles"},{icon:CalendarDays,title:"Calendrier éditorial",desc:"Planification et publication autorisée"},{icon:Target,title:"Campagnes et acquisition",desc:"Suivi des campagnes et des prospects"}].map(item=><div key={item.title} className="flex gap-3"><div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.04] text-slate-400"><item.icon size={14}/></div><div><div className="text-[10px] font-semibold text-slate-200">{item.title}</div><div className="mt-0.5 text-[9px] text-slate-500">{item.desc}</div></div></div>)}</div></section>
              <section className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[13px] font-semibold text-slate-100">Accès rapides</div>
                    <p className="mt-1 text-[10px] text-slate-500">Passez directement à l’action.</p>
                  </div>
                  <ChevronRight size={15} className="text-slate-500" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {[
                    { label: "Ajouter un prospect", icon: Users, href: "/leads" },
                    { label: "Préparer une campagne", icon: Target, href: "/campaigns" },
                    { label: "Planifier un contenu", icon: CalendarDays, href: "/calendar" },
                    { label: "Connecter un réseau", icon: Link2, href: "/social" },
                  ].map(action => (
                    <button
                      key={action.label}
                      onClick={() => router.push(action.href)}
                      className="flex min-h-[72px] flex-col items-start justify-between rounded-xl border border-white/[.08] bg-white/[.025] p-3 text-left transition hover:border-[#b7f36b]/25 hover:bg-[#b7f36b]/[.05]"
                    >
                      <action.icon size={15} className="text-[#c9f99a]" />
                      <span className="text-[10px] font-medium leading-snug text-slate-300">{action.label}</span>
                    </button>
                  ))}
                </div>
              </section>
              <section className="relative overflow-hidden rounded-2xl border border-[#b7f36b]/15 bg-gradient-to-br from-[#b7f36b]/[.12] via-[#17251b] to-[#111827] p-5"><div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-[#b7f36b]/10 blur-2xl"/><div className="relative"><div className="flex items-center gap-2 text-[#c9f99a]"><Sparkles size={15}/><span className="text-[11px] font-bold">FARELL BOOST</span></div><p className="mt-2 text-[12px] font-semibold leading-relaxed text-white">Une croissance qui se pilote. Pas qui se devine.</p><p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">Les indicateurs s&apos;activent à mesure que vos services et intégrations réels sont configurés.</p></div></section>
            </div>
          </div>
          <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-white/[.06] pt-4 text-[9px] text-slate-600 sm:flex-row"><span>© 2026 FARELL BOOST · Un produit Farell Industry</span><span className="flex items-center gap-3"><span className="flex items-center gap-1"><Globe2 size={10}/> Global</span><span className="flex items-center gap-1"><CircleHelp size={10}/> Centre d&apos;aide</span><span className="flex items-center gap-1"><LifeBuoy size={10}/> Support</span></span></footer>
        </div>
      </div>
    </main>
  </div>;
}

export default App;
