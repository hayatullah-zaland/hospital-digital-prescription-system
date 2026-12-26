export const movementKinds = { receipt: 'Stock received', adjustment: 'Stock adjustment', dispense: 'Stock dispensed' };

// د کابل وخت له کمپیوټر د وخت سیمې پرته په دقیق UTC بدلوو.
export function inventoryExpiry(value) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return '';
  const instant = new Date(value + ':00+04:30');
  if (!Number.isFinite(instant.getTime())) return '';
  const local = new Date(instant.getTime() + 270 * 60000).toISOString().slice(0, 16);
  if (local !== value) return '';
  return instant.toISOString();
}

export function inventoryError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the medicine reference, batch, exact expiry time, quantity and reason. Review movements if a previous request may have completed.';
  if (status === 403 || status === 404) return 'The active pharmacy, batch or eligible medicine is unavailable to your account.';
  if (status === 409) return 'This batch, stock balance or request conflicts with saved data. Reload inventory and review movements before another write.';
  if (status === 503) return 'Inventory changes are unavailable. The server requires transaction support. Review movements before retrying.';
  return 'The stock request outcome could not be confirmed. Review movements or retry the exact same locked request.';
}
