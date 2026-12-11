export const appointmentLabels = {
  scheduled: 'Scheduled', checked_in: 'Checked in', in_progress: 'In progress',
  completed: 'Completed', cancelled: 'Cancelled', no_show: 'No show',
};

// نېټه او وخت تل د کابل له مخې حسابوو، نه د کمپیوټر د سیمې له مخې.
export function kabulDate(value = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kabul', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(value));
}

export function appointmentTime(value, locale) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Kabul', calendar: 'gregory', dateStyle: 'medium', timeStyle: 'short', hour12: false,
  }).format(new Date(value));
}
