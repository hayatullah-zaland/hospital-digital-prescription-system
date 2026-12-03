import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { workflowPage, workflowBody } from '../middleware/workflowValidation.js';
import { requirePatientLink, getMyPatient, updateMyContact, getMyRecords, getMyPrescriptions, selfReportAllergy } from '../controller/patientPortalController.js';
const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect, allowRoles('patient'), requirePatientLink);
router.get('/patient', workflowPage, getMyPatient);
router.patch('/patient/contact', workflowBody(['phone', 'address']), updateMyContact);
router.get('/prescriptions', workflowPage, getMyPrescriptions);
for (const section of ['appointments', 'history', 'allergies', 'dispenses']) {
  router.get('/' + section, workflowPage, (req, res, next) => { req.params.section = section; next(); }, getMyRecords);
}
router.post('/allergy-reports', workflowBody(['substance', 'kind', 'reaction'], ['substance', 'kind', 'reaction']), selfReportAllergy);
export default router;
