export const processingActions = { acknowledge: 'Acknowledge receipt', accept: 'Accept prescription', reject: 'Reject prescription' };

export function processingError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the reason, distinct batches and whole quantities.';
  if (status === 403 || status === 404) return 'This record or pharmacy is unavailable to your account. Reload to check your current access.';
  if (status === 409) return 'The status, version, signature or stock no longer permits this action. Reload the transmission and batches before another write.';
  if (status === 503) return 'Pharmacy processing is unavailable. Transaction support and the original signing key are required.';
  return 'The pharmacy action outcome is unknown. Read the current status and dispensing history before continuing.';
}
