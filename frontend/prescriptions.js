export function prescriptionError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the diagnosis, medicine lines, revision and filters.';
  if (status === 403) return 'Writing requires an active doctor profile and your original reached in-progress visit.';
  if (status === 404) return 'The prescription, patient, visit or active catalog medicine is unavailable.';
  if (status === 409) return 'The revision or prescription state changed. Reload and review the latest record before saving again.';
  return 'Unable to complete the prescription request. Check your prescriptions before repeating a write.';
}

export function prescriptionStatus(record) {
  if (record.format !== 'catalog_v1') return 'Legacy record';
  if (record.status === 'signed') return 'Signed academic record';
  return 'Unsigned draft';
}
