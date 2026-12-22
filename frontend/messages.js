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
export function personName(person) {
  return [person?.name, person?.lastName].filter(Boolean).join(' ');
}

export function createMessageSound() {
  let context;
  let closed = false;
  return {
    async unlock(event) {
      if (closed || !event.isTrusted) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        // غږ یوازې د کاروونکي له لومړي کلیک یا کیلي وروسته فعالوو.
        if (!context) context = new AudioContext();
        if (context.state === 'suspended') await context.resume();
      } catch { /* که browser غږ بند کړي، لیکلې خبرتیا بیا هم ښکاري. */ }
    },
    play() {
      if (closed || context?.state !== 'running') return;
      try {
        // دوه لنډ، نرم اوازونه؛ بهرني فایل یا انټرنېټ ته اړتیا نه لري.
        for (const [frequency, delay] of [[784, 0], [1047, 0.11]]) {
          const start = context.currentTime + delay;
          const tone = context.createOscillator();
          const volume = context.createGain();
          tone.type = 'sine';
          tone.frequency.setValueAtTime(frequency, start);
          volume.gain.setValueAtTime(0.0001, start);
          volume.gain.exponentialRampToValueAtTime(0.06, start + 0.012);
          volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
          tone.connect(volume); volume.connect(context.destination);
          tone.onended = () => { tone.disconnect(); volume.disconnect(); };
          tone.start(start); tone.stop(start + 0.16);
        }
      } catch { /* د غږ ستونزه د پیغامونو کار نه بندوي. */ }
    },
    close() {
      closed = true;
      if (context && context.state !== 'closed') context.close().catch(() => {});
    },
  };
}

export const messageTranslations = {
  ps: {
    'Mute message sound': 'د پیغام غږ بند کړئ',
    'Enable message sound': 'د پیغام غږ فعال کړئ',
    'No conversations match these filters.': 'له دې چاڼ سره سمې خبرې ونه موندل شوې.',
    'Chats': 'خبرې',
    'People': 'کارکوونکي',
    'Message views': 'د پیغامونو لید',
    'Search people': 'د کارکوونکو لټون',
    'Name or last name': 'نوم یا تخلص',
    'Clear search': 'لټون پاک کړئ',
    'Filter staff by role': 'کارکوونکي د رول له مخې چاڼ کړئ',
    'All staff roles': 'د کارکوونکو ټول رولونه',
    'Choose anyone below to start a chat. Searching is optional.': 'د خبرو لپاره لاندې یو کس وټاکئ. لټون اختیاري دی.',
    'No staff match these filters.': 'له دې چاڼ سره سم کارکوونکی ونه موندل شو.',
    'Start chat': 'خبرې پیل کړئ',
    '{count} staff accounts': 'د کارکوونکو {count} حسابونه',
    'Find a colleague': 'همکار ومومئ',
    'Jump to latest': 'وروستي پیغام ته لاړ شئ',
    'Enter to send · Shift+Enter for a new line': 'Enter: لېږل؛ Shift+Enter: نوې کرښه',
    'Message length': 'د پیغام اوږدوالی',
    'Today': 'نن',
    'Yesterday': 'پرون',
    'Loading staff accounts…': 'د کارکوونکو حسابونه راځي…',
    'No eligible staff accounts are available.': 'د پیغام لپاره بل مجاز کارکوونکی نشته.',
    'Conversation': 'خبرې اترې',
    'Conversations': 'د کارکوونکو خبرې',
    'Message history': 'د پیغامونو مخینه',
    'Your team, one conversation at a time.': 'له هر همکار سره مو خبرې په جلا ځای کې وګورئ.',
    'Search conversations': 'د خبرو لټون',
    'Search staff by name': 'د همکار نوم ولټوئ',
    'No conversations yet. Send a new message to your team.': 'تر اوسه خبرې نشته. خپل همکار ته نوی پیغام ولېږئ.',
    'Your team conversations': 'له همکارانو سره ستاسې خبرې',
    'Choose a person to see your messages and reply.': 'یو کس وټاکئ، پیغامونه یې وګورئ او ځواب ورکړئ.',
    'Start the conversation with a message.': 'په یوه پیغام خبرې پیل کړئ.',
    'Load earlier messages': 'پخواني پیغامونه وښایئ',
    'Write a message…': 'پیغام ولیکئ…',
    'You': 'تاسو',
    'Sent message': 'لېږل شوی پیغام',
    'Received message': 'ترلاسه شوی پیغام',
    'Open conversation': 'خبرې پرانیزئ',
    'Dismiss notification': 'خبرتیا پټه کړئ',
    '{count} unread messages': '{count} نالوستل شوي پیغامونه',
  },
  fa: {
    'Mute message sound': 'خاموش کردن صدای پیام',
    'Enable message sound': 'فعال کردن صدای پیام',
    'No conversations match these filters.': 'گفتگویی مطابق این فیلترها یافت نشد.',
    'Chats': 'گفتگوها',
    'People': 'کارمندان',
    'Message views': 'نمای پیام‌ها',
    'Search people': 'جستجوی کارمندان',
    'Name or last name': 'نام یا تخلص',
    'Clear search': 'پاک کردن جستجو',
    'Filter staff by role': 'فیلتر کارمندان بر اساس نقش',
    'All staff roles': 'همه نقش‌های کارمندان',
    'Choose anyone below to start a chat. Searching is optional.': 'برای آغاز گفتگو یک نفر را در زیر انتخاب کنید. جستجو اختیاری است.',
    'No staff match these filters.': 'کارمندی مطابق این فیلترها یافت نشد.',
    'Start chat': 'آغاز گفتگو',
    '{count} staff accounts': '{count} حساب کارمندان',
    'Find a colleague': 'یافتن همکار',
    'Jump to latest': 'رفتن به آخرین پیام',
    'Enter to send · Shift+Enter for a new line': 'Enter: ارسال؛ Shift+Enter: سطر جدید',
    'Message length': 'طول پیام',
    'Today': 'امروز',
    'Yesterday': 'دیروز',
    'Loading staff accounts…': 'حساب‌های کارمندان دریافت می‌شود…',
    'No eligible staff accounts are available.': 'کارمند مجاز دیگری برای دریافت پیام موجود نیست.',
    'Conversation': 'گفتگو',
    'Conversations': 'گفتگوهای همکاران',
    'Message history': 'پیشینه پیام‌ها',
    'Your team, one conversation at a time.': 'گفتگو با هر همکار را جداگانه ببینید.',
    'Search conversations': 'جستجوی گفتگوها',
    'Search staff by name': 'نام همکار را جستجو کنید',
    'No conversations yet. Send a new message to your team.': 'هنوز گفتگویی نیست. به همکار خود پیام جدید بفرستید.',
    'Your team conversations': 'گفتگوهای شما با همکاران',
    'Choose a person to see your messages and reply.': 'یک نفر را انتخاب کنید، پیام‌ها را ببینید و پاسخ دهید.',
    'Start the conversation with a message.': 'گفتگو را با یک پیام آغاز کنید.',
    'Load earlier messages': 'نمایش پیام‌های قبلی',
    'Write a message…': 'پیام بنویسید…',
    'You': 'شما',
    'Sent message': 'پیام فرستاده‌شده',
    'Received message': 'پیام دریافت‌شده',
    'Open conversation': 'باز کردن گفتگو',
    'Dismiss notification': 'بستن اعلان',
    '{count} unread messages': '{count} پیام خوانده‌نشده',
  },
};
