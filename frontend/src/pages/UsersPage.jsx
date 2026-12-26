import useRegistration from '../contexts/useRegistration.js';
import RegistrationNotice from '../components/RegistrationNotice.jsx';
import SectionSummary from '../components/SectionSummary.jsx';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { UsersRound } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { roleNames } from '../utils/roles.js';
import UserStatusForm from '../components/UserStatusForm.jsx';
import api from '../api/http.js';

export default function UsersPage() {
  const { t } = usePreferences();
  const { savedRecord, locationKey } = useRegistration('/users');
  const { state } = useLocation();
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(state?.deleted ? 'Account deleted. Historical records are preserved.' : state?.created ? 'User account created.' : '');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setResult(null); setError(''); setSelected(null);
    async function load() {
      try { const response = await api.get('/auth/users', { params: { page, limit: 10 }, signal: controller.signal }); setResult(response.data); }
      catch (error) { if (error.code !== 'ERR_CANCELED') setError('Unable to load users. Reload and try again.'); }
    }
    load(); return () => controller.abort();
  }, [page, locationKey, attempt]);
  function done(message) {
    setSelected(null); setResult(null);
    setNotice(message || 'Account status updated. Previous sessions are invalid.');
    // نامعلومه پایله په اتومات ډول نه تکراروو؛ تازه لېست بیا لولو.
    setAttempt(value => value + 1);
  }
  let rows = result?.users || [];
  if (search.trim()) rows = rows.filter(item => (item.name + ' ' + (item.lastName || '') + ' ' + item.email).toLowerCase().includes(search.trim().toLowerCase()));
  return <section><div className="flex flex-wrap justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-semibold text-accent"><UsersRound size={18} aria-hidden="true" />{t('Administration')}</p><h1 className="mt-3 text-3xl font-bold">{t('Users')}</h1></div><Link to="/users/new" className="button-primary self-start">{t('Create user account')}</Link></div><p className="mt-4 text-sm leading-7 text-muted">{t('Manage profiles, passwords and account access. Administrator accounts are protected from deletion. Roles cannot be changed here.')}</p>{result && <SectionSummary total={result.pagination.total} records={rows} metrics={[{ label: 'Active', value: rows.filter(item => item.isActive === true).length }, { label: 'Inactive', value: rows.filter(item => item.isActive === false).length }]} />}
    <RegistrationNotice record={savedRecord} />
    <div className="mt-6 flex flex-wrap items-end gap-4 rounded-2xl border border-line bg-surface p-5"><div className="min-w-0 flex-1"><label htmlFor="user-search" className="form-label">{t('Search this page by name or email')}</label><input id="user-search" className="form-input" value={search} onChange={event => setSearch(event.target.value)} /></div><button disabled={busy} className="button-secondary" onClick={() => setAttempt(value => value + 1)}>{t('Reload users')}</button></div>{notice && <p role="status" className="mt-5 rounded-xl bg-accent-soft p-4 text-accent">{t(notice)}</p>}{error && <p role="alert" className="field-error mt-5">{t(error)}</p>}{!result && !error && <p className="mt-6 text-muted" role="status">{t('Loading users…')}</p>}{result && <><div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-surface"><table className="w-full text-start text-sm"><caption className="sr-only">{t('Users')}</caption><thead className="border-b border-line bg-canvas text-muted"><tr>{['Full name', 'Email address', 'Account role', 'Status', 'Actions'].map(label => <th key={label} className="p-4 text-start">{t(label)}</th>)}</tr></thead><tbody>{rows.map(item => <tr key={item._id} className={'border-b border-line ' + (item._id === savedRecord?.id ? 'bg-success-soft' : '')}><td className="p-4"><bdi>{item.name} {item.lastName}</bdi></td><td className="p-4"><bdi>{item.email}</bdi></td><td className="p-4">{t(roleNames[item.role] || item.role)}</td><td className="p-4"><span className={'rounded-full px-3 py-1 text-xs font-semibold ' + (item.isActive ? 'bg-success-soft text-success' : 'bg-danger-soft text-danger')}>{t(item.isActive ? 'Active' : 'Inactive')}</span></td><td className="p-4"><Link to={'/users/' + item._id} className="button-secondary mb-2 whitespace-nowrap">{t('Edit profile')}<span className="sr-only">: {item.name}</span></Link>{item.role !== 'hospital_admin' && <button disabled={busy} className="button-secondary whitespace-nowrap" onClick={() => setSelected(item)}>{t('Change status')}<span className="sr-only">: {item.name}</span></button>}</td></tr>)}</tbody></table></div>{rows.length === 0 && <p className="mt-4 text-muted">{t('No users match this page.')}</p>}<div className="mt-5 flex flex-wrap items-center gap-3"><p className="text-sm text-muted">{t('Page {page} of {pages}', { page, pages: Math.max(1, result.pagination.totalPages) })}</p><button disabled={busy || page <= 1} className="button-secondary" onClick={() => { setPage(page - 1); setSearch(''); }}>{t('Previous')}</button><button disabled={busy || page >= result.pagination.totalPages} className="button-secondary" onClick={() => { setPage(page + 1); setSearch(''); }}>{t('Next')}</button></div></>}{selected && <UserStatusForm key={selected._id + ':' + selected.authVersion} account={selected} onDone={done} onBusy={setBusy} onCancel={() => setSelected(null)} />}</section>;
}
