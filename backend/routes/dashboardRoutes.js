import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { validateDashboardQuery } from '../middleware/dashboardValidation.js';
import { getDashboardSummary } from '../controller/dashboardController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/summary', validateDashboardQuery, getDashboardSummary);
export default router;
