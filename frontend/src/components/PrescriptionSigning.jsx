import { useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import api from '../api/http.js';

const schema = z.object({
  password: z.string().min(1, 'Enter your password.').refine(value => new TextEncoder().encode(value).length <= 72, 'Password must be at most 72 UTF-8 bytes.'),
  acknowledgeSimulation: z.boolean().refine(value => value === true, 'Acknowledge the academic simulation before signing.'),
  dispensePlan: z.array(z.object({ quantity: z.coerce.number().int('Enter a whole quantity from 1 to 1000000.').min(1, 'Enter a whole quantity from 1 to 1000000.').max(1000000, 'Enter a whole quantity from 1 to 1000000.') })).min(1).max(20),
});

export default function PrescriptionSigning({ record, check, onSigned, onBusy }) {
  const { t } = usePreferences();
  const controller = useRef(null);
  const { register, handleSubmit, resetField, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: '', acknowledgeSimulation: false, dispensePlan: record.medicines.map(() => ({ quantity: '' })) },
  });
  useEffect(() => () => controller.current?.abort(), []);
  async function sign(values) {
    onBusy(true);
    controller.current = new AbortController();
    // مقدارونه په اصلي ترتیب لېږو؛ له دوز څخه یې نه محاسبه کوو.
    const dispensePlan = [];
    for (let index = 0; index < record.medicines.length; index++) {
      dispensePlan.push({ medicineId: record.medicines[index].medicine, quantity: values.dispensePlan[index].quantity });
    }
    try {
      await api.post('/prescriptions/' + record._id + '/sign', {
        revision: record.revision, safetyCheckId: check._id, password: values.password,
        mode: 'simulated', acknowledgeSimulation: true, dispensePlan,
      }, { signal: controller.current.signal });
      onSigned();
    } catch (error) {
      if (error.code === 'ERR_CANCELED') return;
      let message = 'Signing could not be confirmed. Refresh prescription details before trying again.';
      const status = error.response?.status;
      if (status === 400) message = 'Check the quantities, password and simulation consent.';
      if (status === 401 && error.response?.data?.message === 'Approval password is incorrect') message = 'Approval password is incorrect. Enter it again.';
      if (status === 403) message = 'Safety checks require your active doctor profile and the original reached in-progress visit.';
      if (status === 404) message = 'The prescription, patient or requested safety check is unavailable.';
      if (status === 409) message = 'Signing was rejected. Refresh the draft and run a new complete clear simulated check.';
      if (status === 429) message = 'Too many approval password attempts. Try again after 15 minutes.';
      if (status === 503) message = 'Academic signing is unavailable. The server signing key must be configured.';
      setError('root', { message });
    } finally {
      // پاسورډ له هرې هڅې وروسته پاکوو؛ په ذخیره کې نه ساتل کېږي.
      resetField('password');
      onBusy(false);
    }
  }
  return <div className="border-t border-line pt-6">
    <h3 className="text-lg font-bold">{t('Academic prescription signing')}</h3>
    <p className="mt-3 text-sm leading-7 text-soft">{t('Signing permanently locks this draft and its quantities. This server attestation is not a personal certificate or legal clinical signature.')}</p>
    <p className="mt-3 break-all rounded-xl bg-accent-soft p-3 text-xs text-accent">{t('Checked revision')}: <bdi>{check.revision}</bdi> · {t('Saved safety check ID')}: <bdi>{check._id}</bdi></p>
    <form className="workspace-form mt-5" noValidate onSubmit={handleSubmit(sign)} aria-busy={isSubmitting}>
      <fieldset disabled={isSubmitting} className="min-w-0 space-y-5"><legend className="sr-only">{t('Academic prescription signing')}</legend>
        <p className="text-sm leading-7 text-muted">{t('Enter total stock units for every medicine. Quantities are entered manually, not calculated from dosage. They are signed for later simulated pharmacy transmission.')}</p>
        {record.medicines.map((line, index) => <div key={line.medicine} className="rounded-xl border border-line p-4"><p className="mb-3 break-words font-semibold"><bdi>{line.name} · {line.strength}</bdi></p><label className="form-label" htmlFor={'signed-quantity-' + index}>{t('Total stock units for medicine {number}', { number: index + 1 })}</label><input id={'signed-quantity-' + index} type="number" min={1} max={1000000} step={1} className="form-input" {...register('dispensePlan.' + index + '.quantity')} aria-invalid={Boolean(errors.dispensePlan?.[index]?.quantity)} />{errors.dispensePlan?.[index]?.quantity && <p role="alert" className="field-error">{t(errors.dispensePlan[index].quantity.message)}</p>}</div>)}
        <label className="flex items-start gap-3 rounded-xl bg-canvas p-4 text-sm leading-7"><input type="checkbox" className="mt-2 size-4 shrink-0 accent-primary" {...register('acknowledgeSimulation')} /><span>{t('I acknowledge this approval is an academic simulation, unsuitable for actual patient care.')}</span></label>
        {errors.acknowledgeSimulation && <p role="alert" className="field-error">{t(errors.acknowledgeSimulation.message)}</p>}
        <div><label htmlFor="approval-password" className="form-label">{t('Confirm current password')}</label><input id="approval-password" type="password" autoComplete="off" className="form-input" {...register('password')} aria-invalid={Boolean(errors.password)} />{errors.password && <p role="alert" className="field-error">{t(errors.password.message)}</p>}</div>
      </fieldset>
      {errors.root && <p role="alert" className="mt-5 rounded-xl bg-danger-soft p-4 text-sm leading-7 text-danger">{t(errors.root.message)}</p>}
      <button type="submit" disabled={isSubmitting} className="button-primary mt-5">{t(isSubmitting ? 'Signing…' : 'Sign academic prescription')}</button>
    </form>
  </div>;
}
