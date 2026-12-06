import React, { useEffect, useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, AlertCircle, ArrowRight, ArrowUpRight, BrainCircuit, Building2, Check, ChevronDown, ChevronUp, Clock3, Compass, Copy, Cpu, Database, FileSearch, KeyRound, Lightbulb, LockKeyhole, MessageSquare, Radar, RefreshCw, Search, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles, Target, Users, Zap, Radio, Code2, Terminal, Save, Trash2, Pencil, Bookmark, Globe2, ScanSearch } from 'lucide-react';
import { useSignal } from '../context/SignalContext';
import { BattleCard } from '../types';

const Frame: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="workspace-page">{children}</div>;
const Header: React.FC<{ eyebrow: string; title: string; description: string; action?: React.ReactNode }> = ({ eyebrow, title, description, action }) => <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action ? <div className="page-heading-action">{action}</div> : null}</div>;
const Panel: React.FC<{ children: React.ReactNode; className?: string; title?: string; description?: string; action?: React.ReactNode }> = ({ children, className = '', title, description, action }) => <section className={'surface-panel ' + className}>{title || description || action ? <div className="panel-heading"><div>{title ? <h2>{title}</h2> : null}{description ? <p>{description}</p> : null}</div>{action}</div> : null}{children}</section>;
const Badge: React.FC<{ children: React.ReactNode; tone?: 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'muted' }> = ({ children, tone = 'muted' }) => <span className={'status-badge status-' + tone}>{children}</span>;
const SourceNote: React.FC<{ children?: React.ReactNode }> = ({ children = 'Seeded preview records — not verified live market intelligence.' }) => <div className="data-source-note"><Database size={14} /><span>{children}</span></div>;
const Metric: React.FC<{ label: string; value: React.ReactNode; detail: string; icon: React.ReactNode; tone?: string }> = ({ label, value, detail, icon, tone = 'blue' }) => (
  <div className={'metric-card metric-' + tone}>
    <div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div>
    <div className="metric-value">{value}</div>
    <div className="metric-detail">{detail}</div>
  </div>
);
const Empty: React.FC<{ title: string; description: string; icon?: React.ReactNode }> = ({ title, description, icon }) => <div className="empty-state"><div className="empty-state-icon">{icon || <Sparkles size={20} />}</div><h3>{title}</h3><p>{description}</p></div>;
const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0);
const External: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => <a className="inline-link" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={13} /></a>;

export const DashboardView: React.FC<{ onNavTab: (tab: string) => void }> = ({ onNavTab }) => {
  const { competitors, buyingSignals, intelligenceLogs, researching, runAiResearch, latestResearch, status, errorMessage } = useSignal();
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [researchError, setResearchError] = useState('');
  const avgUrgency = buyingSignals.length ? Math.round(buyingSignals.reduce((sum, item) => sum + item.urgencyScore, 0) / buyingSignals.length) : 0;
  const pipeline = buyingSignals.reduce((sum, item) => sum + item.opportunityValue, 0);
  const signalChart = buyingSignals.slice(0, 6).map(item => ({ company: item.companyName.length > 11 ? item.companyName.slice(0, 11) + '…' : item.companyName, urgency: item.urgencyScore, confidence: item.confidenceScore }));
  const sentimentChart = competitors.map(item => ({ company: item.name.replace(' AI', ''), sentiment: item.sentimentScore }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setResearchError('');
    const result = await runAiResearch(company, website);
    if (result.success) { setCompany(''); setWebsite(''); } else setResearchError(result.warning || errorMessage || 'Research failed.');
  };
  return <Frame>
    <Header eyebrow="COMMAND CENTER / 01" title="Market overview" description="Review the intelligence currently available, then launch a source-backed research run on a public company page." action={<Badge tone="amber">Preview dataset</Badge>} />
    <SourceNote />
    <div className="metric-grid">
      <Metric label="Tracked competitors" value={competitors.length} detail="Seeded portfolio records" icon={<Building2 size={17} />} tone="blue" />
      <Metric label="Buying signals" value={buyingSignals.length} detail="Illustrative intent records" icon={<Zap size={17} />} tone="violet" />
      <Metric label="Average urgency" value={avgUrgency + '%'} detail="Calculated from sample signals" icon={<Target size={17} />} tone="amber" />
      <Metric label="Sample pipeline" value={money(pipeline)} detail="Illustrative opportunity value" icon={<Activity size={17} />} tone="green" />
    </div>
    <div className="dashboard-grid dashboard-grid-main">
      <Panel title="Run public-page research" description="Analyze a public company page with Gemini. When Neon Postgres is connected, successful reports are saved to your workspace automatically.">
        <form onSubmit={submit} className="research-form">
          <label className="field-label" htmlFor="dash-company">Company or brand</label><input id="dash-company" className="workspace-input" value={company} onChange={event => setCompany(event.target.value)} placeholder="e.g. Linear" required />
          <label className="field-label mt-3" htmlFor="dash-website">Public website URL</label><input id="dash-website" className="workspace-input" value={website} onChange={event => setWebsite(event.target.value)} placeholder="https://linear.app" required />
          <div className="flex flex-wrap items-center justify-between gap-3 mt-4"><span className="muted-copy"><ShieldCheck size={13} /> Public URL · Evidence-led analysis</span><button className="primary-button" type="submit" disabled={researching || !status?.ai?.configured}>{researching ? <><RefreshCw size={14} className="spin" /> Analyzing</> : <><Radar size={15} /> Run research <ArrowUpRight size={14} /></>}</button></div>
          {!status?.ai?.configured ? <div className="inline-warning mt-4">Add GEMINI_API_KEY to the Vercel project environment to enable AI synthesis.</div> : null}
          {researchError ? <div className="inline-error mt-4" role="alert">{researchError}</div> : null}{!status?.database?.configured ? <div className="inline-warning mt-4">Connect Neon Postgres in Vercel to save reports and competitor records across sessions.</div> : null}
        </form>
        {latestResearch ? <div className="research-result"><div className="result-topline"><Badge tone="green">Retrieved + analyzed</Badge><Badge tone={latestResearch.persisted ? "green" : "amber"}>{latestResearch.persisted ? "Saved to workspace" : "Session only"}</Badge><span>{new Date(latestResearch.analyzedAt).toLocaleString()}</span></div><h3>{latestResearch.company}</h3><p>{latestResearch.summary}</p><div className="result-evidence"><strong>Evidence extracted</strong>{latestResearch.evidence.slice(0, 3).map((item, index) => <div key={index}>“{item}”</div>)}</div><External href={latestResearch.url}>Open source page</External></div> : null}
      </Panel>
      <Panel title="Signal strength" description="Urgency versus confidence across the sample signal records.">
        {signalChart.length ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={signalChart} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}><CartesianGrid stroke="#233044" vertical={false} /><XAxis dataKey="company" tick={{ fill: '#8290a5', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fill: '#69788e', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: '#101b2a', border: '1px solid #26364c', borderRadius: 10, color: '#eef4ff' }} /><Bar dataKey="urgency" fill="#5b9dff" radius={[5, 5, 0, 0]} isAnimationActive={false} /><Bar dataKey="confidence" fill="#8b7dff" radius={[5, 5, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div> : <Empty title="No signal data" description="No sample signals are available yet." />}
        <div className="chart-legend"><span><i className="legend-blue" /> Urgency</span><span><i className="legend-violet" /> Confidence</span></div>
      </Panel>
    </div>
    <div className="dashboard-grid">
      <Panel title="Competitor sentiment snapshot" description="Scores supplied by seeded sample profiles, not a verified sentiment model.">
        {sentimentChart.length ? <div className="chart-wrap chart-wrap-short"><ResponsiveContainer width="100%" height="100%"><AreaChart data={sentimentChart} margin={{ top: 14, right: 10, left: -20, bottom: 0 }}><defs><linearGradient id="sentimentArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5b9dff" stopOpacity={0.28} /><stop offset="100%" stopColor="#5b9dff" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#233044" vertical={false} /><XAxis dataKey="company" tick={{ fill: '#8290a5', fontSize: 10 }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fill: '#69788e', fontSize: 10 }} axisLine={false} tickLine={false} /><Tooltip contentStyle={{ background: '#101b2a', border: '1px solid #26364c', borderRadius: 10, color: '#eef4ff' }} /><Area dataKey="sentiment" type="monotone" stroke="#6ea9ff" strokeWidth={2.5} fill="url(#sentimentArea)" isAnimationActive={false} /></AreaChart></ResponsiveContainer></div> : <Empty title="No competitors" description="The portfolio is empty." />}
      </Panel>
      <Panel title="Recent activity" description="Seeded examples. Live research is triggered manually." action={<button className="text-action" onClick={() => onNavTab('livefeed')}>View activity <ArrowRight size={13} /></button>}>
        <div className="activity-list">{intelligenceLogs.slice(0, 4).map(log => <div className="activity-row" key={log.id}><span className={'activity-marker ' + (log.severity === 'high' ? 'marker-blue' : 'marker-muted')} /><div className="min-w-0 flex-1"><strong>{log.title}</strong><p>{log.text}</p><small>{log.competitorName} · {log.timestamp}</small></div><Badge>{log.severity}</Badge></div>)}</div>
      </Panel>
    </div>
    <div className="quick-actions"><button onClick={() => onNavTab('competitors')}><Users size={16} /><span>Explore competitor records</span><ArrowRight size={14} /></button><button onClick={() => onNavTab('signals')}><Zap size={16} /><span>Review buying signals</span><ArrowRight size={14} /></button><button onClick={() => onNavTab('battlecards')}><BrainCircuit size={16} /><span>Open sales playbooks</span><ArrowRight size={14} /></button></div>
  </Frame>;
};


const SavedCompetitorsPanel: React.FC = () => {
  const { savedCompetitors, status, saveCompetitor, updateSavedCompetitor, deleteSavedCompetitor } = useSignal();
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [notes, setNotes] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      if (editing) await updateSavedCompetitor(editing, { name, website, industry, notes });
      else await saveCompetitor({ name, website, industry, notes });
      setName(''); setWebsite(''); setIndustry(''); setNotes(''); setEditing(null);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save competitor.'); }
    finally { setBusy(false); }
  };
  const edit = (item: any) => { setEditing(item.id); setName(item.name); setWebsite(item.website); setIndustry(item.industry || ''); setNotes(item.notes || ''); setError(''); };
  const remove = async (id: string) => {
    setBusy(true); setError('');
    try { await deleteSavedCompetitor(id); if (editing === id) { setEditing(null); setName(''); setWebsite(''); setIndustry(''); setNotes(''); } }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to delete competitor.'); }
    finally { setBusy(false); }
  };
  return <Panel title="Saved competitors" description={status?.database?.configured ? savedCompetitors.length + " persistent workspace records" : "Connect Neon Postgres to enable saved records across sessions."}>
    {status?.database?.configured ? <>
      <form onSubmit={submit} className="space-y-3 mb-4 rounded-xl border border-slate-800 p-3">
        <strong className="text-sm text-white">{editing ? "Edit saved competitor" : "Add to your workspace"}</strong>
        <input className="workspace-input" value={name} onChange={e => setName(e.target.value)} placeholder="Company name" required />
        <input className="workspace-input" value={website} onChange={e => setWebsite(e.target.value)} placeholder="https://company.com" required />
        <input className="workspace-input" value={industry} onChange={e => setIndustry(e.target.value)} placeholder="Industry (optional)" />
        <textarea className="workspace-input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)" />
        {error ? <p className="inline-error" role="alert">{error}</p> : null}
        <div className="flex gap-2"><button className="primary-button flex-1" type="submit" disabled={busy}>{busy ? "Saving…" : <><Save size={14} /> {editing ? "Save changes" : "Add competitor"}</>}</button>{editing ? <button type="button" className="secondary-button" onClick={() => { setEditing(null); setName(''); setWebsite(''); setIndustry(''); setNotes(''); }}>Cancel</button> : null}</div>
      </form>
      {savedCompetitors.length ? <div className="space-y-2">{savedCompetitors.map(item => <div key={item.id} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/35 p-3">
        <span className="competitor-monogram">{item.name.slice(0,1)}</span>
        <div className="min-w-0 flex-1"><strong className="block truncate text-sm text-white">{item.name}</strong><small className="block truncate text-slate-400">{item.website} · {item.reportCount} reports</small></div>
        <button type="button" className="secondary-button" onClick={() => edit(item)} aria-label={"Edit " + item.name}><Pencil size={13} /></button>
        <button type="button" className="secondary-button" onClick={() => remove(item.id)} disabled={busy} aria-label={"Delete " + item.name}><Trash2 size={13} /></button>
      </div>)}</div> : <Empty title="No saved competitors yet" description="Add a company above or run research to save it automatically." icon={<Bookmark size={20} />} />}
    </> : <div className="inline-warning">Install Neon Postgres from Vercel Marketplace and connect it to the Preview environment. Sample companies are not saved workspace records.</div>}
  </Panel>;
};

const SavedResearchPanel: React.FC = () => {
  const { researchHistory, status, deleteResearchReport } = useSignal();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const remove = async (id: string) => {
    setBusy(id); setError('');
    try { await deleteResearchReport(id); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to delete report.'); }
    finally { setBusy(null); }
  };
  return <Panel title="Saved research history" description={status?.database?.configured ? researchHistory.length + " saved reports · latest 100 shown" : "Reports become persistent after Neon Postgres is connected."}>
    {error ? <div className="inline-error mb-3" role="alert">{error}</div> : null}
    {status?.database?.configured ? researchHistory.length ? <div className="space-y-3">{researchHistory.map(report => <article key={report.id} className="rounded-xl border border-slate-800 bg-slate-950/35 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><Badge tone="green">Saved</Badge><span className="small-muted">{new Date(report.analyzedAt).toLocaleString()}</span></div><button type="button" className="secondary-button" onClick={() => report.id && remove(report.id)} disabled={!report.id || busy === report.id}><Trash2 size={13} /> {busy === report.id ? "Deleting" : "Delete"}</button></div>
      <h3 className="mt-3 text-base font-semibold text-white">{report.company}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{report.summary}</p>
      {report.evidence?.length ? <div className="result-evidence mt-3"><strong>Evidence extracted</strong>{report.evidence.slice(0,3).map((item,index)=><div key={index}>“{item}”</div>)}</div> : null}
      <div className="mt-3 flex flex-wrap gap-3"><External href={report.url}>Open source page</External><span className="small-muted">Model: {report.model || "Gemini"}</span></div>
    </article>)}</div> : <Empty title="No saved research yet" description="Successful research runs will appear here." icon={<FileSearch size={20} />} /> : <div className="inline-warning">Research is currently session-only. Connect Neon Postgres to retain reports after you close the browser.</div>}
  </Panel>;
};


const CompetitorIntelligencePanel: React.FC = () => {
  const { status, savedCompetitors, competitorScans, latestCompetitorScan, scanning, runCompetitorScan } = useSignal();
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [error, setError] = useState('');
  const configured = Boolean(status?.integrations?.brightData?.connected) && Boolean(status?.ai?.configured);
  const report = latestCompetitorScan || competitorScans[0] || null;

  useEffect(() => {
    if (!company && savedCompetitors.length) {
      setCompany(savedCompetitors[0].name);
      setWebsite(savedCompetitors[0].website);
    }
  }, [savedCompetitors, company]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const result = await runCompetitorScan({ company, url: website });
    if (!result.success) setError(result.warning || 'Competitor intelligence scan failed.');
  };

  return <>
    <Panel title="Multi-page competitor intelligence" description="Validate Bright Data Fetch API on one public company homepage, then expand to pricing, features and about pages." action={<Badge tone={configured ? "green" : "amber"}>{configured ? "Connected" : "Setup required"}</Badge>}>
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-2">
        <div><label className="field-label" htmlFor="deep-scan-company">Company</label><input id="deep-scan-company" className="workspace-input" value={company} onChange={event => setCompany(event.target.value)} placeholder="e.g. Linear" required /></div>
        <div><label className="field-label" htmlFor="deep-scan-url">Company website</label><input id="deep-scan-url" className="workspace-input" value={website} onChange={event => setWebsite(event.target.value)} placeholder="https://linear.app" required /></div>
        <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
          <p className="small-warning">This connection test fetches only the company homepage (1 record). Once verified, we’ll enable pricing, features and about-page scans. Provider usage is subject to your Bright Data plan.</p>
          <button className="primary-button" type="submit" disabled={!configured || scanning || !company.trim() || !website.trim()}>{scanning ? <><RefreshCw size={14} className="spin" /> Scanning pages</> : <><ScanSearch size={15} /> Run intelligence scan</>}</button>
        </div>
      </form>
      {!configured ? <div className="inline-warning mt-3">Add BRIGHT_DATA_API_KEY and BRIGHT_DATA_FETCH_DATASET_ID to the Vercel Preview environment, and keep GEMINI_API_KEY configured for analysis.</div> : null}
      {error ? <div className="inline-error mt-3" role="alert">{error}</div> : null}
    </Panel>

    {report ? <Panel title="Latest competitor intelligence" description={report.company + " · " + report.pagesScanned + " source pages · " + new Date(report.analyzedAt).toLocaleString()}>
      <div className="flex flex-wrap items-center gap-2"><Badge tone="green">Saved snapshot</Badge><Badge tone="blue">{report.model || "Gemini"}</Badge><span className="small-muted">{report.provider || "Bright Data + Gemini"}</span></div>
      <p className="mt-3 text-sm leading-6 text-slate-200">{report.summary}</p>
      {report.positioning ? <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/35 p-3"><div className="field-label">POSITIONING</div><p className="mt-1 text-sm leading-6 text-slate-300">{report.positioning}</p></div> : null}
      <div className="dashboard-grid mt-4">
        <div className="rounded-xl border border-slate-800 p-3"><div className="field-label">PRICING OBSERVED</div>{report.pricing.length ? <ul className="mt-2 space-y-2">{report.pricing.map((item,index)=><li key={index} className="text-sm text-slate-300">{item}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No pricing statements found on the retrieved pages.</p>}</div>
        <div className="rounded-xl border border-slate-800 p-3"><div className="field-label">FEATURES OBSERVED</div>{report.features.length ? <ul className="mt-2 space-y-2">{report.features.map((item,index)=><li key={index} className="text-sm text-slate-300">{item}</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No named capabilities were extracted.</p>}</div>
      </div>
      <div className="mt-4 rounded-xl border border-slate-800 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-white">Observed changes vs previous scan</strong><Badge tone={report.changes.hasBaseline ? "blue" : "amber"}>{report.changes.hasBaseline ? "Comparison available" : "Baseline created"}</Badge></div>
        <p className="mt-2 text-xs leading-5 text-slate-400">{report.changes.message}</p>
        {report.changes.hasBaseline ? <div className="mt-3 grid gap-3 md:grid-cols-2">
          <div><div className="field-label">PRICING ADDED / REMOVED</div>{[...report.changes.pricingAdded.map(item=>"Added: "+item),...report.changes.pricingRemoved.map(item=>"No longer observed: "+item)].length ? [...report.changes.pricingAdded.map(item=>"Added: "+item),...report.changes.pricingRemoved.map(item=>"No longer observed: "+item)].map((item,index)=><p className="mt-1 text-xs text-slate-300" key={index}>{item}</p>) : <p className="mt-1 text-xs text-slate-500">No text-level differences observed.</p>}</div>
          <div><div className="field-label">FEATURES ADDED / REMOVED</div>{[...report.changes.featuresAdded.map(item=>"Added: "+item),...report.changes.featuresRemoved.map(item=>"No longer observed: "+item)].length ? [...report.changes.featuresAdded.map(item=>"Added: "+item),...report.changes.featuresRemoved.map(item=>"No longer observed: "+item)].map((item,index)=><p className="mt-1 text-xs text-slate-300" key={index}>{item}</p>) : <p className="mt-1 text-xs text-slate-500">No text-level differences observed.</p>}</div>
        </div> : null}
      </div>
      <div className="result-evidence mt-4"><strong>Evidence</strong>{report.evidence.map((item,index)=><div key={index}>“{item}”</div>)}</div>
      <div className="mt-4"><div className="field-label mb-2">SOURCE PAGES</div><div className="flex flex-wrap gap-2">{report.sources.map((source,index)=><External key={index} href={source.url}>{source.kind}: {source.title || new URL(source.url).hostname}</External>)}</div></div>
      <p className="small-muted mt-3">Changes are exact-text comparisons between saved scans, not proof of a business change. Verify linked source pages before acting.</p>
    </Panel> : null}

    {competitorScans.length > 1 ? <Panel title="Previous competitor scans" description="Historical scans stored in Neon Postgres.">
      <div className="space-y-2">{competitorScans.slice(0,6).map(scan=><div key={scan.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 p-3"><div><strong className="text-sm text-white">{scan.company}</strong><p className="text-xs text-slate-500">{new Date(scan.analyzedAt).toLocaleString()} · {scan.pagesScanned} pages</p></div><Badge tone={scan.changes?.hasBaseline ? "blue" : "amber"}>{scan.changes?.hasBaseline ? "Compared" : "Baseline"}</Badge></div>)}</div>
    </Panel> : null}
  </>;
};

export const CompetitorsView: React.FC = () => {
  const { competitors, researching, runAiResearch, latestResearch, status, errorMessage } = useSignal();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [formError, setFormError] = useState('');
  const selected = competitors.find(item => item.id === selectedId) || competitors[0] || null;
  useEffect(() => { if (!selectedId && competitors.length) setSelectedId(competitors[0].id); }, [competitors, selectedId]);
  const filtered = useMemo(() => competitors.filter(item => (item.name + ' ' + item.industry + ' ' + item.website).toLowerCase().includes(query.toLowerCase())), [competitors, query]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setFormError('');
    const result = await runAiResearch(company, website);
    if (!result.success) setFormError(result.warning || errorMessage || 'Research failed.');
    else { setCompany(''); setWebsite(''); }
  };
  const analyzeSelected = async () => { if (!selected) return; const result = await runAiResearch(selected.name, selected.website); if (!result.success) setFormError(result.warning || 'Research failed.'); };
  return <Frame>
    <Header eyebrow="INTELLIGENCE HUB / 02" title="Competitor portfolio" description="Search the seeded competitor landscape and run source-backed analysis on public company pages." action={<Badge tone="amber">Sample portfolio</Badge>} />
    <SourceNote />
    <SavedCompetitorsPanel />
    <CompetitorIntelligencePanel />
    <div className="competitor-layout">
      <div className="space-y-4">
        <Panel title="Portfolio" description={competitors.length + ' example company records'}>
          <div className="search-field"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search companies, sectors or domains" aria-label="Search competitor portfolio" /></div>
          <div className="competitor-list">{filtered.map(item => <button key={item.id} className={'competitor-list-item ' + (selected?.id === item.id ? 'competitor-selected' : '')} onClick={() => setSelectedId(item.id)}><span className="competitor-monogram">{item.name.slice(0, 1)}</span><span className="min-w-0 flex-1"><strong>{item.name}</strong><small>{item.industry}</small></span><span className="competitor-score">{item.sentimentScore}<small>sample</small></span></button>)}{!filtered.length ? <Empty title="No matching companies" description="Try another company name, sector or domain." /> : null}</div>
        </Panel>
        <Panel title="Analyze a public page" description="A one-off source-backed research run. It does not create a permanent portfolio record.">
          <form onSubmit={submit} className="space-y-3"><label className="field-label" htmlFor="competitor-company">Company name</label><input id="competitor-company" className="workspace-input" value={company} onChange={event => setCompany(event.target.value)} placeholder="e.g. Figma" required /><label className="field-label" htmlFor="competitor-site">Public website</label><input id="competitor-site" className="workspace-input" value={website} onChange={event => setWebsite(event.target.value)} placeholder="https://figma.com" required /><button className="primary-button w-full" type="submit" disabled={researching || !status?.ai?.configured}>{researching ? <><RefreshCw size={14} className="spin" /> Researching</> : <><Radar size={15} /> Run page analysis</>}</button>{!status?.ai?.configured ? <p className="small-warning">Add GEMINI_API_KEY in Vercel to enable AI analysis.</p> : null}{formError ? <p className="inline-error" role="alert">{formError}</p> : null}</form>
        </Panel>
      </div>
      <div className="space-y-4">
        {selected ? <>
          <Panel className="competitor-profile"><div className="profile-topline"><Badge tone="amber">Seeded profile</Badge><button className="secondary-button" onClick={analyzeSelected} disabled={researching || !status?.ai?.configured}><Radar size={14} /> Analyze public site</button></div><div className="profile-identity"><div className="profile-big-monogram">{selected.name.slice(0, 1)}</div><div className="min-w-0"><h2>{selected.name}</h2><p>{selected.industry}</p><External href={'https://' + selected.website.replace(/^https?:\/\//, '')}>{selected.website}</External></div></div><div className="profile-metrics"><div><strong>{selected.employeesCount.toLocaleString()}</strong><span>Employee estimate*</span></div><div><strong>{selected.sentimentScore}/100</strong><span>Sample score</span></div><div><strong>{selected.pricingPlans.length}</strong><span>Plan examples</span></div></div><p className="profile-footnote">* Values are seed content and are not validated current company facts.</p></Panel>
          <div className="dashboard-grid">
            <Panel title="Pricing examples" description="Seed content — verify against current public pricing."><div className="detail-list">{selected.pricingPlans.map((plan, index) => <div className="detail-list-row" key={index}><div><strong>{plan.name}</strong><small>{plan.period} plan</small></div><span>{plan.price}</span></div>)}</div></Panel>
            <Panel title="Company signals" description="Illustrative profile attributes."><div className="detail-list">{[['Hiring status', selected.hiringStatus], ['Funding / valuation', selected.marketCapOrFunding], ['Tech stack', selected.techStack.join(', ')]].map(([label, value]) => <div className="detail-list-row" key={label}><div><strong>{label}</strong></div><span className="detail-muted">{value}</span></div>)}</div></Panel>
          </div>
          <Panel title="Capabilities and product launches" description="Illustrative profile details."><div className="tag-list">{selected.features.map((feature, index) => <span className="tag-pill" key={index}><Cpu size={12} />{feature}</span>)}</div><div className="timeline-list mt-5">{selected.launches.map((launch, index) => <div key={index} className="timeline-item"><span className="timeline-dot" /><div><strong>{launch.title}</strong><small>{launch.date} · {launch.impact} impact (sample)</small></div></div>)}</div></Panel>
        </> : <Empty title="No competitor selected" description="The portfolio is empty or no results match the search." icon={<Building2 size={20} />} />}
        {latestResearch ? <Panel title="Latest live research" description="Real retrieval from the public URL shown below. Kept in this browser session only."><Badge tone="green">Source retrieved</Badge><h3 className="mt-3 text-lg font-semibold text-white">{latestResearch.company}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{latestResearch.summary}</p><div className="result-evidence mt-4"><strong>Evidence</strong>{latestResearch.evidence.map((line, index) => <div key={index}>{line}</div>)}</div><External href={latestResearch.url}>Open researched source</External></Panel> : null}
      </div>
    </div>
  </Frame>;
};

const signalFilters = [{ value: 'all', label: 'All signal types' }, { value: 'funding_round', label: 'Funding' }, { value: 'hiring_surge', label: 'Hiring' }, { value: 'exec_hire', label: 'Executive hires' }, { value: 'tech_stack_migration', label: 'Tech migration' }, { value: 'social_intent', label: 'Social intent' }];
export const SignalsView: React.FC = () => {
  const { buyingSignals } = useSignal();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');
  const [sortBy, setSortBy] = useState('urgency');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filtered = useMemo(() => buyingSignals.filter(signal => {
    const matchType = type === 'all' || signal.flag === type;
    const matchQuery = (signal.companyName + ' ' + signal.domain + ' ' + signal.industry + ' ' + signal.signals.join(' ')).toLowerCase().includes(query.toLowerCase());
    return matchType && matchQuery;
  }).sort((a, b) => sortBy === 'confidence' ? b.confidenceScore - a.confidenceScore : sortBy === 'value' ? b.opportunityValue - a.opportunityValue : b.urgencyScore - a.urgencyScore), [buyingSignals, query, type, sortBy]);
  const average = filtered.length ? Math.round(filtered.reduce((sum, signal) => sum + signal.urgencyScore, 0) / filtered.length) : 0;
  return <Frame>
    <Header eyebrow="INTELLIGENCE HUB / 03" title="Buying signals" description="Inspect example intent events, rank by urgency or confidence and review the rationale behind each record." action={<Badge tone="amber">Seeded examples</Badge>} />
    <SourceNote />
    <div className="metric-grid metric-grid-three"><div className="mini-stat"><span>Records in view</span><strong>{filtered.length}</strong></div><div className="mini-stat"><span>Average urgency</span><strong>{average}%</strong></div><div className="mini-stat"><span>Sample value</span><strong>{money(filtered.reduce((sum, signal) => sum + signal.opportunityValue, 0))}</strong></div></div>
    <Panel className="signals-panel" title="Signal explorer" description="Search, filter and sort the seeded buying-signal records.">
      <div className="signals-toolbar"><div className="search-field flex-1"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search signal, company or industry" aria-label="Search buying signals" /></div><div className="filter-field"><SlidersHorizontal size={14} /><select value={type} onChange={event => setType(event.target.value)} aria-label="Filter signal type">{signalFilters.map(filter => <option key={filter.value} value={filter.value}>{filter.label}</option>)}</select></div><select className="sort-select" value={sortBy} onChange={event => setSortBy(event.target.value)} aria-label="Sort buying signals"><option value="urgency">Sort: urgency</option><option value="confidence">Sort: confidence</option><option value="value">Sort: sample value</option></select></div>
      <div className="signals-list">{filtered.map(signal => {
        const expanded = expandedId === signal.id;
        return <article className={'signal-item ' + (expanded ? 'signal-item-expanded' : '')} key={signal.id}>
          <button className="signal-summary" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : signal.id)}><span className="signal-type-icon"><Zap size={17} /></span><span className="signal-main"><strong>{signal.companyName}</strong><small>{signal.domain} · {signal.industry}</small><span className="signal-preview">{signal.signals[0]}</span></span><span className="signal-kpi"><small>Urgency</small><strong>{signal.urgencyScore}%</strong></span><span className="signal-kpi"><small>Confidence</small><strong>{signal.confidenceScore}%</strong></span><span className="signal-value"><small>Sample value</small><strong>{money(signal.opportunityValue)}</strong></span><span className="signal-chevron">{expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</span></button>
          {expanded ? <div className="signal-expanded"><div className="signal-detail-grid"><div><div className="field-label">Signal category</div><Badge tone="blue">{signal.flag.replace(/_/g, ' ')}</Badge></div><div><div className="field-label">Recorded date</div><strong className="detail-strong">{signal.date}</strong></div><div><div className="field-label">Decision makers</div><strong className="detail-strong">{signal.keyDecisionMakers.length} example contacts</strong></div></div><div className="dashboard-grid"><div><div className="field-label mb-2">Signal evidence · sample text</div>{signal.signals.map((item, index) => <div className="evidence-row" key={index}><Zap size={13} />{item}</div>)}</div><div><div className="field-label mb-2">Intent reasoning</div><div className="reasoning-box"><BrainCircuit size={15} />{signal.reasoning}</div></div></div><div className="signal-detail-grid mt-4"><div><div className="field-label">Example stakeholders</div>{signal.keyDecisionMakers.map((person, index) => <div className="person-row" key={index}><span className="person-avatar">{person.name.slice(0, 1)}</span><span><strong>{person.name}</strong><small>{person.title}</small></span></div>)}</div><div><div className="field-label">Suggested playbook</div>{signal.recommendations.map((item, index) => <div className="recommendation-row" key={index}><span>{index + 1}</span>{item}</div>)}</div></div></div> : null}
        </article>;
      })}{!filtered.length ? <Empty title="No signals found" description="Change the search or filter to see other sample records." icon={<Target size={20} />} /> : null}</div>
    </Panel>
  </Frame>;
};

export const BattleCardsView: React.FC = () => {
  const { battleCards } = useSignal();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const filtered = useMemo(() => battleCards.filter(card => (card.competitorName + ' ' + card.positioningSummary).toLowerCase().includes(query.toLowerCase())), [battleCards, query]);
  const selected: BattleCard | null = filtered.find(card => card.id === selectedId) || filtered[0] || null;
  const copyPlaybook = async () => {
    if (!selected) return;
    const content = [selected.competitorName + ' — GTM battlecard', selected.positioningSummary, 'Strengths: ' + selected.strengths.join('; '), 'Risks: ' + selected.weaknesses.join('; '), 'Positioning: ' + selected.positioningStrategy, 'Objections: ' + selected.objectionHandling.map(item => item.objection + ' → ' + item.counterPitch).join(' | ')].join('\n\n');
    try { await navigator.clipboard.writeText(content); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };
  return <Frame>
    <Header eyebrow="ENABLEMENT / 04" title="Sales battlecards" description="Explore example positioning, strengths and objection responses. Verify every point before using it in customer conversations." action={<Badge tone="amber">Example playbooks</Badge>} />
    <SourceNote />
    <div className="battlecard-layout">
      <Panel title="Competitor library" description={battleCards.length + ' example playbooks'}>
        <div className="search-field"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search battlecards" aria-label="Search battlecards" /></div>
        <div className="battlecard-list">{filtered.map(card => <button key={card.id} className={'battlecard-list-item ' + (selected?.id === card.id ? 'battlecard-selected' : '')} onClick={() => setSelectedId(card.id)}><span className="battlecard-avatar">{card.competitorName.slice(0, 1)}</span><span className="min-w-0 flex-1"><strong>{card.competitorName}</strong><small>{card.positioningSummary}</small></span></button>)}</div>
      </Panel>
      {selected ? <div className="space-y-4">
        <Panel className="battlecard-hero"><div className="flex flex-wrap items-center justify-between gap-3"><Badge tone="violet">Positioning brief</Badge><button className="secondary-button" onClick={copyPlaybook}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy playbook'}</button></div><h2>{selected.competitorName}</h2><p>{selected.positioningSummary}</p><div className="tag-list mt-4">{selected.keyDifferentiators.map((item, index) => <span className="tag-pill" key={index}><Sparkles size={12} />{item}</span>)}</div></Panel>
        <div className="dashboard-grid"><Panel title="Competitive strengths" description="Seeded example notes."><div className="rich-list">{selected.strengths.map((item, index) => <div className="rich-list-row" key={index}><ShieldCheck size={15} className="tone-green" />{item}</div>)}</div></Panel><Panel title="Risks and weaknesses" description="Seeded example notes."><div className="rich-list">{selected.weaknesses.map((item, index) => <div className="rich-list-row" key={index}><ShieldAlert size={15} className="tone-amber" />{item}</div>)}</div></Panel></div>
        <Panel title="Objection handling" description="Example counter-positioning. Validate the facts and tailor responses to your product."><div className="objection-list">{selected.objectionHandling.map((item, index) => <div className="objection-card" key={index}><div><div className="field-label">Prospect objection</div><p>“{item.objection}”</p></div><div className="objection-answer"><div className="field-label"><MessageSquare size={12} /> Suggested response</div><p>“{item.counterPitch}”</p></div></div>)}</div></Panel>
        <div className="dashboard-grid"><Panel title="Positioning strategy"><div className="reasoning-box"><Compass size={16} />{selected.positioningStrategy}</div></Panel><Panel title="Sales actions"><div className="rich-list">{selected.aiRecommendations.map((item, index) => <div className="rich-list-row" key={index}><Lightbulb size={15} className="tone-blue" />{item}</div>)}</div></Panel></div>
      </div> : <Empty title="No playbooks found" description="Try a different competitor name or clear your search." icon={<Target size={20} />} />}
    </div>
  </Frame>;
};

export const LiveFeedView: React.FC = () => {
  const { intelligenceLogs, alerts, latestResearch } = useSignal();
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('all');
  const filtered = useMemo(() => intelligenceLogs.filter(log => {
    const match = (log.title + ' ' + log.text + ' ' + log.competitorName).toLowerCase().includes(query.toLowerCase());
    return match && (severity === 'all' || log.severity === severity);
  }), [intelligenceLogs, query, severity]);
  return <Frame>
    <Header eyebrow="ENABLEMENT / 05" title="Research activity" description="A transparent timeline of available records. This preview does not run scheduled crawlers or synthetic live telemetry." action={<Badge tone="amber">No live stream</Badge>} />
    <SourceNote>Seeded activity items remain illustrative. Saved research history below is retrieved from your persistent workspace.</SourceNote>
    <SavedResearchPanel />
    {latestResearch ? <Panel title="Latest on-demand research" description="Retrieved from a public URL and analyzed by Gemini. This report lives in the current browser session only."><div className="flex items-center justify-between flex-wrap gap-2"><Badge tone="green">Real retrieval</Badge><span className="small-muted">{new Date(latestResearch.analyzedAt).toLocaleString()}</span></div><h3 className="mt-3 text-lg font-semibold">{latestResearch.company}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{latestResearch.summary}</p><External href={latestResearch.url}>Open source page</External></Panel> : null}
    <div className="metric-grid metric-grid-three"><div className="mini-stat"><span>Preview activity records</span><strong>{intelligenceLogs.length}</strong></div><div className="mini-stat"><span>Sample alerts</span><strong>{alerts.length}</strong></div><div className="mini-stat"><span>Scheduled crawls</span><strong>Not configured</strong></div></div>
    <Panel title="Activity archive" description="Search and filter the available preview activity records.">
      <div className="signals-toolbar"><div className="search-field flex-1"><Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search activity" aria-label="Search activity records" /></div><select className="sort-select" value={severity} onChange={event => setSeverity(event.target.value)} aria-label="Filter activity by severity"><option value="all">All priorities</option><option value="high">High</option><option value="medium">Medium</option><option value="info">Info</option></select></div>
      {filtered.length ? <div className="activity-list activity-list-large">{filtered.map(log => <article className="activity-row" key={log.id}><span className={'activity-marker ' + (log.severity === 'high' ? 'marker-blue' : log.severity === 'medium' ? 'marker-amber' : 'marker-muted')} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><strong>{log.title}</strong><Badge>{log.severity}</Badge></div><p>{log.text}</p><small>{log.competitorName} · {log.timestamp} · {log.source}</small></div><Clock3 size={15} className="text-slate-600" /></article>)}</div> : <Empty title="No activity matches" description="Try a different search or priority filter." icon={<FileSearch size={20} />} />}
    </Panel>
    <div className="inline-warning"><AlertCircle size={14} /> Bright Data, continuous crawling and real-time event delivery are not connected in this deployment.</div>
  </Frame>;
};

const IntegrationRow: React.FC<{ title: string; description: string; ready: boolean; value: string }> = ({ title, description, ready, value }) => <div className="integration-row"><div className="integration-icon">{ready ? <Check size={17} /> : <AlertCircle size={17} />}</div><div className="min-w-0 flex-1"><strong>{title}</strong><p>{description}</p></div><div className="integration-status"><Badge tone={ready ? 'green' : 'amber'}>{value}</Badge></div></div>;

export const SettingsView: React.FC = () => {
  const { status } = useSignal();
  const aiReady = Boolean(status?.ai?.configured);
  const dbReady = Boolean(status?.database?.configured);
  const brightDataReady = Boolean(status?.integrations?.brightData?.connected);
  const copyEnvName = async () => { try { await navigator.clipboard.writeText('GEMINI_API_KEY'); } catch { /* Clipboard can be unavailable in restricted contexts. */ } };
  return <Frame>
    <Header eyebrow="SYSTEM / 06" title="Workspace configuration" description="Provider status and deployment requirements. Controls remain read-only until integrations are connected." action={<Badge tone="blue">Read-only preview</Badge>} />
    <SourceNote />
    <div className="settings-grid">
      <div className="space-y-4">
        <Panel title="Integration health" description="Reported by the server — no placeholder connection toggles or fabricated usage counters.">
          <div className="integration-list">
            <IntegrationRow title="Google Gemini" description="Used for structured analysis of retrieved public-page content." ready={aiReady} value={aiReady ? 'Configured' : 'API key required'} />
            <IntegrationRow title="Persistent database" description="Research reports and competitor records are stored in Neon Postgres when the project database is connected." ready={dbReady} value={dbReady ? 'Connected' : 'Not configured'} />
            <IntegrationRow title="Authentication, roles & workspace isolation" description="Email/password sessions, server-side role checks, and organization-scoped client data." ready={Boolean(status?.authentication?.enabled)} value={status?.authentication?.enabled ? 'Enabled' : 'Not configured'} />
            <IntegrationRow title="Bright Data" description="Multi-page public competitor retrieval with Bright Data Fetch API. Requires a server-side API key and dataset." ready={brightDataReady} value={brightDataReady ? 'Configured' : 'Credentials required'} />
            <IntegrationRow title="Public-page research" description="On-demand public page retrieval with URL validation and AI synthesis." ready={Boolean(status?.integrations?.livePageResearch?.available)} value={status?.integrations?.livePageResearch?.available ? 'Available' : 'Needs Gemini key'} />
          </div>
        </Panel>
        <Panel title="AI research runtime" description="The active model is configured on the server. Model preferences are not yet stored per user.">
          <div className="runtime-card"><div className="runtime-model-icon"><Activity size={20} /></div><div><div className="field-label">ACTIVE MODEL</div><strong>{status?.ai?.model || 'gemini-3.8-flash'}</strong><small>{status?.ai?.provider || 'Google Gemini'} · server-side key only</small></div><Badge tone={aiReady ? 'green' : 'amber'}>{aiReady ? 'Ready' : 'Awaiting key'}</Badge></div>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel title="Persistent storage" description="Provision Neon Postgres through the Vercel Marketplace and connect it to this project for Preview.">
          <div className="integration-row"><div className="integration-icon"><Database size={17} /></div><div className="min-w-0 flex-1"><strong>Neon Postgres</strong><p>Stores competitor profiles, notes and research history. Tables are initialized automatically on first database use.</p></div><Badge tone={dbReady ? "green" : "amber"}>{dbReady ? "Configured" : "Setup needed"}</Badge></div>
          <a className="inline-link mt-4" href="https://vercel.com/marketplace/neon" target="_blank" rel="noreferrer">Install Neon Postgres <ArrowUpRight size={13} /></a>
          <ol className="setup-steps"><li><span>1</span>Install Neon from the Vercel Marketplace.</li><li><span>2</span>Connect signalforge-ai to the Preview environment only.</li><li><span>3</span>Confirm DATABASE_URL is available, then redeploy Preview.</li></ol>
        </Panel>

        <Panel title="Bright Data Fetch API" description="Connect Bright Data Fetch API to activate multi-page competitor scans in Preview.">
          <div className="space-y-3">
            <div className="secret-row"><div><KeyRound size={15} /><code>BRIGHT_DATA_API_KEY</code></div><button className="secondary-button" onClick={() => navigator.clipboard.writeText('BRIGHT_DATA_API_KEY').catch(() => {})}>Copy name</button></div>
            <div className="secret-row"><div><Globe2 size={15} /><code>BRIGHT_DATA_FETCH_DATASET_ID</code></div><button className="secondary-button" onClick={() => navigator.clipboard.writeText('BRIGHT_DATA_FETCH_DATASET_ID').catch(() => {})}>Copy name</button></div>
            <p className="text-xs leading-5 text-slate-400">Create or select a Fetch API dataset in your Bright Data account. Add BRIGHT_DATA_API_KEY as a Secret and BRIGHT_DATA_FETCH_DATASET_ID as a Config variable for the Vercel Preview environment only. Keep the API key server-side; never use a VITE_ prefix.</p>
            <a className="inline-link" href="https://brightdata.com/products/fetch-api" target="_blank" rel="noreferrer">Bright Data Fetch API setup guide <ArrowUpRight size={13} /></a>
          </div>
        </Panel>
        <Panel title="Environment variables" description="Add secrets in Vercel. Never expose provider keys in VITE_* variables or commit them to Git.">
          <div className="secret-row"><div><KeyRound size={15} /><code>GEMINI_API_KEY</code></div><button className="secondary-button" onClick={copyEnvName}>Copy name</button></div>
          <ol className="setup-steps"><li><span>1</span>Open the Vercel project settings.</li><li><span>2</span>Go to Environment Variables.</li><li><span>3</span>Add GEMINI_API_KEY for Preview, then redeploy.</li></ol>
          <a className="inline-link mt-4" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Open Vercel dashboard <ArrowUpRight size={13} /></a>
        </Panel>
        <Panel title="Production readiness" description="Remaining platform work before onboarding paying customers.">
          <div className="readiness-list"><div><Database size={15} /><span>PostgreSQL database + migrations</span><Badge tone={dbReady ? "green" : "amber"}>{dbReady ? "Connected" : "Pending"}</Badge></div><div><Globe2 size={15} /><span>Bright Data Fetch API</span><Badge tone={brightDataReady ? "green" : "amber"}>{brightDataReady ? "Connected" : "Pending"}</Badge></div><div><LockKeyhole size={15} /><span>Authentication, roles + workspace isolation</span><Badge tone={status?.authentication?.enabled ? "green" : "amber"}>{status?.authentication?.enabled ? "Enabled" : "Pending"}</Badge></div><div><Radio size={15} /><span>Durable jobs + event delivery</span><Badge tone="amber">Pending</Badge></div><div><ShieldCheck size={15} /><span>Rate limits, audit logs + monitoring</span><Badge tone="amber">Pending</Badge></div><div><Code2 size={15} /><span>Automated integration and browser tests</span><Badge tone="amber">Pending</Badge></div></div>
        </Panel>
      </div>
    </div>
    <div className="inline-warning"><Terminal size={14} /> Workspace mode: {status?.environment || 'preview'} · Data source: {status?.dataSource || 'sample'} · Storage: {status?.database?.mode || 'unknown'}.</div>
  </Frame>;
};
