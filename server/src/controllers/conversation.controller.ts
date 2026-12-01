import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { userId } from '../middleware/auth.js';
import { badRequest, notFound } from '../utils/errors.js';
import { param } from '../utils/params.js';
import { publicUserSelect } from '../utils/serialize.js';
import { sendMessageSchema, startConversationSchema } from '../validators/message.js';

const participants = {
  client: { select: publicUserSelect },
  worker: { select: { ...publicUserSelect, workerProfile: { select: { id: true, headline: true } } } },
} as const;

async function conversationForUser(id: string, me: string) {
  const conversation = await prisma.conversation.findUnique({ where: { id }, include: participants });
  if (!conversation || (conversation.clientId !== me && conversation.workerId !== me)) {
    throw notFound('Conversation not found');
  }
  return conversation;
}

export async function listConversations(req: Request, res: Response) {
  const me = userId(req);
  const conversations = await prisma.conversation.findMany({
    where: { OR: [{ clientId: me }, { workerId: me }] },
    include: {
      ...participants,
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      _count: { select: { messages: { where: { readAt: null, senderId: { not: me } } } } },
    },
    orderBy: { lastMessageAt: 'desc' },
  });
  res.json(
    conversations.map(({ messages, _count, ...c }) => ({
      ...c,
      lastMessage: messages[0] ?? null,
      unread: _count.messages,
    })),
  );
}

export async function unreadCount(req: Request, res: Response) {
  const me = userId(req);
  const count = await prisma.message.count({
    where: {
      readAt: null,
      senderId: { not: me },
      conversation: { OR: [{ clientId: me }, { workerId: me }] },
    },
  });
  res.json({ count });
}

export async function startConversation(req: Request, res: Response) {
  const me = userId(req);
  const { workerId, message } = startConversationSchema.parse(req.body);
  if (workerId === me) throw badRequest("You can't message yourself");
  const worker = await prisma.workerProfile.findUnique({ where: { userId: workerId } });
  if (!worker) throw notFound('Worker not found');

  const conversation = await prisma.conversation.upsert({
    where: { clientId_workerId: { clientId: me, workerId } },
    create: { clientId: me, workerId },
    update: {},
  });
  if (message) {
    await prisma.$transaction([
      prisma.message.create({ data: { conversationId: conversation.id, senderId: me, body: message } }),
      prisma.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } }),
    ]);
  }
  res.status(201).json(conversation);
}

export async function getMessages(req: Request, res: Response) {
  const me = userId(req);
  const conversation = await conversationForUser(param(req, 'id'), me);
  await prisma.message.updateMany({
    where: { conversationId: conversation.id, senderId: { not: me }, readAt: null },
    data: { readAt: new Date() },
  });
  const messages = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: 'asc' },
    take: 500,
  });
  res.json({ conversation, messages });
}

export async function sendMessage(req: Request, res: Response) {
  const me = userId(req);
  const conversation = await conversationForUser(param(req, 'id'), me);
  const { body } = sendMessageSchema.parse(req.body);
  const [message] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId: conversation.id, senderId: me, body } }),
    prisma.conversation.update({ where: { id: conversation.id }, data: { lastMessageAt: new Date() } }),
  ]);
  res.status(201).json(message);
}
