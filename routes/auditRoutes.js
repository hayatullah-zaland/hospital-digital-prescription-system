import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateAuditQuery } from '../middleware/reportValidation.js';
import { getAuditLogs } from '../controller/auditController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/', allowRoles('hospital_admin'), validateAuditQuery, getAuditLogs);
export default router;
