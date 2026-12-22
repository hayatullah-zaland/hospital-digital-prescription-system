import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateSettingsQuery, validateHospitalSettings } from '../middleware/hospitalSettingsValidation.js';
import { getHospitalBranding, getHospitalSettings, updateHospitalSettings } from '../controller/hospitalSettingsController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.get('/branding', validateSettingsQuery, getHospitalBranding);
router.use(protect);
router.use(validateSettingsQuery);
router.get('/hospital', getHospitalSettings);
router.patch('/hospital', allowRoles('hospital_admin'), validateHospitalSettings, updateHospitalSettings);
export default router;
