import {
  ArrowUpRight, Bell, BookOpen, Bus, CalendarDays, ChevronDown, ChevronRight,
  CircleHelp, ClipboardCheck, CreditCard, GraduationCap, LayoutDashboard,
  MessageSquare, MoreHorizontal, Plus, Search, Settings2, ShieldCheck, Users,
  Wallet, Clock3
} from "lucide-react";

const navGroups = [
  { title: "WORKSPACE", items: [
    { label: "Overview", icon: LayoutDashboard, active: true },
    { label: "Students", icon: GraduationCap },
    { label: "Staff & Teachers", icon: Users },
    { label: "Attendance", icon: ClipboardCheck },
    { label: "Academics", icon: BookOpen },
    { label: "Timetable", icon: CalendarDays },
  ]},
  { title: "SCHOOL OPERATIONS", items: [
    { label: "Fees & Finance", icon: Wallet },
    { label: "Communication", icon: MessageSquare },
    { label: "Transport", icon: Bus },
  ]},
];
const activities = [
  { initials: "AO", name: "Attendance submitted", detail: "Mrs. A. Okafor · Primary 5 Blue", time: "8:42 AM", tone: "mint" },
  { initials: "FE", name: "Fee payment recorded", detail: "Student fee ledger · Demo record", time: "8:26 AM", tone: "blue" },
  { initials: "RS", name: "Assessment uploaded", detail: "Mr. R. Salami · Mathematics", time: "Yesterday", tone: "violet" },
];
const classes = [
  { name: "Primary 4 Gold", subject: "Mathematics", teacher: "Mrs. A. Okafor", time: "09:00 – 09:40", status: "In progress", progress: 68 },
  { name: "JSS 2 Blue", subject: "Basic Science", teacher: "Mr. R. Salami", time: "09:00 – 09:40", status: "In progress", progress: 54 },
  { name: "SS 1 A", subject: "English Language", teacher: "Mrs. T. Bello", time: "10:00 – 10:40", status: "Upcoming", progress: 0 },
];
function MetricCard({ label, value, note, icon: Icon, trend, color }: {
  label: string; value: string; note: string; icon: typeof Users; trend: string; color: string;
}) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${color}`}><Icon size={18}/></span></div><div className="metric-value">{value}</div><div className="metric-foot"><span className="trend"><ArrowUpRight size={14}/>{trend}</span><span>{note}</span></div></article>;
}
export default function Home() {
  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><GraduationCap size={23}/></span><span>schoolpilot<span className="brand-ng">NG</span><small>School operations, simplified</small></span></a>
      <div className="school-switch"><span className="school-avatar">C</span><span className="school-switch-text"><b>Crestview Academy</b><small>Demo workspace</small></span><ChevronDown size={16}/></div>
      <nav className="side-nav">{navGroups.map(group => <section key={group.title}><p className="nav-heading">{group.title}</p>{group.items.map(item => <a key={item.label} href={item.active ? "#" : "#modules"} className={`nav-link ${item.active ? "active" : ""}`}><item.icon size={18}/><span>{item.label}</span>{item.label === "Communication" && <i className="nav-count">3</i>}</a>)}</section>)}</nav>
      <div className="sidebar-bottom"><a className="nav-link" href="#modules"><Settings2 size={18}/><span>Settings</span></a><a className="nav-link" href="#help"><CircleHelp size={18}/><span>Help centre</span></a><div className="profile-mini"><div className="profile-avatar">FA</div><div><b>School Admin</b><small>Administrator</small></div><MoreHorizontal size={18}/></div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>Overview</b></div><div className="top-actions"><div className="search-box"><Search size={16}/><span>Search anything...</span><kbd>⌘ K</kbd></div><button className="icon-button" aria-label="Notifications"><Bell size={19}/><i/></button><div className="top-avatar">FA</div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> SCHOOL OVERVIEW</div><h1>Good morning, Admin <span>✦</span></h1><p>Here’s what’s happening across your school today.</p></div><button className="date-button"><CalendarDays size={16}/> Tuesday, 16 December 2026 <ChevronDown size={15}/></button></div>
        <div className="demo-notice"><ShieldCheck size={17}/><span><b>Preview workspace</b> — figures and activity below are sample data, not live school records.</span></div>
        <div className="section-heading"><div><h2>At a glance</h2><p>Your school’s key numbers for this term</p></div><button className="subtle-button">This term <ChevronDown size={14}/></button></div>
        <div className="metrics-grid">
          <MetricCard label="Total students" value="1,248" note="vs last term" trend="+8.2%" icon={GraduationCap} color="violet"/>
          <MetricCard label="Teaching staff" value="64" note="active staff" trend="+3 new" icon={Users} color="blue"/>
          <MetricCard label="Attendance today" value="94.6%" note="1,180 present" trend="+2.4%" icon={ClipboardCheck} color="mint"/>
          <MetricCard label="Fees collected" value="₦18.4m" note="of ₦24.0m expected" trend="76.7%" icon={CreditCard} color="amber"/>
        </div>
        <div className="content-grid">
          <section className="panel classes-panel"><div className="panel-heading"><div><h2>Classroom activity</h2><p>Today’s timetable at a glance</p></div><a href="#modules">View timetable <ChevronRight size={14}/></a></div>
            <div className="class-list">{classes.map((c,i)=><div className="class-row" key={c.name}><div className={`class-symbol symbol-${i}`}><BookOpen size={18}/></div><div className="class-info"><b>{c.name}</b><span>{c.subject} · {c.teacher}</span><div className="progress-track"><i style={{width:`${c.progress}%`}}/></div></div><div className="class-meta"><span className={c.progress ? "status-live" : "status-next"}>{c.status}</span><small><Clock3 size={12}/>{c.time}</small></div></div>)}</div>
            <div className="panel-footer"><span>Showing sample timetable entries</span><button aria-label="More classroom activity"><MoreHorizontal size={18}/></button></div>
          </section>
          <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest updates from your school</p></div><button className="dots-button" aria-label="More activity"><MoreHorizontal size={19}/></button></div>
            <div className="activity-list">{activities.map(a=><div className="activity-row" key={a.name}><div className={`activity-avatar ${a.tone}`}>{a.initials}</div><div className="activity-copy"><b>{a.name}</b><span>{a.detail}</span></div><time>{a.time}</time></div>)}</div><a className="activity-link" href="#modules">View all activity <ChevronRight size={14}/></a>
          </section>
        </div>
        <div className="section-heading modules-heading" id="modules"><div><h2>School management</h2><p>Quick access to your everyday tools</p></div><button className="primary-button"><Plus size={16}/> Add new</button></div>
        <div className="module-grid">{[{icon:GraduationCap,title:"Student records",desc:"Admissions, profiles and class lists",color:"violet"},{icon:ClipboardCheck,title:"Attendance",desc:"Daily registers and attendance reports",color:"mint"},{icon:BookOpen,title:"Academics & results",desc:"Subjects, assessments and report cards",color:"blue"},{icon:Wallet,title:"Fees & finance",desc:"Invoices, payments and balances",color:"amber"}].map(m=><a href="#modules" className="module-card" key={m.title}><span className={`module-icon ${m.color}`}><m.icon size={20}/></span><span className="module-copy"><b>{m.title}</b><small>{m.desc}</small></span><ChevronRight size={17}/></a>)}</div>
        <footer className="page-footer"><span>SchoolPilot NG · Independent school management platform</span><span>Built for schools in Nigeria <span className="footer-dot">•</span> v0.1.0</span></footer>
      </div>
    </section>
  </main>;
}
