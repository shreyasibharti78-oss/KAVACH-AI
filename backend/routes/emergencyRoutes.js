import express from 'express';
import {
  activateSOS,
  cancelSOS,
  sendSafeUpdate,
  testSms,
  logCallAction,
  getEmergencyHistory,
} from '../controllers/emergencyController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/activate', activateSOS);
router.post('/cancel', cancelSOS);
router.post('/send-update', sendSafeUpdate);
router.post('/test-sms', testSms);
router.post('/call-log', logCallAction);
router.get('/history', getEmergencyHistory);

export default router;
