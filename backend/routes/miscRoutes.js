import express from 'express';
import { getActivityLogs } from '../controllers/activityController.js';
import { getDashboardOverview } from '../controllers/dashboardController.js';
import { chatWithAI, safetyChatWithAI } from '../controllers/aiController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/activity', getActivityLogs);
router.get('/dashboard/overview', getDashboardOverview);
router.post('/ai/chat', chatWithAI);
router.post('/ai/safety-chat', safetyChatWithAI);

export default router;
