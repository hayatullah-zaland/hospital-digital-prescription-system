export const portalSections = {
  appointments: 'Appointments', history: 'Medical history', prescriptions: 'Prescriptions',
  allergies: 'Allergies and sensitivities', dispenses: 'Dispense history',
};

export function portalText(value, min, max) {
  return value.length <= max && value.trim().length >= min && !/[<>\u0000-\u001f\u007f]/u.test(value);
}

// خام server پیغامونه نه ښیو؛ هره پایله په ټاکلې ژبه بیانېږي.
export function portalError(error) {
  const status = error.response?.status;
  if (status === 403) return 'Ask the hospital administrator to verify and link your patient account. Access may have been revoked.';
  if (status === 400) return 'Check the entered details and try again.';
  if (status === 404) return 'The patient record or selected account is unavailable.';
  if (status === 409) return 'The record changed, the account is already linked, or this report already exists. Reload and review before saving again.';
  return 'The outcome could not be confirmed. Reload the latest information before repeating a change.';
}
