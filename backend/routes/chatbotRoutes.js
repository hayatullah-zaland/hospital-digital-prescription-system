import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { askChatbot, chatbotStatus } from '../controller/chatbotController.js';
import { chatbotLimiter, validateChatbot } from '../middleware/chatbotValidation.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/status', chatbotStatus);
router.post('/', chatbotLimiter, validateChatbot, askChatbot);
export default router;
