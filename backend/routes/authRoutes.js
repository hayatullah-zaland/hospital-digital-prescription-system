import express from 'express';
import { createUser, signin, logout, getMe, getAdmin, recordActivity } from '../controller/authController.js';
import { protect, allowRoles } from '../middleware/authMiddleware.js';
import { listUsers, changeUserStatus, listMySessions, revokeMySession } from '../controller/accountController.js';
import { workflowPage, workflowId, workflowBody } from '../middleware/workflowValidation.js';
import { getProfile, updateProfile, requestPasswordOtp, changePassword, deleteUser } from '../controller/profileController.js';
import { validateProfileAction, profileAttemptLimiter } from '../middleware/profileValidation.js';
import { getRecoveryStatus, forgotPassword, resetPassword } from '../controller/passwordRecoveryController.js';
import { validateRecovery, forgotPasswordLimiter, resetPasswordLimiter } from '../middleware/recoveryValidation.js';

const router = express.Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/signin', signin);
router.get('/recovery-status', getRecoveryStatus);
router.post('/forgot-password', forgotPasswordLimiter, validateRecovery('forgot'), forgotPassword);
router.post('/reset-password', resetPasswordLimiter, validateRecovery('reset'), resetPassword);
router.post('/logout', protect, logout);
router.post('/activity', protect, recordActivity);
router.post('/users', protect, allowRoles('hospital_admin'), createUser);
router.get('/users', protect, allowRoles('hospital_admin'), workflowPage, listUsers);
router.get('/users/:id/profile', protect, allowRoles('hospital_admin'), workflowId, getProfile);
router.patch('/users/:id/profile', protect, allowRoles('hospital_admin'), workflowId, profileAttemptLimiter, validateProfileAction('profile'), updateProfile);
router.patch('/users/:id/password', protect, allowRoles('hospital_admin'), workflowId, profileAttemptLimiter, validateProfileAction('password'), changePassword);
router.delete('/users/:id', protect, allowRoles('hospital_admin'), workflowId, profileAttemptLimiter, validateProfileAction('delete'), deleteUser);
router.get('/me/profile', protect, getProfile);
router.patch('/me/profile', protect, profileAttemptLimiter, validateProfileAction('profile'), updateProfile);
router.post('/me/password/otp', protect, profileAttemptLimiter, validateProfileAction('otp'), requestPasswordOtp);
router.patch('/me/password', protect, profileAttemptLimiter, validateProfileAction('password'), changePassword);
router.patch('/users/:id/status', protect, allowRoles('hospital_admin'), workflowId, workflowBody(['isActive', 'version', 'reason', 'password'], ['isActive', 'version', 'reason', 'password']), changeUserStatus);
router.get('/sessions', protect, workflowPage, listMySessions);
router.post('/sessions/:id/revoke', protect, workflowId, workflowBody([], []), revokeMySession);
router.get('/me', protect, getMe);
router.get('/admin', protect, allowRoles('hospital_admin'), getAdmin);

export default router;
