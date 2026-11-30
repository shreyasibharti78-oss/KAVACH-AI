import express from 'express';
import {
  createConsent,
  getConsents,
  approveConsent,
  rejectConsent,
  revokeConsent,
  requestTakedown,
} from '../controllers/consentController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/', createConsent);
router.get('/', getConsents);
router.patch('/:id/approve', approveConsent);
router.patch('/:id/reject', rejectConsent);
router.patch('/:id/revoke', revokeConsent);
router.post('/:id/takedown', requestTakedown);

export default router;
