import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateDDInterQuery, validateDDInterCheck } from '../middleware/ddinterValidation.js';
import { getDDInterSource, findDDInterDrugs, checkDDInter } from '../controller/ddinterController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect, allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist'));
router.get('/', getDDInterSource);
router.get('/drugs', validateDDInterQuery, findDDInterDrugs);
router.post('/check', validateDDInterCheck, checkDDInter);
export default router;
