export const medicineForms = { tablet: 'Tablet', capsule: 'Capsule', syrup: 'Syrup', cream: 'Cream', injection: 'Injection', drops: 'Drops', other: 'Other' };

export function catalogError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the catalog fields and filters.';
  if (status === 403) return 'Your account cannot perform this catalog action.';
  if (status === 404) return 'The catalog record or selected ingredient is unavailable to your account.';
  if (status === 409) return 'The code already exists or this medicine changed. Review the latest record before trying again.';
  return 'Unable to complete the catalog request. Check the list before repeating a write.';
}
