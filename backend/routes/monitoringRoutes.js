import express from 'express';
import {
  getMonitoringSources,
  addMonitoringSource,
  toggleMonitoringSource,
  runMonitoringCheck,
  deleteMonitoringSource,
} from '../controllers/monitoringController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);
router.get('/', getMonitoringSources);
router.post('/', addMonitoringSource);
router.patch('/:id/toggle', toggleMonitoringSource);
router.post('/:id/check', runMonitoringCheck);
router.delete('/:id', deleteMonitoringSource);

export default router;
