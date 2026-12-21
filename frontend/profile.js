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

// انځور کوچنی کوو؛ یوازې د عکس رنګونه ساتو، metadata نه نقلوو.
export async function prepareProfileImage(file) {
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Invalid image');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 192;
    const edge = Math.min(bitmap.width, bitmap.height);
    canvas.getContext('2d').drawImage(bitmap, (bitmap.width - edge) / 2, (bitmap.height - edge) / 2, edge, edge, 0, 0, 192, 192);
    return canvas.toDataURL('image/jpeg', 0.85);
  } finally {
    bitmap?.close();
  }
}
