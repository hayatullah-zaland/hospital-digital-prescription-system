import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Database, ExternalLink, FlaskConical, Search, ShieldAlert, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import api from '../api/http.js';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

const searchSchema = z.object({ search: z.string().trim().min(2, 'Enter at least two characters.').max(100, 'Use at most 100 characters.') });
const checkerUrl = 'https://ddinter2.scbdd.com/inter-checker/';
const termsUrl = 'https://ddinter2.scbdd.com/terms/';

export default function DDInterReferencePage() {
  const { t } = usePreferences();
  const [source, setSource] = useState(null);
  const [sourceError, setSourceError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [choices, setChoices] = useState(null);
  const [selected, setSelected] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [searching, setSearching] = useState(false);
  const [checking, setChecking] = useState(false);
  const searchController = useRef(null);
  const checkController = useRef(null);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(searchSchema), defaultValues: { search: '' } });

  useEffect(() => {
    const controller = new AbortController();
    setSource(null);
    setSourceError(false);
    api.get('/interaction-reference', { signal: controller.signal }).then(response => setSource(response.data.source)).catch(error => {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setSourceError(true);
    });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => () => { searchController.current?.abort(); checkController.current?.abort(); }, []);

  async function search(values) {
    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setSearching(true); setError(''); setChoices(null);
    try {
      const response = await api.get('/interaction-reference/drugs', { params: { search: values.search }, signal: controller.signal });
      setChoices(response.data);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError('Unable to search the reference. Try again.');
    } finally { if (!controller.signal.aborted) setSearching(false); }
  }
  function changeSelection(drugs) {
    // ټاکنه بدله شي، پخوانۍ پایله نه ښیو او روانه غوښتنه بندوو.
    checkController.current?.abort();
    setSelected(drugs); setResult(null); setChecking(false); setError('');
  }
  async function check() {
    const controller = new AbortController();
    checkController.current?.abort();
    checkController.current = controller;
    setChecking(true); setResult(null); setError('');
    try {
      const response = await api.post('/interaction-reference/check', { drugIds: selected.map(drug => drug.id) }, { signal: controller.signal });
      setResult(response.data.check);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError('Unable to complete the reference check. No safety conclusion is available.');
    } finally { if (!controller.signal.aborted) setChecking(false); }
  }
  return <section className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-3xl"><p className="flex items-center gap-2 text-sm font-semibold text-accent"><FlaskConical size={18} aria-hidden="true" />{t('Educational reference')}</p><h1 className="mt-3 text-3xl font-bold">{t('DDInter reference check')}</h1><p className="mt-3 text-sm leading-7 text-soft">{t('Explore published interaction levels using drugs from the DDInter list. This check is separate from patient records and prescription approval.')}</p></div>
      <a className="button-secondary" href={checkerUrl} target="_blank" rel="noopener noreferrer">{t('Open original checker')}<ExternalLink size={15} aria-hidden="true" /></a>
    </div>
    <div role="note" className="flex items-start gap-3 rounded-2xl border border-accent-line bg-accent-soft p-5 text-sm leading-7"><ShieldAlert size={22} className="mt-1 shrink-0 text-accent" aria-hidden="true" /><div><p className="font-bold">{t('For educational, non-commercial reference only.')}</p><p className="mt-1 text-soft">{t('Public downloads cover only part of DDInter. A missing pair is unknown, not safe. Allergy, dose, route and patient history are not checked. Results cannot authorize signing or dispensing.')}</p></div></div>
    {sourceError && <div role="alert" className="rounded-xl bg-danger-soft p-5 text-sm text-danger"><p>{t('DDInter reference is unavailable. No safety conclusion is available.')}</p><button type="button" className="button-secondary mt-3" onClick={() => setAttempt(attempt + 1)}>{t('Try again')}</button></div>}
    {!source && !sourceError && <p role="status" className="text-sm text-muted">{t('Loading reference source…')}</p>}
    {source && <>
      <div className="grid gap-3 sm:grid-cols-3">{[{ label: 'Reference drugs', value: source.drugCount }, { label: 'Listed reference pairs', value: source.pairCount }, { label: 'Selected drugs', value: selected.length + ' / 5' }].map(item => <div key={item.label} className="rounded-2xl border border-line bg-surface p-5"><p className="text-xs font-semibold text-muted">{t(item.label)}</p><p className="mt-2 text-2xl font-bold"><bdi>{item.value}</bdi></p></div>)}</div>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <article className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6"><h2 className="text-lg font-bold">{t('1. Find reference drugs')}</h2><p className="mt-2 text-sm leading-7 text-soft">{t('Search by generic name or DDInter ID. Select the exact substance; hospital catalog entries are not mapped automatically.')}</p>
          <form onSubmit={handleSubmit(search)} className="mt-4"><label htmlFor="ddinter-search" className="form-label">{t('Search DDInter drugs')}</label><div className="flex gap-2"><input id="ddinter-search" type="search" maxLength={100} className="form-input min-w-0 flex-1" {...register('search')} aria-invalid={Boolean(errors.search)} aria-describedby={errors.search ? 'ddinter-search-error' : undefined} /><button type="submit" disabled={searching} className="button-primary"><Search size={16} aria-hidden="true" />{t(searching ? 'Searching…' : 'Search')}</button></div>{errors.search && <p id="ddinter-search-error" role="alert" className="mt-2 text-sm text-danger">{t(errors.search.message)}</p>}</form>
          {searching && <p role="status" className="mt-4 text-sm text-muted">{t('Searching reference drugs…')}</p>}
          {choices && <div className="mt-4"><p role="status" className="text-xs text-muted">{choices.truncated ? t('Showing the first 20 matches. Refine your search.') : t('{count} reference matches', { count: choices.total })}</p><ul className="mt-3 divide-y divide-line">{choices.drugs.map(drug => { const added = selected.some(item => item.id === drug.id); return <li key={drug.id} className="flex items-center justify-between gap-3 py-3"><span className="min-w-0 text-sm"><bdi className="block break-words font-semibold">{drug.name}</bdi><bdi className="mt-1 block text-xs text-muted">{drug.id}</bdi></span><button type="button" aria-label={t('Add {name}', { name: drug.name })} disabled={added || selected.length >= 5} className="button-secondary shrink-0" onClick={() => changeSelection([...selected, drug])}>{t(added ? 'Selected' : 'Add')}</button></li>; })}</ul></div>}
        </article>
        <article className="min-w-0 rounded-2xl border border-line bg-surface p-5 sm:p-6"><h2 className="text-lg font-bold">{t('2. Review your selection')}</h2><p className="mt-2 text-sm leading-7 text-soft">{t('Choose 2 to 5 distinct drugs. No patient information is sent to DDInter.')}</p><ul className="mt-4 space-y-3">{selected.map(drug => <li key={drug.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3"><span className="min-w-0 text-sm"><bdi className="block break-words font-semibold">{drug.name}</bdi><bdi className="mt-1 block text-xs text-muted">{drug.id}</bdi></span><button type="button" className="icon-button shrink-0" aria-label={t('Remove {name}', { name: drug.name })} onClick={() => changeSelection(selected.filter(item => item.id !== drug.id))}><X size={17} aria-hidden="true" /></button></li>)}</ul>{!selected.length && <p className="mt-5 rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">{t('Your selected reference drugs will appear here.')}</p>}<div className="mt-5 flex flex-wrap gap-3"><button type="button" className="button-primary" disabled={selected.length < 2 || checking} onClick={check}>{t(checking ? 'Checking reference…' : 'Check reference pairs')}</button><button type="button" className="button-secondary" disabled={!selected.length} onClick={() => changeSelection([])}>{t('Clear selection')}</button></div></article>
      </div>
    </>}
    {error && <p role="alert" className="rounded-xl bg-danger-soft p-4 text-sm text-danger">{t(error)}</p>}
    {result && <section aria-labelledby="ddinter-results" className="rounded-2xl border border-line bg-surface p-5 sm:p-6"><h2 id="ddinter-results" className="text-xl font-bold">{t('Reference results')}</h2><p role="status" className="mt-2 text-sm leading-7 text-soft">{t('{listed} of {total} pairs listed. Unlisted pairs remain unknown.', { listed: result.coverage.listedPairCount, total: result.coverage.pairCount })}</p><div className="mt-5 grid gap-3 lg:grid-cols-2">{result.pairs.map(pair => <article key={pair.drugs.map(drug => drug.id).sort().join(':')} className="min-w-0 rounded-xl border border-line bg-canvas p-4"><p className="break-words text-sm font-bold"><bdi>{pair.drugs[0].name} · {pair.drugs[1].name}</bdi></p><p className="mt-3 text-sm font-semibold">{t(pair.status === 'listed' ? 'Listed interaction' : 'Unknown: pair not in this download')}</p>{pair.severity && <p className="mt-2 text-sm">{t('Source level')}: <bdi className={'rounded-full px-3 py-1 text-xs font-bold ' + (pair.severity === 'Major' ? 'bg-danger-soft text-danger' : 'bg-accent-soft text-accent')}>{pair.severity}</bdi></p>}</article>)}</div><p className="mt-5 text-sm font-semibold text-soft">{t('No clinical clearance. Review the original source with a pharmacist or doctor.')}</p><a className="mt-3 inline-block text-sm font-semibold text-accent underline" href={checkerUrl} target="_blank" rel="noopener noreferrer">{t('Open original checker')}</a><p className="mt-3 text-xs text-muted">{t('Checked at')}: <bdi>{result.checkedAt}</bdi></p></section>}
    {source && <details className="rounded-2xl border border-line bg-surface p-5 text-sm"><summary className="cursor-pointer font-semibold"><Database size={16} aria-hidden="true" className="me-2 inline" />{t('Source, date and license')}</summary><dl className="mt-4 grid gap-4 sm:grid-cols-2"><div><dt className="text-muted">{t('Source')}</dt><dd className="mt-1"><bdi>{source.name}</bdi></dd></div><div><dt className="text-muted">{t('Update date shown by DDInter')}</dt><dd className="mt-1"><bdi>{source.homepageUpdateDate}</bdi></dd></div><div><dt className="text-muted">{t('Downloaded at')}</dt><dd className="mt-1 break-all"><bdi>{source.downloadedAt}</bdi></dd></div><div><dt className="text-muted">{t('License')}</dt><dd className="mt-1"><a className="text-accent underline" href={termsUrl} target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a></dd></div></dl><p className="mt-4 text-xs leading-7 text-soft">{t('Downloaded recently does not mean the underlying medical information was recently updated. This snapshot is not live.')}</p><p className="mt-3 text-xs leading-7"><bdi>{source.attribution}</bdi></p><p className="mt-3 break-all text-xs text-muted"><bdi>{result?.source.datasetHash || source.datasetHash}</bdi></p></details>}
    <Link to="/interaction-rules" className="inline-block text-sm font-semibold text-accent underline">{t('Simulated interaction rules')}</Link>
  </section>;
}
