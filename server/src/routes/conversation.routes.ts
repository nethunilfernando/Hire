import { Router } from 'express';
import * as c from '../controllers/conversation.controller.js';
import { requireAuth } from '../middleware/auth.js';

export const conversationRoutes = Router();

conversationRoutes.use(requireAuth);
conversationRoutes.get('/', c.listConversations);
conversationRoutes.get('/unread-count', c.unreadCount);
conversationRoutes.post('/', c.startConversation);
conversationRoutes.get('/:id/messages', c.getMessages);
conversationRoutes.post('/:id/messages', c.sendMessage);
