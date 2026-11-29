import Notification from '../models/Notification.js';
import User from '../models/User.js';

export async function createNotification(req, res) {
  try {
    if (!(await User.exists({ _id: req.body.recipientId }))) return res.status(404).json({ message: 'Recipient account not found' });
    await Notification.init();
    let notification;
    let replayed = false;
    try {
      notification = await Notification.create({
        recipient: req.body.recipientId, createdBy: req.user._id, requestId: req.body.requestId.toLowerCase(),
        title: req.body.title.trim(), message: req.body.message.trim(),
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      notification = await Notification.findOne({ createdBy: req.user._id, requestId: req.body.requestId.toLowerCase() });
      if (!notification) throw error;
      if (String(notification.recipient) !== req.body.recipientId.toLowerCase() || notification.title !== req.body.title.trim() || notification.message !== req.body.message.trim()) {
        return res.status(409).json({ message: 'This requestId was already used with different notification details' });
      }
      replayed = true;
    }
    // په create او retry دواړو ځوابونو کې داخلي requestId نه ښکاره کوو.
    const result = notification.toObject();
    delete result.requestId;
    res.status(replayed ? 200 : 201).json({ notification: result, replayed });
  } catch (error) {
    res.status(500).json({ message: 'Unable to send notification. Please try again' });
  }
}

export async function getNotifications(req, res) {
  try {
    const { page, limit, skip, read } = req.notificationList;
    const filter = { recipient: req.user._id };
    if (read === 'true') filter.readAt = { $ne: null };
    if (read === 'false') filter.readAt = null;
    const notifications = await Notification.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean();
    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, readAt: null });
    res.json({ notifications, unreadCount, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    res.status(500).json({ message: 'Unable to read notifications. Please try again' });
  }
}

export async function getNotificationById(req, res) {
  try {
    const notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id }).lean();
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification });
  } catch (error) {
    res.status(500).json({ message: 'Unable to read notification. Please try again' });
  }
}

export async function markNotificationRead(req, res) {
  try {
    // لومړی readAt ساتو؛ تکراري یا هممهاله request یې وخت نه بدلوي.
    let notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id, readAt: null },
      { $set: { readAt: new Date() } }, { new: true },
    );
    if (!notification) notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json({ notification });
  } catch (error) {
    res.status(500).json({ message: 'Unable to mark notification as read. Please try again' });
  }
}
