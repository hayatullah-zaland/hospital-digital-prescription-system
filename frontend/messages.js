export const messageRoles = ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist'];
export function messageError(error) {
  const known = ['Invalid message input', 'Invalid message query', 'Choose another staff account.', 'Recipient is unavailable.', 'Request reference already used. Reload the form.', 'Message not found.'];
  if (known.includes(error.response?.data?.message)) return error.response.data.message;
  if (error.response?.status === 403) return 'Your account cannot use internal messages.';
  return 'Messages are unavailable. Check your connection and try again.';
}
export function messagesUpdated() {
  window.dispatchEvent(new Event('hospital-rx-messages-updated'));
}
