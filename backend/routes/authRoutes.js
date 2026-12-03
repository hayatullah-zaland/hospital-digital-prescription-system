import express from 'express';
import { signup, signin, logout, getMe, getAdmin } from '../controller/authController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { listUsers, changeUserStatus, listMySessions, revokeMySession } from '../controller/accountController.js';
import { workflowPage, workflowId, workflowBody } from '../middleware/workflowValidation.js';

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/signup', signup);
router.post('/signin', signin);
router.post('/logout', protect, logout);
router.post('/users', protect, allowRoles('hospital_admin'), signup);
router.get('/users', protect, allowRoles('hospital_admin'), workflowPage, listUsers);
router.patch('/users/:id/status', protect, allowRoles('hospital_admin'), workflowId, workflowBody(['isActive', 'version', 'reason', 'password'], ['isActive', 'version', 'reason', 'password']), changeUserStatus);
router.get('/sessions', protect, workflowPage, listMySessions);
router.post('/sessions/:id/revoke', protect, workflowId, workflowBody([], []), revokeMySession);
router.get('/me', protect, getMe);
router.get('/admin', protect, allowRoles('hospital_admin'), getAdmin);

export default router;
