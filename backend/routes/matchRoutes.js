import express from 'express';
import { getMatches, getMatchById } from '../controllers/imageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', getMatches);
router.get('/:id', getMatchById);

export default router;
