import express from 'express';
import { uploadImage, getImages, deleteImage, scanImage } from '../controllers/imageController.js';
import { protect } from '../middleware/auth.js';
import { uploadImageMiddleware } from '../middleware/upload.js';

const router = express.Router();

router.use(protect);
router.post('/upload', uploadImageMiddleware.single('image'), uploadImage);
router.get('/', getImages);
router.delete('/:id', deleteImage);
router.post('/:id/scan', scanImage);

export default router;
