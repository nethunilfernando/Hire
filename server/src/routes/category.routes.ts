import { Router } from 'express';
import * as c from '../controllers/category.controller.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

export const categoryRoutes = Router();

categoryRoutes.get('/', c.listCategories);
categoryRoutes.get('/:slug', c.getCategory);
categoryRoutes.post('/', requireAuth, requireAdmin, c.createCategory);
categoryRoutes.patch('/:id', requireAuth, requireAdmin, c.updateCategory);
categoryRoutes.delete('/:id', requireAuth, requireAdmin, c.deleteCategory);
categoryRoutes.post('/:id/specialities', requireAuth, requireAdmin, c.addSpeciality);
categoryRoutes.delete('/:id/specialities/:specialityId', requireAuth, requireAdmin, c.deleteSpeciality);
