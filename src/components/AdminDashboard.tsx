import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowUpRight, Building2, Check, Code2, Copy, Cpu, Crown, Database, Globe2, KeyRound, LockKeyhole, Mail, Pencil, Radio, RefreshCw, Search, Settings, Shield, ShieldCheck, Trash2, UserCheck, UserMinus, Users, X } from 'lucide-react';

type PlatformUser = {
  id: string;
  email: string;
  fullName: string;
  systemRole: string;
  status: string;
  organizationId: string | null;
  organizationName: string;
  organizationRole: string;
  createdAt: string;
  activeSessions: number;
};
type Organization = { id: string; name: string; slug: string; createdAt: string; memberCount: number };
type TeamMember = { id: string; fullName: string; email: string; status: string; role: string; createdAt: string };
type TeamInvitation = { id: string; email: string; role: string; expiresAt: string; createdAt: string };
type AuditLog = {
  id: string; actorUserId: string; actorName: string; actorEmail: string; action: string;
  targetType: string; targetId: string; organizationId: string | null;
  details: Record<string, unknown>; createdAt: string;
};

function getApiErrorMessage(value: unknown): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const message = getApiErrorMessage(item);
      if (message) return message;
    }
    return undefined;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['message', 'error', 'detail', 'description']) {
      const message = getApiErrorMessage(record[key]);
      if (message) return message;
    }
  }
  return undefined;
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {})
    }
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json') && !contentType.toLowerCase().includes('+json')) {
    throw new Error(`API endpoint "${path}" returned a non-JSON response (HTTP ${response.status}). The deployment may not be routing this API path correctly.`);
  }

  let payload: any;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`API endpoint "${path}" returned invalid JSON (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const message = getApiErrorMessage(payload?.error)
      || getApiErrorMessage(payload?.message)
      || `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return payload as T;
}

const dateLabel = (value: string) => value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

type PlatformStatus = {
  environment: string;
  dataSource: string;
  ai: { provider: string; configured: boolean; model: string };
  database: { configured: boolean; mode: string };
  authentication: { enabled: boolean; provider?: string };
  integrations: {
    brightData: { connected: boolean; product?: string; apiKeyConfigured?: boolean; datasetIdConfigured?: boolean };
    livePageResearch: { available: boolean };
  };
};

const PlatformSettings: React.FC = () => {
  const [status, setStatus] = useState<PlatformStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await api<PlatformStatus>('/api/admin/platform-status');
      setStatus(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load platform configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const copyVariableName = async (name: string) => {
    try {
      await navigator.clipboard.writeText(name);
      setCopied(name);
    } catch {
      setError('Clipboard access is unavailable. Select and copy the variable name manually.');
    }
  };

  const statusBadge = (ready: boolean, readyText = 'Configured', missingText = 'Needs attention') => (
    <span className={`status-badge ${ready ? 'status-green' : 'status-amber'}`}>{ready ? readyText : missingText}</span>
  );

  const variableRow = (name: string, description: string) => (
    <div className="secret-row" key={name}>
      <div><KeyRound size={15} /><div><code>{name}</code><small className="block mt-1 text-slate-500">{description}</small></div></div>
      <button className="secondary-button" onClick={() => void copyVariableName(name)}>{copied === name ? <Check size={13} /> : <Copy size={13} />}{copied === name ? 'Copied' : 'Copy name'}</button>
    </div>
  );

  return <section className="vx-admin-platform">
    <div className="vx-admin-heading">
      <div><div className="vx-admin-kicker"><ShieldCheck size={13}/> SUPER ADMIN / PRIVATE</div><h2>Platform configuration</h2><p>Infrastructure health, provider setup and deployment diagnostics. Secret values are never displayed here.</p></div>
      <button className="vx-admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'vx-admin-spin' : ''}/> Refresh status</button>
    </div>
    {error ? <div className="vx-admin-alert vx-admin-alert-error">{error}</div> : null}
    {loading && !status ? <div className="vx-admin-empty">Loading private platform diagnostics…</div> : null}
    {status ? <>
      <div className="settings-grid">
        <div className="space-y-4">
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>Integration health</h2><p>Server-reported configuration. Only readiness status is shown, never credential values.</p></div></div>
            <div className="integration-list">
              <div className="integration-row"><div className="integration-icon"><Cpu size={17}/></div><div className="min-w-0 flex-1"><strong>Google Gemini</strong><p>{status.ai.provider} · {status.ai.model}</p></div><div className="integration-status">{statusBadge(status.ai.configured)}</div></div>
              <div className="integration-row"><div className="integration-icon"><Database size={17}/></div><div className="min-w-0 flex-1"><strong>Neon Postgres</strong><p>{status.database.mode}</p></div><div className="integration-status">{statusBadge(status.database.configured,'Connected','Not connected')}</div></div>
              <div className="integration-row"><div className="integration-icon"><LockKeyhole size={17}/></div><div className="min-w-0 flex-1"><strong>Authentication and workspace isolation</strong><p>{status.authentication.provider || 'Server-side sessions and organization-scoped access'}</p></div><div className="integration-status">{statusBadge(status.authentication.enabled,'Enabled','Disabled')}</div></div>
              <div className="integration-row"><div className="integration-icon"><Globe2 size={17}/></div><div className="min-w-0 flex-1"><strong>Bright Data Fetch API</strong><p>{status.integrations.brightData.product || 'Public-page data retrieval'}</p></div><div className="integration-status">{statusBadge(status.integrations.brightData.connected)}</div></div>
              <div className="integration-row"><div className="integration-icon"><Radio size={17}/></div><div className="min-w-0 flex-1"><strong>Public-page research</strong><p>On-demand retrieval and AI synthesis</p></div><div className="integration-status">{statusBadge(status.integrations.livePageResearch.available,'Available','Unavailable')}</div></div>
            </div>
          </section>
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>AI research runtime</h2><p>Model selection and provider credentials are controlled server-side.</p></div></div>
            <div className="runtime-card"><div className="runtime-model-icon"><Activity size={20}/></div><div><div className="field-label">ACTIVE MODEL</div><strong>{status.ai.model}</strong><small>{status.ai.provider} · server-side credential</small></div>{statusBadge(status.ai.configured,'Ready','Awaiting key')}</div>
          </section>
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>Persistent storage</h2><p>Research history and client workspace records are stored in the connected database.</p></div>{statusBadge(status.database.configured,'Connected','Not configured')}</div>
            <div className="integration-row"><div className="integration-icon"><Database size={17}/></div><div className="min-w-0 flex-1"><strong>Neon Postgres</strong><p>{status.database.mode}. Database credentials remain in Vercel and are not sent to client browsers.</p></div></div>
            <a className="inline-link" href="https://vercel.com/marketplace/neon" target="_blank" rel="noreferrer">Neon integration <ArrowUpRight size={13}/></a>
          </section>
        </div>
        <div className="space-y-4">
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>Provider credentials</h2><p>These are environment-variable names only. Add or rotate secret values in Vercel Project Settings.</p></div></div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2"><strong className="text-xs text-slate-200">Bright Data Fetch API</strong>{statusBadge(status.integrations.brightData.connected)}</div>
              {variableRow('BRIGHT_DATA_API_KEY', status.integrations.brightData.apiKeyConfigured ? 'API key is configured on the server.' : 'API key is not configured.')}
              {variableRow('BRIGHT_DATA_FETCH_DATASET_ID', status.integrations.brightData.datasetIdConfigured ? 'Dataset ID is configured.' : 'Dataset ID is not configured.')}
              <a className="inline-link" href="https://brightdata.com/products/fetch-api" target="_blank" rel="noreferrer">Bright Data Fetch API setup <ArrowUpRight size={13}/></a>
              <div className="border-t border-slate-800 pt-3"><strong className="text-xs text-slate-200">Google Gemini</strong></div>
              {variableRow('GEMINI_API_KEY', status.ai.configured ? 'AI provider key is configured on the server.' : 'Add the key to the appropriate Vercel environments.')}
            </div>
          </section>
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>Deployment environment</h2><p>Runtime information for the currently served deployment.</p></div><span className="status-badge status-blue">{status.environment}</span></div>
            <div className="integration-row"><div className="integration-icon"><Code2 size={17}/></div><div className="min-w-0 flex-1"><strong>Data source</strong><p>{status.dataSource}</p></div></div>
            <ol className="setup-steps"><li><span>1</span>Manage environment variables in Vercel Project Settings.</li><li><span>2</span>Keep credentials server-side; never add a VITE_ prefix to secrets.</li><li><span>3</span>Redeploy the target environment after changing a variable.</li></ol>
            <a className="inline-link" href="https://vercel.com/dashboard" target="_blank" rel="noreferrer">Open Vercel dashboard <ArrowUpRight size={13}/></a>
          </section>
          <section className="surface-panel">
            <div className="panel-heading"><div><h2>Production readiness</h2><p>Remaining work before broader customer onboarding.</p></div></div>
            <div className="readiness-list">
              <div><Database size={15}/><span>Persistent database</span>{statusBadge(status.database.configured,'Connected','Pending')}</div>
              <div><Globe2 size={15}/><span>Bright Data Fetch API</span>{statusBadge(status.integrations.brightData.connected,'Connected','Pending')}</div>
              <div><LockKeyhole size={15}/><span>Authentication and workspace isolation</span>{statusBadge(status.authentication.enabled,'Enabled','Pending')}</div>
              <div><Radio size={15}/><span>Durable jobs and event delivery</span>{statusBadge(false,'Ready','Pending')}</div>
              <div><Shield size={15}/><span>Administrative audit history</span>{statusBadge(status.database.configured,'Enabled','Unavailable')}</div>
              <div><Shield size={15}/><span>Shared rate limits and production monitoring</span>{statusBadge(false,'Ready','Pending')}</div>
              <div><Code2 size={15}/><span>Automated integration and browser tests</span>{statusBadge(false,'Ready','Pending')}</div>
            </div>
          </section>
        </div>
      </div>
      <div className="inline-warning"><LockKeyhole size={14}/> Private diagnostics · Environment: {status.environment} · Secrets are stored in Vercel and are never returned by this page.</div>
    </> : null}
  </section>;
};

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState({ users: 0, organizations: 0, suspended: 0 });
  const [section, setSection] = useState<'users' | 'workspaces' | 'audit' | 'platform'>('users');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<PlatformUser | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [orgName, setOrgName] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [u, o, s, a] = await Promise.all([
        api<PlatformUser[]>('/api/admin/users'),
        api<Organization[]>('/api/admin/organizations'),
        api<typeof stats>('/api/admin/overview'),
        api<AuditLog[]>('/api/admin/audit-logs?limit=100')
      ]);
      setUsers(u); setOrganizations(o); setStats(s); setAuditLogs(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load admin data.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter(u => !q || [u.fullName, u.email, u.organizationName].some(v => v.toLowerCase().includes(q)));
  }, [users, query]);
  const filteredOrganizations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter(o => !q || [o.name, o.slug].some(v => v.toLowerCase().includes(q)));
  }, [organizations, query]);

  const saveUser = async () => {
    if (!editing) return;
    setBusyId(editing.id); setError(''); setNotice('');
    try {
      await api(`/api/admin/users/${encodeURIComponent(editing.id)}`, {
        method: 'PATCH', body: JSON.stringify({ fullName: editName, email: editEmail })
      });
      setEditing(null); setNotice('Account details updated.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to update account.'); }
    finally { setBusyId(''); }
  };

  const changeStatus = async (user: PlatformUser, action: 'suspend' | 'restore') => {
    const text = action === 'suspend' ? 'Suspend this account? The user will be signed out of all sessions.' : 'Restore this account?';
    if (!window.confirm(text)) return;
    setBusyId(user.id); setError(''); setNotice('');
    try {
      await api(`/api/admin/users/${encodeURIComponent(user.id)}/${action}`, { method: 'POST' });
      setNotice(action === 'suspend' ? 'Account suspended.' : 'Account restored.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to change account status.'); }
    finally { setBusyId(''); }
  };

  const deleteUser = async (user: PlatformUser) => {
    if (!window.confirm(`Permanently delete ${user.email}? This removes their login and, when they are the last workspace member, their workspace data. This cannot be undone.`)) return;
    setBusyId(user.id); setError(''); setNotice('');
    try {
      await api(`/api/admin/users/${encodeURIComponent(user.id)}`, { method: 'DELETE' });
      setNotice('Account deleted.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to delete account.'); }
    finally { setBusyId(''); }
  };

  const saveOrganization = async () => {
    if (!editingOrg) return;
    setBusyId(editingOrg.id); setError(''); setNotice('');
    try {
      await api(`/api/admin/organizations/${encodeURIComponent(editingOrg.id)}`, {
        method: 'PATCH', body: JSON.stringify({ name: orgName })
      });
      setEditingOrg(null); setNotice('Workspace name updated.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to rename workspace.'); }
    finally { setBusyId(''); }
  };

  return <section className="vx-admin">
    <div className="vx-admin-heading">
      <div><div className="vx-admin-kicker"><Crown size={13}/> PLATFORM CONTROL</div><h1>Administration</h1><p>Manage Veltrix accounts and client workspaces from one place.</p></div>
      <button className="vx-admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15} className={loading ? 'vx-admin-spin' : ''}/> Refresh</button>
    </div>
    {error ? <div className="vx-admin-alert vx-admin-alert-error">{error}</div> : null}
    {notice ? <div className="vx-admin-alert vx-admin-alert-success"><Check size={15}/>{notice}</div> : null}
    <div className="vx-admin-stats">
      <div className="vx-admin-stat"><span><Users size={16}/> TOTAL ACCOUNTS</span><strong>{stats.users}</strong></div>
      <div className="vx-admin-stat"><span><Building2 size={16}/> CLIENT WORKSPACES</span><strong>{stats.organizations}</strong></div>
      <div className="vx-admin-stat"><span><UserMinus size={16}/> SUSPENDED</span><strong>{stats.suspended}</strong></div>
    </div>
    <div className="vx-admin-toolbar">
      <div className="vx-admin-switch">
        <button className={section === 'users' ? 'active' : ''} onClick={() => setSection('users')}><Users size={14}/> Accounts</button>
        <button className={section === 'workspaces' ? 'active' : ''} onClick={() => setSection('workspaces')}><Building2 size={14}/> Workspaces</button>
        <button className={section === 'audit' ? 'active' : ''} onClick={() => setSection('audit')}><Activity size={14}/> Audit log</button>
        <button className={section === 'platform' ? 'active' : ''} onClick={() => setSection('platform')}><Settings size={14}/> Platform</button>
      </div>
      {section === 'users' || section === 'workspaces' ? <label className="vx-admin-search"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder={section === 'users' ? 'Search name, email or company' : 'Search workspaces'}/></label> : <span className="vx-admin-kicker"><LockKeyhole size={13}/> {section === 'audit' ? 'LATEST 100 EVENTS' : 'PRIVATE CONFIGURATION'}</span>}
    </div>
    {section === 'platform' ? <PlatformSettings /> : loading ? <div className="vx-admin-empty">Loading administration data…</div> : section === 'users' ? (
      <div className="vx-admin-table-wrap"><table className="vx-admin-table"><thead><tr><th>ACCOUNT</th><th>CLIENT WORKSPACE</th><th>ROLE</th><th>STATUS</th><th>CREATED</th><th>ACTIONS</th></tr></thead>
        <tbody>{filteredUsers.map(user => <tr key={user.id}>
          <td><strong>{user.fullName}</strong><small>{user.email}</small></td>
          <td>{user.organizationName}</td>
          <td><span className={user.systemRole === 'super_admin' ? 'vx-admin-role vx-admin-role-super' : 'vx-admin-role'}>{user.systemRole === 'super_admin' ? 'Super Admin' : user.organizationRole}</span></td>
          <td><span className={user.status === 'active' ? 'vx-admin-status active' : 'vx-admin-status suspended'}>{user.status}</span></td>
          <td>{dateLabel(user.createdAt)}</td>
          <td><div className="vx-admin-actions">
            <button title="Edit account" disabled={user.systemRole === 'super_admin'} onClick={() => { setEditing(user); setEditName(user.fullName); setEditEmail(user.email); }}><Pencil size={14}/></button>
            {user.systemRole !== 'super_admin' ? <>
              <button title={user.status === 'active' ? 'Suspend account' : 'Restore account'} disabled={busyId === user.id} onClick={() => void changeStatus(user, user.status === 'active' ? 'suspend' : 'restore')}>{user.status === 'active' ? <UserMinus size={14}/> : <UserCheck size={14}/>}</button>
              <button className="danger" title="Delete account" disabled={busyId === user.id} onClick={() => void deleteUser(user)}><Trash2 size={14}/></button>
            </> : <span className="vx-admin-protected"><Shield size={13}/> Protected</span>}
          </div></td>
        </tr>)}</tbody></table>
        {!filteredUsers.length ? <div className="vx-admin-empty">No accounts match your search.</div> : null}
      </div>
    ) : section === 'audit' ? (
      <div className="vx-admin-table-wrap"><table className="vx-admin-table"><thead><tr><th>WHEN</th><th>ACTOR</th><th>ACTION</th><th>TARGET</th><th>DETAILS</th></tr></thead>
        <tbody>{auditLogs.map(log => <tr key={log.id}>
          <td><strong>{log.createdAt ? new Date(log.createdAt).toLocaleString() : '—'}</strong></td>
          <td><strong>{log.actorName || 'Former account'}</strong><small>{log.actorEmail || log.actorUserId}</small></td>
          <td><span className="vx-admin-role">{log.action.replace(/[._]/g, ' ')}</span></td>
          <td><strong>{log.targetType}</strong><small>{log.targetId}</small></td>
          <td><small>{Object.entries(log.details || {}).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`).join(' · ') || '—'}</small></td>
        </tr>)}</tbody></table>
        {!auditLogs.length ? <div className="vx-admin-empty">No administrative actions have been recorded yet.</div> : null}
      </div>
    ) : (
      <div className="vx-admin-table-wrap"><table className="vx-admin-table"><thead><tr><th>WORKSPACE</th><th>SLUG</th><th>MEMBERS</th><th>CREATED</th><th>ACTIONS</th></tr></thead>
        <tbody>{filteredOrganizations.map(org => <tr key={org.id}><td><strong>{org.name}</strong></td><td><small>{org.slug}</small></td><td>{org.memberCount}</td><td>{dateLabel(org.createdAt)}</td><td><div className="vx-admin-actions"><button title="Rename workspace" onClick={() => { setEditingOrg(org); setOrgName(org.name); }}><Pencil size={14}/></button></div></td></tr>)}</tbody></table>
        {!filteredOrganizations.length ? <div className="vx-admin-empty">No workspaces match your search.</div> : null}
      </div>
    )}
    {editing ? <div className="vx-admin-modal-backdrop"><div className="vx-admin-modal"><div><strong>Edit account</strong><button onClick={() => setEditing(null)}><X size={17}/></button></div><label>Full name<input value={editName} onChange={e => setEditName(e.target.value)} maxLength={100}/></label><label>Email address<input type="email" value={editEmail} onChange={e => setEditEmail(e.target.value)} maxLength={254}/></label><footer><button onClick={() => setEditing(null)}>Cancel</button><button className="primary" onClick={() => void saveUser()} disabled={Boolean(busyId)}>Save changes</button></footer></div></div> : null}
    {editingOrg ? <div className="vx-admin-modal-backdrop"><div className="vx-admin-modal"><div><strong>Rename workspace</strong><button onClick={() => setEditingOrg(null)}><X size={17}/></button></div><label>Workspace name<input value={orgName} onChange={e => setOrgName(e.target.value)} maxLength={100}/></label><footer><button onClick={() => setEditingOrg(null)}>Cancel</button><button className="primary" onClick={() => void saveOrganization()} disabled={Boolean(busyId)}>Save changes</button></footer></div></div> : null}
  </section>;
};

export const TeamDashboard: React.FC = () => {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [inviteUrl, setInviteUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const result = await api<{ members: TeamMember[]; invitations: TeamInvitation[] }>('/api/org/team');
      setMembers(result.members); setInvitations(result.invitations);
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to load team.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const createInvite = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice(''); setInviteUrl('');
    try {
      const result = await api<{ inviteUrl: string }>('/api/org/invitations', { method: 'POST', body: JSON.stringify({ email, role }) });
      setInviteUrl(result.inviteUrl); setEmail(''); setNotice('Invitation link created. Copy it and send it to the invited email address.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to create invitation.'); }
    finally { setBusy(false); }
  };

  const copyInvite = async () => {
    try { await navigator.clipboard.writeText(inviteUrl); setNotice('Invitation link copied.'); }
    catch { setNotice('Copy is unavailable here. Select and copy the invitation link below.'); }
  };

  const removeMember = async (member: TeamMember) => {
    if (!window.confirm(`Remove ${member.email} from this workspace? Their account will remain active, but they will lose access to this company's data.`)) return;
    setBusy(true); setError('');
    try { await api(`/api/org/members/${encodeURIComponent(member.id)}`, { method: 'DELETE' }); setNotice('Member removed from this workspace.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unable to remove member.'); }
    finally { setBusy(false); }
  };

  return <section className="vx-admin">
    <div className="vx-admin-heading"><div><div className="vx-admin-kicker"><Building2 size={13}/> CLIENT WORKSPACE</div><h1>Team management</h1><p>Invite teammates to share this company's Veltrix workspace.</p></div><button className="vx-admin-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button></div>
    {error ? <div className="vx-admin-alert vx-admin-alert-error">{error}</div> : null}
    {notice ? <div className="vx-admin-alert vx-admin-alert-success"><Check size={15}/>{notice}</div> : null}
    <div className="vx-admin-team-grid">
      <form className="vx-admin-invite" onSubmit={createInvite}>
        <div className="vx-admin-kicker"><Mail size={13}/> EMAIL INVITATION</div><h2>Invite a teammate</h2><p>Create a secure, single-use invitation link that expires after seven days. Send the link to the invited person's email address.</p>
        <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="teammate@company.com" required maxLength={254}/></label>
        <label>Workspace role<select value={role} onChange={e => setRole(e.target.value as 'member' | 'admin')}><option value="member">Member</option><option value="admin">Workspace admin (owner only)</option></select></label>
        <button className="vx-admin-primary" type="submit" disabled={busy || !email.trim()}>{busy ? 'Creating link…' : 'Create invitation'}</button>
        {inviteUrl ? <div className="vx-admin-invite-link"><small>INVITATION LINK</small><input readOnly value={inviteUrl}/><button type="button" onClick={() => void copyInvite()}><Copy size={14}/> Copy link</button></div> : null}
      </form>
      <div className="vx-admin-team-list">
        <div className="vx-admin-subheading"><div><h2>Workspace members</h2><p>{members.length} people with access</p></div><Users size={18}/></div>
        {loading ? <div className="vx-admin-empty">Loading team…</div> : members.map(member => <div className="vx-admin-member" key={member.id}><div className="vx-admin-avatar">{member.fullName.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}</div><div className="vx-admin-member-main"><strong>{member.fullName}</strong><small>{member.email}</small></div><span className="vx-admin-role">{member.role}</span>{member.role !== 'owner' ? <button title="Remove member" disabled={busy} onClick={() => void removeMember(member)}><Trash2 size={14}/></button> : <span className="vx-admin-protected"><Crown size={13}/> Owner</span>}</div>)}
        <div className="vx-admin-subheading vx-admin-pending-heading"><div><h2>Pending invitations</h2><p>Links waiting to be used</p></div><Mail size={17}/></div>
        {!invitations.length ? <div className="vx-admin-empty slim">No pending invitations.</div> : invitations.map(inv => <div className="vx-admin-member" key={inv.id}><div className="vx-admin-avatar"><Mail size={15}/></div><div className="vx-admin-member-main"><strong>{inv.email}</strong><small>Expires {dateLabel(inv.expiresAt)}</small></div><span className="vx-admin-role">{inv.role}</span></div>)}
      </div>
    </div>
  </section>;
};
