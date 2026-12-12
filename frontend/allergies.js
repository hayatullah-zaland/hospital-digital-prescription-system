export const allergyKinds = { allergy: 'Allergy', sensitivity: 'Sensitivity' };
export const allergySources = { patient_reported: 'Patient reported', medical_record: 'Medical record', clinician_observed: 'Clinician observed' };
export const allergyStatuses = { unconfirmed: 'Unconfirmed', confirmed: 'Confirmed', refuted: 'Refuted' };

// د سرور خام پیغام پر ځای ژباړل کېدونکی پیغام ښیو.
export function allergyError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the allergy details, filters and reason. Change at least one field when updating.';
  if (status === 403) return 'An active doctor profile and your own in-progress visit with this patient are required. Access ends when the visit is completed.';
  if (status === 404) return 'The patient, allergy report or selected ingredient is unavailable.';
  if (status === 409) return 'This report changed or the substance and kind already exist. Reload and review the latest record before saving again.';
  return 'Unable to complete the allergy request. Check the list before repeating a write.';
}
