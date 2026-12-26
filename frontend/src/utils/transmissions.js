export const transmissionStatuses = {
  queued: 'Queued for pharmacy', received: 'Received by pharmacy', accepted: 'Accepted by pharmacy',
  rejected: 'Rejected by pharmacy', partially_dispensed: 'Partially dispensed', dispensed: 'Dispensed', cancelled: 'Cancelled',
};

export function transmissionError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the selected pharmacy and transmission filters.';
  if (status === 403) return 'Your account cannot perform this transmission action.';
  if (status === 404) return 'The transmission, your signed prescription or an active authorized pharmacy is unavailable.';
  if (status === 409) return 'The prescription may already be sent, cancelled or missing valid signed quantities. Review existing transmissions and the current prescription before trying again.';
  if (status === 503) return 'Transmission is unavailable. The server requires transaction support and the original signing key. Review the latest status before retrying.';
  return 'The transmission outcome could not be confirmed. Review existing transmissions or retry the exact same request.';
}
