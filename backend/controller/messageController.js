import Message, { messageRoles } from '../models/Message.js';
import User from '../models/User.js';
import AuthSession, { sessionIdleMs } from '../models/AuthSession.js';

const profileFields = 'name lastName role +avatar';
const people = [{ path: 'sender', select: profileFields }, { path: 'recipient', select: profileFields }];

export async function updateMessagePresence(req, res) {
  try {
    const now = new Date();
    // یوازې د همدې login حضور تازه کوو؛ د بې فعالیتۍ وخت نه اوږدوو.
    const session = await AuthSession.findOneAndUpdate({
      _id: req.authSession._id, user: req.user._id, revokedAt: null,
      authVersion: req.user.authVersion || 0, expiresAt: { $gt: now },
      $or: [
        { lastActivityAt: { $gt: new Date(now.getTime() - sessionIdleMs) } },
        { lastActivityAt: { $exists: false }, createdAt: { $gt: new Date(now.getTime() - sessionIdleMs) } },
      ],
    }, { $max: { presenceAt: now } });
    if (!session) return res.status(401).json({ message: 'Your session has ended. Please signin again' });
    res.json({});
  } catch { res.status(500).json({ message: 'Unable to update presence. Please try again.' }); }
}

async function addMessagePresence(profiles) {
  if (!profiles.length) return;
  const now = Date.now();
  const users = await User.find({ _id: { $in: profiles.map(person => person._id) }, isActive: { $ne: false }, deletedAt: null, role: { $in: messageRoles } }).select('_id authVersion').lean();
  // د یوه کس له څو ناستو څخه یوه معتبره او تازه ناسته هم بس ده.
  const sessions = await AuthSession.find({
    user: { $in: users.map(user => user._id) }, revokedAt: null,
    expiresAt: { $gt: new Date(now) }, presenceAt: { $gt: new Date(now - 90000) },
    $or: [
      { lastActivityAt: { $gt: new Date(now - sessionIdleMs) } },
      { lastActivityAt: { $exists: false }, createdAt: { $gt: new Date(now - sessionIdleMs) } },
    ],
  }).select('user authVersion').lean();
  const online = new Set();
  for (const session of sessions) {
    const user = users.find(person => String(person._id) === String(session.user));
    if (user && (user.authVersion || 0) === (session.authVersion || 0)) online.add(String(user._id));
  }
  for (const person of profiles) person.isOnline = online.has(String(person._id));
}

export async function getMessageRecipients(req, res) {
  try {
    // شخصي email او د ناروغانو حسابونه په دې لېست کې نه ښکاره کوو.
    for (const key of Object.keys(req.query)) {
      if (key !== 'search' || typeof req.query[key] !== 'string' || req.query[key].length > 100) return res.status(400).json({ message: 'Invalid message query' });
    }
    const filter = { _id: { $ne: req.user._id }, isActive: { $ne: false }, deletedAt: null, role: { $in: messageRoles } };
    if (req.query.search?.trim()) filter.$or = [{ name: { $regex: escapeSearch(req.query.search.trim()), $options: 'i' } }, { lastName: { $regex: escapeSearch(req.query.search.trim()), $options: 'i' } }];
    // د ټاکلو لېست ته ټول نومونه ورکوو؛ دلته د عکسونو ښکته کولو اړتیا نشته.
    const recipients = await User.find(filter).select('name lastName role').sort({ name: 1, lastName: 1, _id: 1 }).lean();
    res.json({ recipients });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

function escapeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getMessageContacts(req, res) {
  try {
    const page = Number(req.query.page || 1);
    const filter = { _id: { $ne: req.user._id }, isActive: { $ne: false }, deletedAt: null, role: { $in: messageRoles } };
    if (req.query.role) filter.role = req.query.role;
    // د نوم او تخلص ګډ لټون هم منو؛ متن د regex کوډ نه ګرځي.
    if (req.query.search?.trim()) filter.$expr = { $regexMatch: { input: { $concat: ['$name', ' ', { $ifNull: ['$lastName', ''] }] }, regex: escapeSearch(req.query.search.trim()), options: 'i' } };
    const contacts = await User.find(filter).select(profileFields).sort({ name: 1, lastName: 1, _id: 1 }).skip((page - 1) * 20).limit(20).lean();
    const total = await User.countDocuments(filter);
    await addMessagePresence(contacts);
    res.json({ contacts, pagination: { page, total, totalPages: Math.ceil(total / 20) } });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function sendMessage(req, res) {
  try {
    const { recipientId, requestId } = req.body;
    const subject = req.body.subject.trim();
    const body = req.body.body.trim();
    if (recipientId.toLowerCase() === String(req.user._id)) return res.status(400).json({ message: 'Choose another staff account.' });
    await Message.init();
    // هماغه UUID بیا کارول دوهم پیغام نه جوړوي.
    let message = await Message.findOne({ sender: req.user._id, requestId: requestId.toLowerCase() });
    let replayed = Boolean(message);
    if (!message) {
      const recipient = await User.exists({ _id: recipientId, isActive: { $ne: false }, role: { $in: messageRoles } });
      if (!recipient) return res.status(404).json({ message: 'Recipient is unavailable.' });
      try {
        message = await Message.create({ sender: req.user._id, recipient: recipientId, subject, body, requestId: requestId.toLowerCase() });
      } catch (error) {
        if (error.code !== 11000) throw error;
        message = await Message.findOne({ sender: req.user._id, requestId: requestId.toLowerCase() });
        if (!message) throw error;
        replayed = true;
      }
    }
    if (String(message.recipient) !== recipientId.toLowerCase() || message.subject !== subject || message.body !== body) return res.status(409).json({ message: 'Request reference already used. Reload the form.' });
    await message.populate(people);
    const result = message.toObject();
    delete result.requestId;
    res.status(replayed ? 200 : 201).json({ message: result, replayed });
  } catch { res.status(500).json({ message: 'Unable to send message. Retry the same request.' }); }
}

export async function getMessages(req, res) {
  try {
    const { page, box, search, unread } = req.messageList;
    const filter = {};
    if (box === 'sent') filter.sender = req.user._id;
    else filter.recipient = req.user._id;
    if (unread === 'true') filter.readAt = null;
    if (search) filter.$or = [{ subject: { $regex: escapeSearch(search), $options: 'i' } }, { body: { $regex: escapeSearch(search), $options: 'i' } }];
    const messages = await Message.find(filter).populate(people).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 10).limit(10).lean();
    const total = await Message.countDocuments(filter);
    const unreadCount = await Message.countDocuments({ recipient: req.user._id, readAt: null });
    res.json({ messages, unreadCount, pagination: { page, total, totalPages: Math.ceil(total / 10) } });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function getMessage(req, res) {
  try {
    const message = await Message.findOne({ _id: req.params.id, $or: [{ sender: req.user._id }, { recipient: req.user._id }] }).populate(people).lean();
    if (!message) return res.status(404).json({ message: 'Message not found.' });
    res.json({ message });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function readMessage(req, res) {
  try {
    let message = await Message.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } }, { new: true }).populate(people);
    if (!message) message = await Message.findOne({ _id: req.params.id, recipient: req.user._id }).populate(people);
    if (!message) return res.status(404).json({ message: 'Message not found.' });
    res.json({ message });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function getConversations(req, res) {
  try {
    const page = Number(req.query.page || 1);
    // یوازې د خپل حساب خبرې د مقابل کس له مخې یو ځای کوو.
    const pipeline = [
      { $match: { $or: [{ sender: req.user._id }, { recipient: req.user._id }] } },
      { $sort: { _id: -1 } },
      { $group: {
        _id: { $cond: [{ $eq: ['$sender', req.user._id] }, '$recipient', '$sender'] },
        latest: { $first: { _id: '$_id', body: '$body', createdAt: '$createdAt', sender: '$sender', readAt: '$readAt' } },
        unreadCount: { $sum: { $cond: [{ $and: [{ $eq: ['$recipient', req.user._id] }, { $eq: ['$readAt', null] }] }, 1, 0] } }
      } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', pipeline: [{ $project: { name: 1, lastName: 1, role: 1 } }], as: 'person' } },
      { $unwind: { path: '$person', preserveNullAndEmptyArrays: true } }
    ];
    if (req.query.search?.trim()) pipeline.push({ $match: { $expr: { $regexMatch: { input: { $concat: [{ $ifNull: ['$person.name', ''] }, ' ', { $ifNull: ['$person.lastName', ''] }] }, regex: escapeSearch(req.query.search.trim()), options: 'i' } } } });
    if (req.query.unread === 'true') pipeline.push({ $match: { unreadCount: { $gt: 0 } } });
    pipeline.push({ $sort: { 'latest._id': -1 } }, { $facet: { items: [{ $skip: (page - 1) * 20 }, { $limit: 20 }], count: [{ $count: 'total' }] } });
    const [result] = await Message.aggregate(pipeline);
    const profiles = await User.find({ _id: { $in: result.items.map(item => item._id) } }).select(profileFields).lean();
    await addMessagePresence(profiles);
    for (const item of result.items) item.person = profiles.find(person => String(person._id) === String(item._id)) || { _id: item._id };
    const total = result.count[0]?.total || 0;
    res.json({ conversations: result.items, pagination: { page, total, totalPages: Math.ceil(total / 20) } });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function getConversation(req, res) {
  try {
    const person = await User.findById(req.params.personId).select(profileFields).lean();
    if (!person || !messageRoles.includes(person.role)) return res.status(404).json({ message: 'Recipient is unavailable.' });
    const filter = { $or: [{ sender: req.user._id, recipient: person._id }, { sender: person._id, recipient: req.user._id }] };
    if (req.query.before) filter._id = { $lt: req.query.before };
    const messages = await Message.find(filter).sort({ _id: -1 }).limit(41).lean();
    const hasMore = messages.length > 40;
    if (hasMore) messages.pop();
    messages.reverse();
    await addMessagePresence([person]);
    res.json({ person, messages, hasMore });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function readConversation(req, res) {
  try {
    // په همدې چټ کې تر لیدل شوي پیغام پورې نښه کوو؛ نوی نالیدلی پیغام نه بدلېږي.
    const boundary = await Message.exists({ _id: req.body.through, sender: req.params.personId, recipient: req.user._id });
    if (!boundary) return res.status(404).json({ message: 'Message not found.' });
    await Message.updateMany({ sender: req.params.personId, recipient: req.user._id, _id: { $lte: req.body.through }, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ message: 'Conversation marked as read.' });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

export async function getMessageUpdates(req, res) {
  try {
    const filter = { recipient: req.user._id };
    let messages = [];
    let cursor = req.query.after || null;
    if (cursor) {
      filter._id = { $gt: cursor };
      messages = await Message.find(filter).sort({ _id: 1 }).limit(10).populate(people).lean();
      if (messages.length) cursor = String(messages[messages.length - 1]._id);
    } else {
      // د بېرته ننوتلو پر مهال د نالوستل شوو پیغامونو وروستی پیغام ښیو.
      const latest = await Message.findOne(filter).sort({ _id: -1 }).select('_id').lean();
      cursor = latest ? String(latest._id) : '000000000000000000000000';
      messages = await Message.find({ recipient: req.user._id, readAt: null, _id: { $lte: cursor } }).sort({ _id: -1 }).limit(1).populate(people).lean();
    }
    const unreadCount = await Message.countDocuments({ recipient: req.user._id, readAt: null });
    res.json({ messages, cursor, unreadCount });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}
