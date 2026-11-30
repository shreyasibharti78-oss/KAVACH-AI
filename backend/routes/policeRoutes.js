import express from 'express';
import { getNearbyPolice, savePreferredPoliceStation } from '../controllers/policeController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/nearby', getNearbyPolice);
router.post('/preferred', savePreferredPoliceStation);

export default router;
