export const pharmacyTypes = { hospital: 'Hospital pharmacy', external: 'External pharmacy' };
export const pharmacyStatuses = { pending: 'Pending approval', approved: 'Approved', suspended: 'Suspended' };

export function pharmacyError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the pharmacy fields, account role and reason.';
  if (status === 403) return 'Your account cannot perform this pharmacy action.';
  if (status === 404) return 'The pharmacy or pharmacist account is unavailable.';
  if (status === 409) return 'This pharmacy changed or the action conflicts with its current state. Reload and review before trying again. Codes and active memberships must be unique.';
  return 'Unable to complete the pharmacy request. Reload and check the saved record before repeating a write.';
}

export function validPharmacyText(value, min, max) {
  return value.trim().length >= min && value.trim().length <= max && !/[<>\u0000-\u001f\u007f]/u.test(value);
}
