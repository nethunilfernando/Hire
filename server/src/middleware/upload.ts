import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { badRequest } from '../utils/errors.js';

export const UPLOAD_DIR = path.resolve('uploads');

const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

// Stores images on local disk. Swap the storage for Cloudinary/S3 in production.
export const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, crypto.randomUUID() + ALLOWED.get(file.mimetype)),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype)) cb(null, true);
    else cb(badRequest('Only JPG, PNG, WEBP or GIF images are allowed'));
  },
});

export const fileUrl = (filename: string) => `/uploads/${filename}`;
