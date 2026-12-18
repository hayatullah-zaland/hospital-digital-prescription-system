import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { messageRoles } from '../models/Message.js';
import { validateMessage, validateMessageId, validateMessageQuery } from '../middleware/messageValidation.js';
import { getMessageRecipients, sendMessage, getMessages, getMessage, readMessage } from '../controller/messageController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect, allowRoles(...messageRoles));
router.get('/recipients', getMessageRecipients);
router.get('/', validateMessageQuery, getMessages);
router.post('/', validateMessage, sendMessage);
router.get('/:id', validateMessageId, getMessage);
router.patch('/:id/read', validateMessageId, readMessage);
export default router;
