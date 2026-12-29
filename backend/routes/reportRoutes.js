import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateReportQuery } from '../middleware/reportValidation.js';
import { getReport } from '../controller/reportController.js';
import { getInventoryReport } from '../controller/inventoryReportController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/inventory', allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'), getInventoryReport);
router.get('/:type', allowRoles('hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), validateReportQuery, getReport);
export default router;
