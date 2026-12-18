import Message, { messageRoles } from '../models/Message.js';
import User from '../models/User.js';

const people = [{ path: 'sender', select: 'name role' }, { path: 'recipient', select: 'name role' }];

export async function getMessageRecipients(req, res) {
  try {
    // شخصي email او د ناروغانو حسابونه په دې لېست کې نه ښکاره کوو.
    for (const key of Object.keys(req.query)) {
      if (key !== 'search' || typeof req.query[key] !== 'string' || req.query[key].length > 100) return res.status(400).json({ message: 'Invalid message query' });
    }
    const filter = { _id: { $ne: req.user._id }, isActive: { $ne: false }, role: { $in: messageRoles } };
    if (req.query.search?.trim()) filter.name = { $regex: escapeSearch(req.query.search.trim()), $options: 'i' };
    const recipients = await User.find(filter).select('name role').sort({ name: 1, _id: 1 }).limit(30).lean();
    res.json({ recipients });
  } catch { res.status(500).json({ message: 'Unable to load messages. Please try again.' }); }
}

function escapeSearch(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
