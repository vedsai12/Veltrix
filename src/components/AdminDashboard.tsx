import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Building2, Check, Copy, Crown, Mail, Pencil, RefreshCw, Search, Shield, Trash2, UserCheck, UserMinus, Users, X } from 'lucide-react';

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
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = getApiErrorMessage(payload?.error)
      || getApiErrorMessage(payload?.message)
      || `Request failed (${response.status}).`;
    throw new Error(message);
  }
  return payload as T;
}

const dateLabel = (value: string) => value ? new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [stats, setStats] = useState({ users: 0, organizations: 0, suspended: 0 });
  const [section, setSection] = useState<'users' | 'workspaces'>('users');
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
      const [u, o, s] = await Promise.all([
        api<PlatformUser[]>('/api/admin/users'),
        api<Organization[]>('/api/admin/organizations'),
        api<typeof stats>('/api/admin/overview')
      ]);
      setUsers(u); setOrganizations(o); setStats(s);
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
      </div>
      <label className="vx-admin-search"><Search size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder={section === 'users' ? 'Search name, email or company' : 'Search workspaces'}/></label>
    </div>
    {loading ? <div className="vx-admin-empty">Loading administration data…</div> : section === 'users' ? (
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
