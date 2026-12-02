import express from 'express';
import { createPatient, getPatients, getPatientById, updatePatient } from '../controller/patientController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import patientAllergyRoutes from './patientAllergyRoutes.js';
import patientInteractionRoutes from './patientInteractionRoutes.js';
import { getPatientLink, changePatientLink } from '../controller/patientPortalController.js';
import { workflowId, workflowBody } from '../middleware/workflowValidation.js';

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.use(protect);
router.get('/:id/account-link', allowRoles('hospital_admin'), workflowId, getPatientLink);
router.post('/:id/account-link', allowRoles('hospital_admin'), workflowId, workflowBody(['userId', 'version', 'reason', 'identityVerified'], ['userId', 'version', 'reason', 'identityVerified']), changePatientLink);
router.post('/:id/account-unlink', allowRoles('hospital_admin'), workflowId, workflowBody(['version', 'reason'], ['version', 'reason']), (req, res, next) => { req.params.action = 'unlink'; next(); }, changePatientLink);

router.use('/:patientId/allergies', patientAllergyRoutes);
router.use('/:patientId/interactions', patientInteractionRoutes);

router.post('/', allowRoles('hospital_admin', 'receptionist'), createPatient);
router.get('/', allowRoles('hospital_admin', 'receptionist', 'doctor'), getPatients);
router.get('/:id', allowRoles('hospital_admin', 'receptionist', 'doctor'), getPatientById);
router.patch('/:id', allowRoles('hospital_admin', 'receptionist'), updatePatient);

export default router;
