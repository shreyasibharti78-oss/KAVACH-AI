import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '..', 'uploads');

export const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const ensureLocalUploadDir = () => {
  if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
    fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  }
};

/**
 * Store image buffer in Cloudinary if configured, else securely in local /uploads.
 */
export const storeImageBuffer = async (buffer, originalFilename = 'image.jpg', mimeType = 'image/jpeg') => {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const base64 = `data:${mimeType};base64,${buffer.toString('base64')}`;
    const result = await cloudinary.uploader.upload(base64, {
      folder: 'kavach_protected_images',
      resource_type: 'image',
    });

    return {
      imageUrl: result.secure_url,
      cloudinaryPublicId: result.public_id,
      storageProvider: 'cloudinary',
    };
  }

  ensureLocalUploadDir();
  const ext = path.extname(originalFilename) || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const destPath = path.join(LOCAL_UPLOADS_DIR, safeName);
  await fs.promises.writeFile(destPath, buffer);

  return {
    imageUrl: `/uploads/${safeName}`,
    cloudinaryPublicId: '',
    storageProvider: 'local',
  };
};

/**
 * Delete stored image from Cloudinary or local disk.
 */
export const deleteStoredImage = async ({ imageUrl, cloudinaryPublicId }) => {
  if (cloudinaryPublicId && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    await cloudinary.uploader.destroy(cloudinaryPublicId).catch(() => null);
    return;
  }

  if (imageUrl && imageUrl.startsWith('/uploads/')) {
    const filename = path.basename(imageUrl);
    const localPath = path.join(LOCAL_UPLOADS_DIR, filename);
    if (fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath).catch(() => null);
    }
  }
};
