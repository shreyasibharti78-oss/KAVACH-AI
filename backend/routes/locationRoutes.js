import express from 'express';
import { shareLocation, getLocationStatus } from '../controllers/locationController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.post('/share', shareLocation);
router.get('/status', getLocationStatus);

export default router;
