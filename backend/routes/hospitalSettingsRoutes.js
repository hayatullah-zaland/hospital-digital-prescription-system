import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validateSettingsQuery, validateHospitalSettings } from '../middleware/hospitalSettingsValidation.js';
import { getHospitalBranding, getHospitalSettings, updateHospitalSettings } from '../controller/hospitalSettingsController.js';
import { rateLimit } from 'express-rate-limit';
import { validateBackup } from '../middleware/backupValidation.js';
import { getBackupStatus, downloadBackup } from '../controller/backupController.js';
import { protectAutomaticBackup, downloadGoogleDriveSetup, connectAutomaticBackup, prepareAutomaticBackup, acknowledgeAutomaticBackup } from '../controller/automaticBackupController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.get('/branding', validateSettingsQuery, getHospitalBranding);
router.post('/backups/automatic/connect', protectAutomaticBackup, connectAutomaticBackup);
router.post('/backups/automatic/run', protectAutomaticBackup, prepareAutomaticBackup);
router.post('/backups/automatic/receipt', protectAutomaticBackup, acknowledgeAutomaticBackup);
router.use(protect);
router.use(validateSettingsQuery);
router.get('/backups', allowRoles('hospital_admin'), getBackupStatus);
router.post('/backups/drive-setup', allowRoles('hospital_admin'), rateLimit({ windowMs: 60 * 60000, limit: 5, keyGenerator: req => String(req.user._id),
  standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Backup request limit reached. Try again in one hour.' } }), downloadGoogleDriveSetup);
router.post('/backups', allowRoles('hospital_admin'), rateLimit({
  windowMs: 60 * 60 * 1000, limit: 5, keyGenerator: req => String(req.user._id),
  standardHeaders: 'draft-8', legacyHeaders: false,
  message: { message: 'Backup request limit reached. Try again in one hour.' },
}), validateBackup, downloadBackup);
router.get('/hospital', getHospitalSettings);
router.patch('/hospital', allowRoles('hospital_admin'), validateHospitalSettings, updateHospitalSettings);
export default router;
