import { Router } from 'express';
import * as c from '../controllers/worker.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';

export const workerRoutes = Router();

workerRoutes.get('/', c.searchWorkers);
workerRoutes.get('/me/profile', requireAuth, c.getMyProfile);
workerRoutes.put('/me/profile', requireAuth, c.saveMyProfile);
workerRoutes.post('/me/portfolio', requireAuth, imageUpload.single('image'), c.addPortfolioItem);
workerRoutes.delete('/me/portfolio/:itemId', requireAuth, c.deletePortfolioItem);
workerRoutes.get('/:id', c.getWorker);
workerRoutes.get('/:id/reviews', c.getWorkerReviews);
