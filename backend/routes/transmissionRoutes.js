import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { workflowId, workflowPage, workflowBody } from '../middleware/workflowValidation.js';
import { getTransmissions, transitionTransmission } from '../controller/transmissionController.js';
import { dispensePrescription, getDispenses } from '../controller/dispenseController.js';
import { validateInventory } from '../middleware/inventoryValidation.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/:id/dispenses', allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), workflowId, workflowPage, getDispenses);
router.post('/:id/dispense', allowRoles('hospital_pharmacist', 'external_pharmacist'), workflowId,
  workflowBody(['lines', 'version', 'requestId', 'reason'], ['lines', 'version', 'requestId', 'reason']),
  (req, res, next) => { req.params.action = 'dispense'; next(); }, validateInventory, dispensePrescription);
router.get('/', allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), workflowPage, getTransmissions);
router.get('/:id', allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), workflowId, workflowPage, getTransmissions);
for (const action of ['acknowledge', 'accept', 'reject']) {
  router.post('/:id/' + action, allowRoles('hospital_pharmacist', 'external_pharmacist'), workflowId,
    workflowBody(['version', 'reason'], ['version', 'reason']), (req, res, next) => { req.params.action = action; next(); }, transitionTransmission);
}
export default router;
