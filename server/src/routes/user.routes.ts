import { Router } from 'express';
import * as c from '../controllers/user.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';

export const userRoutes = Router();

userRoutes.patch('/me', requireAuth, c.updateMe);
userRoutes.post('/me/avatar', requireAuth, imageUpload.single('image'), c.uploadAvatar);
