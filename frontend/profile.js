import { z } from 'zod';

export const currentPassword = z.string().min(1, 'Enter your password.').refine(value => new TextEncoder().encode(value).length <= 72, 'Password must be at most 72 UTF-8 bytes.');
export const newPassword = currentPassword.refine(value => [...value].length >= 12, 'Use at least 12 characters for your new password.');
export function profileError(error) {
  const known = ['Your current password is incorrect.', 'This email is already registered', 'Profile changed. Reload before trying again.', 'Check the profile fields and image.', 'Choose a password different from the current one.', 'Administrator accounts cannot be deleted.', 'Too many account changes. Try again in 15 minutes.', 'User not found'];
  if (known.includes(error.response?.data?.message)) return error.response.data.message;
  if (error.response?.status === 409) return 'Profile changed. Reload before trying again.';
  return 'Account change could not be confirmed. Reload and review before trying again.';
}
export function profileDefaults(account) {
  return { name: account.name || '', lastName: account.lastName || '', email: account.email || '', phone: account.phone || '', address: account.address || '', avatar: account.avatar || '', password: '', reason: '' };
}
