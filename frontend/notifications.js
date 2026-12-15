export const notificationTypes = { announcement: 'Administrative announcement', workflow: 'Prescription workflow update' };

export function validNotificationText(value, max) {
  const text = value.trim();
  return Array.from(text).length >= 2 && text.length <= max && !/[<>\u0000-\u001f\u007f]/u.test(value);
}

export function notificationError(error) {
  const status = error.response?.status;
  if (status === 400) return 'Check the recipient, plain-text message and notification filters.';
  if (status === 403) return 'Your account cannot perform this notification action.';
  if (status === 404) return 'This notification or recipient account is unavailable to your account.';
  if (status === 409) return 'This request reference was used with different details. Review before starting a new announcement.';
  return 'Unable to confirm the notification request. Retry a read or repeat the exact same send request.';
}
