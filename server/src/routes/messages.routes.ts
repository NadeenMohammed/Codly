import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/rbac.middleware.js';
import { isUserOnline } from '../services/realtime.service.js';
import {
  assertConversationMember,
  findOrCreatePrivateConversation,
  getUnreadDirectCount,
  markConversationAsRead,
  sendPrivateMessage,
} from '../services/dm.service.js';

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

const sendMessageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || req.ip || 'anon',
  message: { error: 'Too many messages sent. Please wait a moment.' },
});

messagesRouter.get('/conversations', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const q = String(req.query.q || '').trim().toLowerCase();

    const conversations = await prisma.directConversation.findMany({
      where: {
        OR: [{ instructorId: userId }, { studentId: userId }],
      },
      include: {
        instructor: { select: { id: true, email: true, role: true, profile: true } },
        student: { select: { id: true, email: true, role: true, profile: true } },
        course: { select: { id: true, slug: true, titleEn: true, titleAr: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, body: true, senderId: true, createdAt: true, readAt: true, attachmentUrl: true },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
    });

    const unreadGroups = await prisma.directMessage.groupBy({
      by: ['conversationId'],
      where: {
        readAt: null,
        senderId: { not: userId },
        conversationId: { in: conversations.map((c) => c.id) },
      },
      _count: { id: true },
    });
    const unreadMap = new Map(unreadGroups.map((g) => [g.conversationId, g._count.id]));

    let items = conversations.map((conv) => {
      const peer = conv.instructorId === userId ? conv.student : conv.instructor;
      const lastMsg = conv.messages[0] || null;
      return {
        id: conv.id,
        instructorId: conv.instructorId,
        studentId: conv.studentId,
        courseId: conv.courseId,
        subject: conv.subject,
        course: conv.course,
        lastMessageAt: conv.lastMessageAt,
        createdAt: conv.createdAt,
        peer: {
          ...peer,
          isOnline: isUserOnline(peer.id),
        },
        lastMessage: lastMsg,
        unreadCount: unreadMap.get(conv.id) ?? 0,
      };
    });

    if (q) {
      items = items.filter((item) => {
        const name = (item.peer.profile?.displayName || `${item.peer.profile?.firstName || ''} ${item.peer.profile?.lastName || ''}`).toLowerCase();
        const email = item.peer.email.toLowerCase();
        return name.includes(q) || email.includes(q);
      });
    }

    res.json({ conversations: items });
  } catch (err) {
    next(err);
  }
});

messagesRouter.post('/conversations', async (req, res, next) => {
  try {
    const { participantId, courseId, subject } = req.body;
    const conversation = await findOrCreatePrivateConversation({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      participantId: String(participantId || ''),
      courseId: courseId ? String(courseId) : undefined,
      subject: subject ? String(subject) : undefined,
    });
    const peer = conversation.instructorId === req.user!.id ? conversation.student : conversation.instructor;
    res.status(200).json({
      conversation: {
        ...conversation,
        peer: { ...peer, isOnline: isUserOnline(peer.id) },
      },
    });
  } catch (err: any) {
    if (err?.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

messagesRouter.get('/conversations/:conversationId/messages', async (req, res, next) => {
  try {
    const conv = await assertConversationMember(req.params.conversationId.toString(), req.user!.id);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 30));
    const cursor = req.query.cursor ? String(req.query.cursor) : undefined;

    const rows = await prisma.directMessage.findMany({
      where: { conversationId: conv.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        sender: { select: { id: true, email: true, role: true, profile: true } },
      },
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? page[page.length - 1]?.id : null;

    // Return in chronological order (oldest -> newest) for thread rendering
    res.json({
      messages: page.reverse(),
      nextCursor,
      hasMore,
    });
  } catch (err: any) {
    if (err?.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

messagesRouter.post('/conversations/:conversationId/messages', sendMessageLimiter, async (req, res, next) => {
  try {
    const result = await sendPrivateMessage({
      conversationId: req.params.conversationId.toString(),
      senderId: req.user!.id,
      rawBody: req.body.body,
      attachmentUrl: req.body.attachmentUrl,
    });
    res.status(result.duplicate ? 200 : 201).json(result);
  } catch (err: any) {
    if (err?.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

messagesRouter.patch('/conversations/:conversationId/read', async (req, res, next) => {
  try {
    const result = await markConversationAsRead(req.params.conversationId.toString(), req.user!.id);
    res.json(result);
  } catch (err: any) {
    if (err?.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
});

messagesRouter.get('/unread-count', async (req, res, next) => {
  try {
    const unreadCount = await getUnreadDirectCount(req.user!.id);
    res.json({ unreadCount });
  } catch (err) {
    next(err);
  }
});

messagesRouter.get('/presence', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const convs = await prisma.directConversation.findMany({
      where: { OR: [{ instructorId: userId }, { studentId: userId }] },
      select: { instructorId: true, studentId: true },
    });
    const onlineMap: Record<string, boolean> = {};
    for (const c of convs) {
      const peerId = c.instructorId === userId ? c.studentId : c.instructorId;
      onlineMap[peerId] = isUserOnline(peerId);
    }
    res.json({ online: onlineMap });
  } catch (err) {
    next(err);
  }
});
