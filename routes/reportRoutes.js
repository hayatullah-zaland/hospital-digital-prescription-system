import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateReportQuery } from '../middleware/reportValidation.js';
import { getReport } from '../controller/reportController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/:type', allowRoles('hospital_admin', 'receptionist', 'doctor'), validateReportQuery, getReport);
export default router;
