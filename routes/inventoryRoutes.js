import express from 'express';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { workflowBody, workflowId } from '../middleware/workflowValidation.js';
import { validateInventory } from '../middleware/inventoryValidation.js';
import { adjustInventory } from '../controller/inventoryController.js';
const router = express.Router();
router.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
router.use(protect, allowRoles('hospital_admin', 'hospital_pharmacist', 'external_pharmacist'));
router.post('/:id/adjustments', workflowId, workflowBody(['delta', 'version', 'requestId', 'reason'], ['delta', 'version', 'requestId', 'reason']),
  (req, res, next) => { req.params.action = 'adjustment'; next(); }, validateInventory, adjustInventory);
export default router;
