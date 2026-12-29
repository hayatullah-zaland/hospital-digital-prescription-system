import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { appointmentTime } from '../utils/appointments.js';
import api from '../api/http.js';
import PrescriptionSigning from './PrescriptionSigning.jsx';
import { Link } from 'react-router';

const statuses = { warning: 'Simulated warning', unknown: 'Insufficient simulated data', clear: 'No warning in covered simulated data' };
const freshnessLabels = { current: 'Current at last read', stale: 'Outdated evidence', incomplete: 'Incomplete coverage' };
const reasons = {
  revision_changed: 'The prescription revision changed.',
  prescription_content_changed: 'The prescription content changed.',
  safety_inputs_changed: 'Catalog, allergy or interaction inputs changed.',
  catalog_snapshots_outdated: 'Refresh medicine snapshots in the draft before checking again.',
  algorithm_changed: 'The checking algorithm changed.',
  incomplete_coverage: 'Some required simulated data is missing.',
};
const issues = {
  allergy_limit_exceeded: 'More than 200 allergy reports; coverage is limited.',
  no_active_allergy_reports: 'No active allergy reports are available; this does not mean no allergies.',
  unmapped_allergy: 'An allergy report has no ingredient mapping.',
  unavailable_allergy_mapping: 'An allergy ingredient mapping is unavailable or outdated.',
  unsupported_allergy_report: 'An allergy report cannot be evaluated.',
  unsupported_medicine_source: 'A medicine source is unsupported.',
  missing_medicine_ingredients: 'A medicine has no ingredient data.',
  unavailable_medicine_ingredient: 'A medicine ingredient is unavailable.',
  unavailable_ingredient: 'An interaction ingredient is unavailable.',
  uncovered_ingredient_pairs: 'Some ingredient pairs have no usable simulated rule.',
  no_distinct_ingredient_pair: 'No distinct ingredient pair can be evaluated.',
};

function safetyError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the safety check ID and prescription revision.';
  if (status === 403) return 'Safety checks require your active doctor profile and the original reached in-progress visit.';
  if (status === 404) return 'The prescription, patient or requested safety check is unavailable.';
  if (status === 409) return 'Refresh prescription details and review the draft revision and medicine snapshots before checking again.';
  return 'Unable to complete the safety request. Read the latest check before repeating a write.';
}

export default function PrescriptionSafety({ record, onSigned, onBusyChange }) {
  const { t, locale } = usePreferences();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [empty, setEmpty] = useState(false);
  const [busy, setBusy] = useState(true);
  const [signing, setSigning] = useState(false);
  const [checkId, setCheckId] = useState('');
  const [request, setRequest] = useState({ id: 'latest', attempt: 0 });
  const writeController = useRef(null);
  const base = '/prescriptions/' + record._id;

  // وروستۍ یا ټاکل شوې پخوانۍ کتنه له سرور څخه اخلو.
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setResult(null);
    setError('');
    setEmpty(false);
    async function load() {
      try {
        const response = await api.get(base + '/safety-checks/' + request.id, { signal: controller.signal });
        setResult(response.data);
      } catch (error) {
        if (error.code === 'ERR_CANCELED' || error.response?.status === 401) return;
        if (request.id === 'latest' && error.response?.status === 404 && error.response?.data?.message === 'Safety check not found') setEmpty(true);
        else setError(safetyError(error));
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    load();
    return () => controller.abort();
  }, [base, request]);
  useEffect(() => () => writeController.current?.abort(), []);

  async function createCheck() {
    setBusy(true);
    setError('');
    setEmpty(false);
    setResult(null);
    const controller = new AbortController();
    writeController.current = controller;
    try {
      // سرور دواوې او پایلې ټاکي؛ یوازې اوسنی revision لېږو.
      const response = await api.post(base + '/check-safety', { revision: record.revision }, { signal: controller.signal });
      setResult(response.data);
    } catch (error) {
      if (error.code !== 'ERR_CANCELED' && error.response?.status !== 401) setError(safetyError(error));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function readCheck(event) {
    event.preventDefault();
    const id = checkId.trim();
    if (!/^[a-f\d]{24}$/i.test(id)) {
      setError('Enter a valid 24-character safety check ID.');
      return;
    }
    setRequest({ id, attempt: request.attempt + 1 });
  }

  const check = result?.safetyCheck;
  const canSign = check?.mode === 'simulated' && check.status === 'clear' && check.coverageComplete === true
    && check.allergy.coverage.complete && check.interaction.coverage.complete
    && check.revision === record.revision && result.freshness?.state === 'current' && record.medicines.length > 0;
  function signingBusy(value) {
    setSigning(value);
    onBusyChange(value);
  }
  return <section aria-labelledby="prescription-safety-title" className="mt-7 rounded-2xl border border-line bg-surface p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-accent">{t('Academic demonstration')}</p><h2 id="prescription-safety-title" className="mt-2 text-xl font-bold">{t('Prescription safety check')}</h2></div><span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">{t('Simulated only')}</span></div>
    <p className="mt-4 rounded-xl border border-line bg-canvas p-4 text-sm leading-7 text-soft">{t('Simulated results are unsuitable for actual patient care. Clear does not establish clinical safety or authorize signing or dispensing.')}</p>
    <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={busy || signing} className="button-primary" onClick={createCheck}>{t('Run new simulated check')}</button><button type="button" disabled={busy || signing} className="button-secondary" onClick={() => setRequest({ id: 'latest', attempt: request.attempt + 1 })}>{t('Read latest check')}</button></div>
    <form onSubmit={readCheck} className="mt-5 flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1"><label htmlFor="safety-check-id" className="text-sm font-semibold">{t('Saved safety check ID')}</label><input id="safety-check-id" value={checkId} onChange={event => setCheckId(event.target.value)} disabled={busy || signing} maxLength={24} className="form-input mt-2 w-full" dir="ltr" /></div><button type="submit" disabled={busy || signing} className="button-secondary">{t('Read saved check')}</button></form>
    <Link to="/interaction-reference" className="mt-4 inline-block text-sm font-semibold text-accent underline">{t('DDInter reference check')}</Link>
    {busy && <p role="status" className="mt-5 text-sm text-soft">{t('Loading safety result…')}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(error)}</p>}
    {empty && <p role="status" className="mt-5 rounded-xl bg-canvas p-4 text-sm text-soft">{t('No saved safety check yet. Run a new simulated check for this draft.')}</p>}
    {check && <div className="mt-6 space-y-5">
      <div className="rounded-xl border border-line bg-canvas p-4"><p className="font-bold text-accent">{t(statuses[check.status] || 'Insufficient simulated data')}</p><p className="mt-2 text-sm font-semibold">{t(freshnessLabels[result.freshness?.state] || 'Incomplete coverage')}</p><p className="mt-2 text-xs leading-6 text-muted">{t('Freshness is evaluated when the server reads the check. Read it again after changes; it is not a live safety guarantee.')}</p><ul className="mt-2 space-y-2 text-sm text-soft">{result.freshness?.reasons?.map(reason => <li key={reason}>{t(reasons[reason] || 'Some required simulated data is missing.')}</li>)}</ul></div>
      <dl className="grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-muted">{t('Checked revision')}</dt><dd className="mt-1 font-semibold"><bdi>{check.revision}</bdi></dd></div><div><dt className="text-muted">{t('Checked at')}</dt><dd className="mt-1"><bdi>{appointmentTime(check.checkedAt, locale)}</bdi></dd></div><div className="sm:col-span-2"><dt className="text-muted">{t('Saved safety check ID')}</dt><dd className="mt-1 break-all"><bdi>{check._id}</bdi></dd></div></dl>
      <div className="grid gap-4 md:grid-cols-2">{['allergy', 'interaction'].map(kind => {
        const section = check[kind];
        const coverage = section.coverage;
        return <article key={kind} className="min-w-0 rounded-xl border border-line p-4"><h3 className="font-bold">{t(kind === 'allergy' ? 'Allergy and sensitivity findings' : 'Drug interaction findings')}</h3><p className="mt-2 text-sm text-accent">{t(statuses[section.status] || 'Insufficient simulated data')}</p><p className="mt-2 text-xs font-semibold text-muted">{t(coverage.complete ? 'Simulated coverage complete' : 'Incomplete coverage')}</p><p className="mt-2 text-xs text-soft">{kind === 'allergy' ? t('{count} allergy reports checked', { count: coverage.allergyReportsChecked }) : t('{covered} of {total} ingredient pairs covered', { covered: coverage.coveredPairCount, total: coverage.pairCount })}</p>
          <ul className="mt-4 space-y-3">{section.findings.map((finding, index) => <li key={index} className="rounded-lg bg-danger-soft p-3 text-sm leading-7 text-danger">{kind === 'allergy' ? <><p className="font-semibold">{t('Simulated ingredient match')}</p><p className="break-words"><bdi>{finding.medicineName} · {finding.ingredientName}</bdi></p><p className="break-words"><bdi>{finding.substance} · {finding.reaction}</bdi></p><p>{t(finding.kind === 'sensitivity' ? 'Sensitivity' : 'Allergy')} · {t(finding.verificationStatus === 'confirmed' ? 'Confirmed' : 'Unconfirmed')}</p><p className="break-all text-xs"><bdi>{finding.allergyId}</bdi></p></> : <><p className="font-semibold">{t('Simulated ingredient pair warning')}</p><p className="break-words"><bdi>{finding.ingredientNames.join(' · ')}</bdi></p><p className="break-all text-xs"><bdi>{finding.ruleId}</bdi></p></>}</li>)}</ul>
          {section.findings.length === 0 && <p className="mt-4 text-sm text-soft">{t('No findings were returned; review coverage and limitations.')}</p>}
          <ul className="mt-4 space-y-3 text-sm text-soft">{coverage.issues.map((issue, index) => <li key={index} className="rounded-lg bg-canvas p-3"><p>{t(issues[issue.code] || 'Some required simulated data is missing.')}</p>{issue.count != null && <p className="mt-1">{t('Affected count: {count}', { count: issue.count })}</p>}{(issue.allergyId || issue.medicineId || issue.ingredientId) && <p className="mt-1 break-all text-xs"><bdi>{issue.allergyId || issue.medicineId || issue.ingredientId}</bdi></p>}</li>)}</ul>
        </article>;
      })}</div>
      <details className="rounded-xl border border-line p-4 text-xs text-muted"><summary className="cursor-pointer font-semibold">{t('Saved evidence metadata')}</summary><div className="mt-3 space-y-2 break-all"><p><bdi>{check.mode} · {check.source} · {check.sourceVersion} · {check.algorithmVersion}</bdi></p><p><bdi>{check.notice}</bdi></p><p>{t('Content hash')}: <bdi>{check.contentHash}</bdi></p><p>{t('Input hash')}: <bdi>{check.inputHash}</bdi></p><p>{t('Checked by')}: <bdi>{check.checkedBy}</bdi></p><p>{t('Hashes detect changes; they are not digital signatures.')}</p></div></details>
      {canSign && <PrescriptionSigning key={check._id} record={record} check={check} onSigned={onSigned} onBusy={signingBusy} />}
      {!canSign && <p className="text-sm leading-7 text-muted">{t('Academic signing requires a current, complete clear simulated check for this revision. Warnings and unknown results cannot be overridden.')}</p>}
    </div>}
  </section>;
}
