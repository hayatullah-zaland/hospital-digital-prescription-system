import validator from 'validator';

export function recoveryEmailConfig() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.PASSWORD_RESET_FROM;
  const recipient = process.env.PASSWORD_RESET_ADMIN_EMAIL;
  try {
    const url = new URL(process.env.PASSWORD_RESET_APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173');
    const local = process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol === 'http:';
    if ((!local && url.protocol !== 'https:') || url.username || url.password || url.pathname !== '/' || url.search || url.hash
      || (process.env.NODE_ENV === 'production' && !process.env.PASSWORD_RESET_APP_URL && !process.env.RENDER_EXTERNAL_URL)
      || typeof key !== 'string' || !/^re_[A-Za-z0-9_-]{10,200}$/.test(key)
      || typeof from !== 'string' || !validator.isEmail(from)
      || typeof recipient !== 'string' || !validator.isEmail(recipient)) return null;
    return { key, from, recipient: recipient.toLowerCase(), origin: url.origin };
  } catch { return null; }
}

export async function sendPasswordOtpEmail(config, code, language, requestId, accountEmail, purpose) {
  const subjects = { en: 'Hospital Rx: password verification code', ps: 'Hospital Rx: د پاسورډ د تایید کوډ', fa: 'Hospital Rx: کد تأیید رمز عبور' };
  const instructions = {
    en: 'Administrator: verify this person directly before giving them the code for the account below. The code expires in 5 minutes. If the request is unexpected, do not share the code. The password has not changed.',
    ps: 'اډمین: د لاندې حساب مالک په مستقیم ډول وپېژنئ؛ بیا کوډ ورکړئ. کوډ تر ۵ دقیقو معتبر دی. که غوښتنه نامعلومه وي، کوډ مه ورکوئ. پاسورډ لا نه دی بدل شوی.',
    fa: 'مدیر: پیش از دادن کد، هویت صاحب حساب زیر را مستقیم تأیید کنید. کد تا ۵ دقیقه اعتبار دارد. اگر درخواست نامعلوم است، کد را ندهید. رمز هنوز تغییر نکرده است.',
  };
  const accountLabels = { en: 'Account: ', ps: 'حساب: ', fa: 'حساب: ' };
  const recoveryLabels = { en: 'Forgot password', ps: 'هېر شوی پاسورډ', fa: 'رمز فراموش‌شده' };
  const changeLabels = { en: 'My account password change', ps: 'په خپل حساب کې د پاسورډ بدلون', fa: 'تغییر رمز در حساب خود' };
  const action = purpose === 'recovery' ? recoveryLabels[language] : changeLabels[language];
  const text = instructions[language] + '\n\n' + accountLabels[language] + accountEmail + '\n' + action + '\n\n' + code;
  // اخیستونکی یوازې د سرور له تنظیمه اخلو؛ کاروونکی یې نه شي بدلولای.
  await sendEmail(config, config.recipient, subjects[language], text, 'password-otp/' + requestId);
}

async function sendEmail(config, email, subject, text, requestId) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(10000), redirect: 'error',
    headers: { Authorization: 'Bearer ' + config.key, 'Content-Type': 'application/json', 'Idempotency-Key': requestId },
    body: JSON.stringify({ from: config.from, to: [email], subject, text }),
  });
  if (!response.ok) { await response.body?.cancel(); throw new Error('Recovery email service rejected the request.'); }
  const result = await response.json();
  if (typeof result.id !== 'string' || !result.id) throw new Error('Recovery email service did not confirm acceptance.');
}
