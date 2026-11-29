import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateNotificationInput, validateNotificationQuery, validateNotificationId } from '../middleware/notificationValidation.js';
import { createNotification, getNotifications, getNotificationById, markNotificationRead } from '../controller/notificationController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.post('/', allowRoles('hospital_admin'), validateNotificationInput, createNotification);
router.get('/', validateNotificationQuery, getNotifications);
router.get('/:id', validateNotificationId, getNotificationById);
router.patch('/:id/read', validateNotificationId, markNotificationRead);
export default router;
