import bcrypt from 'bcrypt';
import validator from 'validator';
import User from '../models/User.js';

// دا د startup لاره ده؛ عامه Signup یا د پاسورډ بدلولو API نه ده.
export async function initializeAdmin() {
  const name = process.env.BOOTSTRAP_ADMIN_NAME || '';
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL || '';
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';
  if (!name && !email && !password) return false;
  if (!validator.isLength(name.trim(), { min: 2, max: 100 })
      || !validator.isEmail(email.trim()) || email.trim().length > 254
      || !validator.isLength(password, { min: 12 }) || !validator.isByteLength(password, { max: 72 })) {
    throw new Error('Check BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD.');
  }

  // یوازې تش users لېست ته لومړی اډمین جوړوو؛ موجود حساب نه بدلوو.
  if (await User.exists({})) return false;
  await User.create({
    name: name.trim(), email: email.trim().toLowerCase(),
    password: await bcrypt.hash(password, 12), role: 'hospital_admin',
  });
  return true;
}
