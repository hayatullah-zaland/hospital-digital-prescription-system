import validator from 'validator';

export function recoveryEmailConfig() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.PASSWORD_RESET_FROM;
  try {
    const url = new URL(process.env.PASSWORD_RESET_APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173');
    const local = process.env.NODE_ENV !== 'production' && ['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol === 'http:';
    if ((!local && url.protocol !== 'https:') || url.username || url.password || url.pathname !== '/' || url.search || url.hash
      || (process.env.NODE_ENV === 'production' && !process.env.PASSWORD_RESET_APP_URL && !process.env.RENDER_EXTERNAL_URL)
      || typeof key !== 'string' || !/^re_[A-Za-z0-9_-]{10,200}$/.test(key)
      || typeof from !== 'string' || !validator.isEmail(from)) return null;
    return { key, from, origin: url.origin };
  } catch { return null; }
}

export async function sendRecoveryEmail(config, email, token, language, requestId) {
  const subjects = { en: 'Hospital Rx: reset your password', ps: 'Hospital Rx: خپل پاسورډ بېرته جوړ کړئ', fa: 'Hospital Rx: رمز خود را بازیابی کنید' };
  const instructions = {
    en: 'Open this link to choose a new password. It expires in 15 minutes and can be used once. If you did not request this, ignore this email. Your password has not changed.',
    ps: 'د نوي پاسورډ د ټاکلو لپاره دا لینک پرانیزئ. لینک تر ۱۵ دقیقو معتبر دی او یوازې یو ځل کار کوي. که مو غوښتنه نه وي کړې، دا ایمیل له پامه وغورځوئ؛ ستاسو پاسورډ نه دی بدل شوی.',
    fa: 'برای انتخاب رمز جدید این لینک را باز کنید. لینک تا ۱۵ دقیقه اعتبار دارد و یک‌بار استفاده می‌شود. اگر درخواست نداده‌اید، این ایمیل را نادیده بگیرید؛ رمز شما تغییر نکرده است.',
  };
  // ادرس یوازې له باوري environment اخلو؛ د request Host نه کاروو.
  const link = config.origin + '/reset-password#token=' + token;
  await sendEmail(config, email, subjects[language], instructions[language] + '\n\n' + link, 'password-recovery/' + requestId);
}

export async function sendPasswordOtpEmail(config, email, code, language, requestId) {
  const subjects = { en: 'Hospital Rx: password verification code', ps: 'Hospital Rx: د پاسورډ د تایید کوډ', fa: 'Hospital Rx: کد تأیید رمز عبور' };
  const instructions = {
    en: 'Your password verification code is below. It expires in 5 minutes. Do not share it. If you did not request this, ignore this email. Your password has not changed.',
    ps: 'ستاسو د پاسورډ د تایید کوډ لاندې دی. تر ۵ دقیقو معتبر دی؛ له چا سره یې مه شریکوئ. که مو غوښتنه نه وي کړې، ایمیل له پامه وغورځوئ. پاسورډ مو نه دی بدل شوی.',
    fa: 'کد تأیید رمز شما در پایین است. تا ۵ دقیقه اعتبار دارد؛ با کسی شریک نسازید. اگر درخواست نداده‌اید، ایمیل را نادیده بگیرید. رمز شما تغییر نکرده است.',
  };
  await sendEmail(config, email, subjects[language], instructions[language] + '\n\n' + code, 'password-otp/' + requestId);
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
