import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { validatePharmacyId, validatePharmacyQuery, validatePharmacyInput } from '../middleware/pharmacyValidation.js';
import { createPharmacy, getPharmacies, getPharmacyById, updatePharmacy, approvePharmacy, suspendPharmacy } from '../controller/pharmacyController.js';
import { validateMembershipInput, validateMembershipQuery } from '../middleware/pharmacyMembershipValidation.js';
import { grantPharmacyMembership, getPharmacyMemberships, revokePharmacyMembership } from '../controller/pharmacyMembershipController.js';
import { workflowId, workflowPage, workflowBody } from '../middleware/workflowValidation.js';
import { validateInventory } from '../middleware/inventoryValidation.js';
import { receiveInventory, getInventory, inventorySummary } from '../controller/inventoryController.js';

const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect);
router.get('/:id/inventory', allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'), workflowId, workflowPage, getInventory);
router.get('/:id/inventory/summary', allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'), workflowId, workflowPage, inventorySummary);
router.get('/:id/inventory/movements', allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'), workflowId, workflowPage, (req, res, next) => { req.params.action = 'movements'; next(); }, getInventory);
router.post('/:id/inventory/batches', allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'), workflowId,
  workflowBody(['medicineId', 'batchNumber', 'expiresAt', 'quantity', 'requestId', 'reason'], ['medicineId', 'batchNumber', 'expiresAt', 'quantity', 'requestId', 'reason']), validateInventory, receiveInventory);
router.post('/', allowRoles('hospital_admin'), validatePharmacyInput, createPharmacy);
router.get('/', allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), validatePharmacyQuery, getPharmacies);
router.get('/:id', allowRoles('hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'), validatePharmacyId, getPharmacyById);
router.patch('/:id', allowRoles('hospital_admin'), validatePharmacyId, validatePharmacyInput, updatePharmacy);
router.post('/:id/approve', allowRoles('hospital_admin'), validatePharmacyId, validatePharmacyInput, approvePharmacy);
router.post('/:id/suspend', allowRoles('hospital_admin'), validatePharmacyId, validatePharmacyInput, suspendPharmacy);
router.get('/:id/memberships', allowRoles('hospital_admin'), validateMembershipQuery, getPharmacyMemberships);
router.post('/:id/memberships', allowRoles('hospital_admin'), validatePharmacyId, validateMembershipInput, grantPharmacyMembership);
router.post('/:id/memberships/:membershipId/revoke', allowRoles('hospital_admin'), validatePharmacyId, validateMembershipInput, revokePharmacyMembership);
export default router;
