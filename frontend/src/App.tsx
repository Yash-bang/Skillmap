import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, ChevronRight, CircleHelp, Code2, FileText, Plus, Sparkles, Target, Trash2, X } from 'lucide-react';

type Match = { skill: string; score: number; status: 'matched' | 'developing' | 'gap'; evidence: string[] };
type Job = { id: number; title: string; company: string; description: string; overall_score: number; matches: Match[]; gaps: string[] };
type Profile = { name: string; skills: string[]; experience: string } | null;
type Dashboard = { profile: Profile; jobs: Job[] };
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const starterSkills = ['Python', 'React', 'SQL', 'Git'];
const sampleProfile = {
  name: 'Mira Patel',
  skills: ['Python', 'React', 'SQL', 'Git', 'Data analysis'],
  experience: 'Built a volunteer scheduling tool with React and Python. Used SQL to clean and analyze survey data for a campus research project. Worked with a small team, documented decisions, and presented findings to stakeholders.',
};
const sampleJobs = [
  {
    title: 'Junior Data Analyst',
    company: 'Northstar Health',
    description: 'Northstar Health is looking for a curious Junior Data Analyst. You will use Python, SQL, pandas and data analysis to turn operational data into clear recommendations. Build dashboards, validate datasets, and share findings with stakeholders. Git experience and strong communication are valued. Familiarity with AWS and machine learning is a plus.',
  },
  {
    title: 'Frontend Engineer',
    company: 'Common Ground',
    description: 'Join our product team as a Frontend Engineer. Build accessible web experiences with React, TypeScript, JavaScript and REST APIs. Work closely with design and product, write testing with Jest, and use Git in a collaborative workflow. Experience with Python, SQL, Docker and communication with stakeholders is helpful.',
  },
];

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(`${API}${path}`, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } }); }
  catch { throw new Error(`Could not reach the API at ${API}. Start the FastAPI server and try again.`); }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const detail = typeof body.detail === 'string' ? body.detail : Array.isArray(body.detail) ? body.detail.map((item: { loc?: (string | number)[]; msg?: string }) => `${item.loc?.at(-1) ?? 'field'}: ${item.msg ?? 'invalid value'}`).join('; ') : 'Check the fields and try again.';
    throw new Error(detail);
  }
  return response.status === 204 ? undefined as T : response.json();
}

export default function App() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [showJob, setShowJob] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [loadingSample, setLoadingSample] = useState(false);
  const [connected, setConnected] = useState(false);
  const [activeSection, setActiveSection] = useState<'overview' | 'roles'>('overview');
  const refresh = async () => { setError(''); try { setData(await request<Dashboard>('/api/dashboard')); setConnected(true); } catch (e) { setConnected(false); setError(e instanceof Error ? e.message : 'Could not connect to SkillMap API.'); } finally { setBusy(false); } };
  useEffect(() => { void refresh(); }, []);
  const profile = data?.profile;
  const average = useMemo(() => data?.jobs.length ? Math.round(data.jobs.reduce((sum, j) => sum + j.overall_score, 0) / data.jobs.length) : 0, [data]);
  const totalGaps = useMemo(() => new Set(data?.jobs.flatMap(j => j.gaps) ?? []).size, [data]);

  async function saveProfile(form: Profile) {
    if (!form) return;
    try { await request('/api/profile', { method: 'PUT', body: JSON.stringify(form) }); setShowProfile(false); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save profile.'); }
  }
  async function addJob(job: { title: string; company: string; description: string }) {
    try { await request('/api/jobs', { method: 'POST', body: JSON.stringify(job) }); setShowJob(false); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not add role.'); }
  }
  async function removeJob(id: number) {
    try { await request(`/api/jobs/${id}`, { method: 'DELETE' }); await refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not remove role.'); }
  }

  async function loadSampleWorkspace() {
    setLoadingSample(true);
    setError('');
    try {
      await request('/api/profile', { method: 'PUT', body: JSON.stringify(sampleProfile) });
      for (const job of sampleJobs) {
        await request('/api/jobs', { method: 'POST', body: JSON.stringify(job) });
      }
      await refresh();
      setExpanded(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the sample workspace.');
    } finally {
      setLoadingSample(false);
    }
  }

  if (busy) return <main className="center-state"><div className="loader"/><p>Preparing your skill map…</p></main>;
  return <div className="app-shell">
    <aside className="sidebar"><a className="brand" href="#overview" onClick={() => setActiveSection('overview')}><span className="brand-mark"><Target size={20}/></span><span>skillmap<span className="brand-period">.</span></span></a>
      <div className="workspace-label">YOUR WORKSPACE</div><nav><a className={`nav-item ${activeSection === 'overview' ? 'active' : ''}`} aria-current={activeSection === 'overview' ? 'page' : undefined} href="#overview" onClick={() => setActiveSection('overview')}><span className="nav-icon"><Target size={17}/></span>Overview</a><a className={`nav-item ${activeSection === 'roles' ? 'active' : ''}`} aria-current={activeSection === 'roles' ? 'page' : undefined} href="#roles" onClick={() => setActiveSection('roles')}><span className="nav-icon"><BriefcaseBusiness size={17}/></span>Role matches<span className="nav-count">{data?.jobs.length ?? 0}</span></a></nav>
      <div className="side-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><b>Make your next move</b><p>Add roles that interest you. SkillMap will surface what you already bring and what to learn next.</p></div><div className="profile-mini"><div className="avatar">{profile?.name?.slice(0, 1).toUpperCase() ?? 'S'}</div><div className="profile-mini-copy"><b>{profile?.name || 'Your profile'}</b><span>{profile ? `${profile.skills.length} skills listed` : 'Set up your profile'}</span></div><button className="mini-edit" onClick={() => setShowProfile(true)} aria-label="Edit profile">···</button></div></div>
    </aside>
    <main className="main-panel" id="overview"><header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14}/> <span>{activeSection === 'roles' ? 'Role matches' : 'Overview'}</span></div><div className="top-actions"><span className={`saved-indicator ${connected ? 'online' : 'offline'}`} title={connected ? 'The local API is responding' : 'The local API could not be reached'}><i/> {connected ? 'Local API connected' : 'API offline'}</span><button className="avatar small" onClick={() => setShowProfile(true)} aria-label="Edit your profile">{profile?.name?.slice(0, 1).toUpperCase() ?? 'S'}</button></div></header>
      <div className="content"><div className="welcome-row"><div><div className="eyebrow"><Sparkles size={14}/> YOUR CAREER, IN FOCUS</div><h1>{profile ? `Good to see you, ${profile.name.split(' ')[0]}.` : 'Your next move, mapped.'}</h1><p className="subhead">A clearer picture of where you are — and where you could go next.</p></div><button className="button primary" onClick={() => setShowJob(true)}><Plus size={17}/> Add a role</button></div>
        {error && <div className="error-banner" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
        <section className="metric-grid"><article className="metric-card"><div className="metric-top"><span>ROLES EXPLORED</span><span className="metric-icon violet"><BriefcaseBusiness size={17}/></span></div><strong>{data?.jobs.length ?? 0}</strong><p>{data?.jobs.length ? 'opportunities on your radar' : 'Add a role to get started'}</p></article><article className="metric-card"><div className="metric-top"><span>AVERAGE ALIGNMENT</span><span className="metric-icon mint"><Target size={17}/></span></div><strong>{data?.jobs.length ? `${average}%` : '—'}</strong><p>across your saved roles</p></article><article className="metric-card"><div className="metric-top"><span>SKILLS TO GROW</span><span className="metric-icon amber"><Code2 size={17}/></span></div><strong>{totalGaps || '—'}</strong><p>distinct gaps to explore</p></article></section>
        {!profile && <section className="setup-banner"><div className="setup-art"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-center"><Target size={24}/></div><span className="art-dot dot-a"/><span className="art-dot dot-b"/><span className="art-dot dot-c"/></div><div className="setup-copy"><span className="pill">A GOOD PLACE TO START</span><h2>Start with what you already know</h2><p>Add your skills, projects, and experience. SkillMap will connect them to the requirements in roles you care about.</p><button className="button dark" onClick={() => setShowProfile(true)}>Build your profile <ArrowUpRight size={16}/></button></div><div className="setup-number">01 <span>/ 03</span></div></section>}
        <div className="section-heading" id="roles"><div><div className="eyebrow muted">YOUR SHORTLIST</div><h2>Roles on your radar <span className="heading-count">{data?.jobs.length ?? 0}</span></h2></div>{!!data?.jobs.length && <button className="text-button" onClick={() => setShowJob(true)}>Add another <Plus size={15}/></button>}</div>
        {!data?.jobs.length ? <section className="empty-card"><div className="empty-illustration"><FileText size={22}/><span><Plus size={13}/></span></div><h3>Put your first role on the map</h3><p>Paste a job description and see which requirements line up with your experience, with the evidence behind every match.</p><div className="empty-actions"><button className="button primary" onClick={() => setShowJob(true)}><Plus size={16}/> Add a role</button><button className="button outline" disabled={loadingSample} onClick={() => void loadSampleWorkspace()}>{loadingSample ? 'Setting things up…' : 'Explore a sample workspace'} <ArrowUpRight size={15}/></button></div><span className="empty-note">Your profile and saved roles stay in your local database.</span></section> : <div className="job-list">{data.jobs.map(job => <article className={`job-card ${expanded === job.id ? 'expanded' : ''}`} key={job.id}><button className="job-summary" aria-expanded={expanded === job.id} onClick={() => setExpanded(expanded === job.id ? null : job.id)}><div className="company-avatar">{job.company?.slice(0,1).toUpperCase() || 'R'}</div><div className="job-title"><h3>{job.title}</h3><p>{job.company || 'Company not specified'} <span>·</span> {job.matches.length} skills detected</p></div><div className="score-wrap"><div className={`score-circle ${job.overall_score >= 70 ? 'score-high' : job.overall_score >= 40 ? 'score-mid' : 'score-low'}`}><span>{job.overall_score}</span><small>%</small></div><span>alignment</span></div><ChevronRight className="job-chevron" size={18}/></button>{expanded === job.id && <div className="job-details"><div className="detail-intro"><div><span className="pill">MATCH BREAKDOWN</span><p><b>{job.matches.filter(m => m.status === 'matched').length} direct matches</b> · <b>{job.gaps.length} areas to build</b></p></div><button className="delete-button" onClick={() => void removeJob(job.id)} aria-label={`Remove ${job.title}`}><Trash2 size={16}/></button></div><div className="skill-grid">{job.matches.map(m => <div className="skill-row" key={m.skill}><div className={`skill-status ${m.status}`}>{m.status === 'matched' ? <Check size={13}/> : m.status === 'developing' ? <Sparkles size={13}/> : <Plus size={13}/>}</div><div className="skill-main"><div className="skill-label"><b>{m.skill}</b><span className={`status-label ${m.status}`}>{m.status}</span></div><div className="progress-track"><div className={`progress-fill ${m.status}`} style={{ width: `${m.score}%` }}/></div>{m.evidence[0] && <p className="evidence">“{m.evidence[0]}”</p>}</div><b className="skill-percent">{m.score}%</b></div>)}</div><div className="score-note"><Sparkles size={14}/> Scores reflect skill mentions and text similarity. Use them to guide learning, not as a hiring prediction.</div></div>}</article>)}</div>}
        <footer><span>SkillMap <b>·</b> built for the next version of you</span><span>Transparent by design <span className="footer-dot">●</span> Local-first</span></footer>
      </div>
    </main>
    {showProfile && <ProfileModal initial={profile} onClose={() => setShowProfile(false)} onSave={saveProfile}/>}
    {showJob && <JobModal onClose={() => setShowJob(false)} onSave={addJob}/>}
  </div>;
}

function ModalFrame({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><header className="modal-header"><div><span className="eyebrow muted">SKILLMAP WORKSPACE</span><h2>{title}</h2><p>{description}</p></div><button className="close-button" onClick={onClose} aria-label="Close"><X size={18}/></button></header>{children}</section></div>;
}

function ProfileModal({ initial, onClose, onSave }: { initial: Profile | undefined; onClose: () => void; onSave: (value: Profile) => Promise<void> }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [skillText, setSkillText] = useState(initial?.skills.join(', ') ?? starterSkills.join(', '));
  const [experience, setExperience] = useState(initial?.experience ?? '');
  const [saving, setSaving] = useState(false);
  return <ModalFrame title="Your skill profile" description="Tell us what you know. This is your baseline for every role match." onClose={onClose}><form className="form" onSubmit={async e => { e.preventDefault(); setSaving(true); await onSave({ name, skills: skillText.split(',').map(s => s.trim()).filter(Boolean), experience }); setSaving(false); }}><label>Your name<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Mira Patel"/></label><label>Skills <span>Separate skills with commas</span><input value={skillText} onChange={e => setSkillText(e.target.value)} placeholder="Python, React, SQL"/></label><label>Experience and projects <span>More context helps the matching model</span><textarea rows={5} maxLength={12000} value={experience} onChange={e => setExperience(e.target.value)} placeholder="Describe projects, coursework, internships, and what you built…"/></label><div className="form-note"><Sparkles size={15}/> Your text is matched locally and saved in your local SQLite database.</div><div className="modal-actions"><button type="button" className="button outline" onClick={onClose}>Cancel</button><button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button></div></form></ModalFrame>;
}

function JobModal({ onClose, onSave }: { onClose: () => void; onSave: (value: { title: string; company: string; description: string }) => Promise<void> }) {
  const [title, setTitle] = useState(''); const [company, setCompany] = useState(''); const [description, setDescription] = useState(''); const [saving, setSaving] = useState(false);
  return <ModalFrame title="Add a role to explore" description="Paste the full description to get a more useful comparison." onClose={onClose}><form className="form" onSubmit={async e => { e.preventDefault(); setSaving(true); await onSave({ title, company, description }); setSaving(false); }}><div className="form-two"><label>Role title<input required maxLength={160} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Junior Data Analyst"/></label><label>Company <span>Optional</span><input maxLength={160} value={company} onChange={e => setCompany(e.target.value)} placeholder="Company name"/></label></div><label>Job description <span>At least 40 characters · {description.length}/30,000</span><textarea required minLength={40} maxLength={30000} rows={9} value={description} onChange={e => setDescription(e.target.value)} placeholder="Paste the responsibilities and qualifications here…"/></label><div className="form-note"><Sparkles size={15}/> Known skills are extracted and ranked against your profile. Your job text stays local.</div><div className="modal-actions"><button type="button" className="button outline" onClick={onClose}>Cancel</button><button className="button primary" disabled={saving || description.length < 40}>{saving ? 'Mapping role…' : 'Map this role'}</button></div></form></ModalFrame>;
}
