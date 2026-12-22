import { useEffect, useState } from "react";
import {
  Activity, Archive, Bell, Clapperboard, Clock3, FileVideo2,
  FolderKanban, LayoutDashboard, Plus, Radio, Settings2,
  ShieldCheck, Sparkles, Upload, Video
} from "lucide-react";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Projects", icon: FolderKanban },
  { label: "Sources", icon: Radio },
  { label: "Review Queue", icon: ShieldCheck },
  { label: "Settings", icon: Settings2 }
];

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [status, setStatus] = useState({ database: "connecting" });
  const [projects, setProjects] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");

  async function refresh() {
    try {
      const [appStatus, rows] = await Promise.all([
        window.studio.getStatus(),
        window.studio.listProjects()
      ]);
      setStatus(appStatus);
      setProjects(rows);
    } catch (error) {
      setStatus({ database: "error", error: error.message });
    }
  }

  useEffect(() => { refresh(); }, []);

  async function createProject(event) {
    event.preventDefault();
    if (!title.trim()) return;
    await window.studio.createProject(title);
    setTitle("");
    setShowCreate(false);
    await refresh();
    setPage("Projects");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Clapperboard size={21} /></div>
          <div><strong>RECAP<span>STUDIO</span></strong><small>COUNTER-STRIKE 2</small></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navigation.map(({ label, icon: Icon }) => (
            <button key={label} className={page === label ? "nav-item active" : "nav-item"} onClick={() => setPage(label)}>
              <Icon size={17} /><span>{label}</span>
              {label === "Review Queue" && <i className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="system-card">
            <div className="system-heading"><span className="status-light" /> LOCAL SYSTEM</div>
            <div className="system-row"><span>Database</span><b>{status.database || "unknown"}</b></div>
            <div className="system-row"><span>Runtime</span><b>Electron</b></div>
          </div>
          <div className="profile"><div className="avatar">CS</div><div><b>Studio Operator</b><small>Local workspace</small></div></div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">WORKSPACE <span>/</span> <b>{page.toUpperCase()}</b></div>
          <div className="top-actions"><div className="live-pill"><span /> DEVELOPMENT MODE</div><button className="icon-button" aria-label="Notifications"><Bell size={18} /></button></div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div><div className="eyebrow"><Sparkles size={13} /> YOUR CS2 CONTENT WORKFLOW</div><h1>{page === "Dashboard" ? "Production overview" : page}</h1><p>Collect the moments. Build the story. Create the recap.</p></div>
            <button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> New project</button>
          </section>

          {page === "Dashboard" && <>
            <section className="stats-grid">
              <Stat icon={FolderKanban} label="TOTAL PROJECTS" value={String(projects.length).padStart(2, "0")} note="Saved locally" />
              <Stat icon={Video} label="VIDEOS IN PRODUCTION" value="00" note="Pipeline not configured yet" />
              <Stat icon={Clock3} label="AWAITING REVIEW" value="00" note="Approval required to publish" />
              <Stat icon={Activity} label="SYSTEM STATUS" value="READY" note="Local workspace online" />
            </section>
            <section className="content-grid">
              <div className="panel project-panel">
                <div className="panel-heading"><div><h2>Recent projects</h2><p>Your latest recap workspaces</p></div><button className="text-button" onClick={() => setPage("Projects")}>View all <span>↗</span></button></div>
                {projects.length === 0 ? <div className="empty-state"><div className="empty-icon"><FileVideo2 size={25} /></div><h3>No projects yet</h3><p>Create a project to start organizing matches, clips, and recap scripts.</p><button className="secondary-button" onClick={() => setShowCreate(true)}><Plus size={15} /> Create first project</button></div> : <ProjectList projects={projects} />}
              </div>
              <div className="panel pipeline-panel">
                <div className="panel-heading"><div><h2>Production pipeline</h2><p>Daily recap workflow</p></div><span className="tag">PLANNED</span></div>
                <PipelineStep number="01" title="Collect sources" detail="Matches, news, demos and footage" />
                <PipelineStep number="02" title="Verify & analyze" detail="Cross-check facts and rank highlights" />
                <PipelineStep number="03" title="Script & narration" detail="Myanmar script, voice and subtitles" />
                <PipelineStep number="04" title="Render & review" detail="Long video and vertical Shorts" last />
                <div className="pipeline-note"><ShieldCheck size={16} /><span>Publishing stays locked until you approve the final video.</span></div>
              </div>
            </section>
            <section className="bottom-banner"><div className="banner-icon"><Upload size={19} /></div><div><b>Manual import is part of the workflow</b><p>Add local recordings, CS2 demo files, or source links when you're ready.</p></div><span className="banner-status">SOURCE MANAGER · NEXT STAGE</span></section>
          </>}

          {page === "Projects" && <div className="panel full-panel"><div className="panel-heading"><div><h2>All projects</h2><p>Projects are stored in your local SQLite database.</p></div><button className="primary-button small" onClick={() => setShowCreate(true)}><Plus size={15} /> New project</button></div>{projects.length ? <ProjectList projects={projects} /> : <div className="empty-state"><div className="empty-icon"><Archive size={24} /></div><h3>Your project list is empty</h3><p>Create your first CS2 recap project.</p></div>}</div>}
          {page !== "Dashboard" && page !== "Projects" && <div className="panel placeholder-panel"><div className="empty-icon"><Radio size={25} /></div><h2>{page} module</h2><p>This module will be added in its own implementation stage. Existing project and database foundations remain intact.</p></div>}
        </div>
      </main>

      {showCreate && <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowCreate(false)}><form className="modal" onSubmit={createProject}><div className="modal-kicker">NEW WORKSPACE</div><h2>Create a recap project</h2><p>Start a workspace for a tournament, match, player story, or daily CS2 recap.</p><label htmlFor="project-title">PROJECT NAME</label><input id="project-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. BLAST Premier — Daily Recap" /><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary-button" type="submit" disabled={!title.trim()}>Create project</button></div></form></div>}
    </div>
  );
}

function Stat({ icon: Icon, label, value, note }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><Icon size={17} /></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>;
}
function PipelineStep({ number, title, detail, last }) {
  return <div className={last ? "pipeline-step last" : "pipeline-step"}><div className="step-number">{number}</div><div><b>{title}</b><small>{detail}</small></div><span className="step-state">NOT STARTED</span></div>;
}
function ProjectList({ projects }) {
  return <div className="project-list">{projects.map((project) => <div className="project-row" key={project.id}><div className="project-symbol"><FileVideo2 size={18} /></div><div className="project-info"><b>{project.title}</b><small>Created {new Date(project.created_at.replace(" ", "T") + "Z").toLocaleDateString()}</small></div><span className="project-status">{project.status}</span></div>)}</div>;
}