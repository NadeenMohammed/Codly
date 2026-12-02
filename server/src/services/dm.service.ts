import { prisma } from '../config/prisma.js';
import { dispatchNotification, emitToUser } from './realtime.service.js';

export const MAX_MESSAGE_LENGTH = 2000;
const MAX_ATTACHMENT_BYTES = 100 * 1024 * 1024; // 100MB

export function sanitizeMessageBody(raw: unknown): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    throw Object.assign(new Error('Message body cannot be empty'), { statusCode: 400 });
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw Object.assign(new Error(`Message exceeds maximum length of ${MAX_MESSAGE_LENGTH} characters`), { statusCode: 400 });
  }
  // Neutralize HTML/script injection while preserving normal punctuation
  return trimmed.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function validateAttachmentUrl(raw: unknown): string | null {
  if (raw === undefined || raw === null || String(raw).trim() === '') return null;
  const val = String(raw).trim();
  if (val.startsWith('https://')) {
    if (val.length > 1000) {
      throw Object.assign(new Error('Attachment URL is too long'), { statusCode: 400 });
    }
    return val;
  }
  const match = /^data:(image\/jpeg|image\/png|image\/webp|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(val);
  if (!match) {
    throw Object.assign(new Error('Unsupported attachment type. Allowed: JPG, PNG, WebP, PDF'), { statusCode: 400 });
  }
  const approxBytes = Math.ceil((match[2].length * 3) / 4);
  if (approxBytes > MAX_ATTACHMENT_BYTES) {
    throw Object.assign(new Error('Attachment exceeds 100MB size limit'), { statusCode: 400 });
  }
  return val;
}

export async function assertConversationMember(conversationId: string, userId: string) {
  const conv = await prisma.directConversation.findUnique({
    where: { id: conversationId },
    include: {
      instructor: { select: { id: true, email: true, role: true, lastSeenAt: true, profile: true } },
      student: { select: { id: true, email: true, role: true, lastSeenAt: true, profile: true } },
      course: { select: { id: true, slug: true, titleEn: true, titleAr: true } },
    },
  });
  if (!conv) {
    throw Object.assign(new Error('Conversation not found'), { statusCode: 404 });
  }
  if (conv.instructorId !== userId && conv.studentId !== userId) {
    throw Object.assign(new Error('Access denied: you are not a member of this private conversation'), { statusCode: 403 });
  }
  return conv;
}

export async function findOrCreatePrivateConversation(params: {
  actorId: string;
  actorRole: string;
  participantId: string;
  courseId?: string;
  subject?: string;
}) {
  const { actorId, actorRole, participantId, courseId, subject } = params;
  if (!participantId || participantId === actorId) {
    throw Object.assign(new Error('Valid recipient participantId is required'), { statusCode: 400 });
  }

  let instructorId: string;
  let studentId: string;
  let resolvedCourseId: string | null = null;

  if (actorRole === 'STUDENT') {
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: actorId,
        course: {
          instructorId: participantId,
          ...(courseId ? { id: courseId } : {}),
        },
      },
      select: { courseId: true },
    });
    if (!enrollment) {
      throw Object.assign(
        new Error('Forbidden: students can only message instructors of courses they are enrolled in'),
        { statusCode: 403 }
      );
    }
    instructorId = participantId;
    studentId = actorId;
    resolvedCourseId = enrollment.courseId;
  } else if (actorRole === 'INSTRUCTOR' || actorRole === 'TEACHING_ASSISTANT' || actorRole === 'ADMIN' || actorRole === 'SUPER_ADMIN') {
    const enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: participantId,
        course: {
          ...(actorRole === 'INSTRUCTOR' ? { instructorId: actorId } : {}),
          ...(actorRole === 'TEACHING_ASSISTANT' ? { teachingAssistants: { some: { userId: actorId } } } : {}),
          ...(courseId ? { id: courseId } : {}),
        },
      },
      include: { course: { select: { id: true, instructorId: true } } },
    });
    if (!enrollment && actorRole !== 'ADMIN' && actorRole !== 'SUPER_ADMIN') {
      throw Object.assign(
        new Error('Forbidden: instructors can only message students enrolled in their own courses'),
        { statusCode: 403 }
      );
    }
    instructorId = enrollment?.course?.instructorId || actorId;
    studentId = participantId;
    resolvedCourseId = enrollment?.courseId || courseId || null;
  } else {
    throw Object.assign(new Error('Role not permitted for direct messaging'), { statusCode: 403 });
  }

  const cleanSubject = subject ? String(subject).trim().slice(0, 120) : undefined;

  const conversation = await prisma.directConversation.upsert({
    where: { instructorId_studentId: { instructorId, studentId } },
    create: {
      instructorId,
      studentId,
      courseId: resolvedCourseId,
      subject: cleanSubject || null,
    },
    update: {
      ...(resolvedCourseId ? { courseId: resolvedCourseId } : {}),
      ...(cleanSubject ? { subject: cleanSubject } : {}),
    },
    include: {
      instructor: { select: { id: true, email: true, role: true, lastSeenAt: true, profile: true } },
      student: { select: { id: true, email: true, role: true, lastSeenAt: true, profile: true } },
      course: { select: { id: true, slug: true, titleEn: true, titleAr: true } },
    },
  });

  return conversation;
}

export async function sendPrivateMessage(params: {
  conversationId: string;
  senderId: string;
  rawBody: unknown;
  attachmentUrl?: unknown;
}) {
  const conv = await assertConversationMember(params.conversationId, params.senderId);
  const body = sanitizeMessageBody(params.rawBody);
  const attachmentUrl = validateAttachmentUrl(params.attachmentUrl);

  // Prevent accidental duplicate submissions within 3 seconds
  const recentDuplicate = await prisma.directMessage.findFirst({
    where: {
      conversationId: conv.id,
      senderId: params.senderId,
      body,
      createdAt: { gte: new Date(Date.now() - 3000) },
    },
  });
  if (recentDuplicate) {
    return { message: recentDuplicate, duplicate: true };
  }

  const message = await prisma.directMessage.create({
    data: {
      conversationId: conv.id,
      senderId: params.senderId,
      body,
      attachmentUrl,
    },
    include: {
      sender: { select: { id: true, email: true, role: true, profile: true } },
    },
  });

  await prisma.directConversation.update({
    where: { id: conv.id },
    data: { lastMessageAt: message.createdAt },
  });

  const recipientId = conv.instructorId === params.senderId ? conv.studentId : conv.instructorId;
  const senderName = message.sender.profile?.displayName || message.sender.email;

  // Emit private real-time event ONLY to the other participant (and sender's other tabs)
  emitToUser(recipientId, 'dm:message', { conversationId: conv.id, message });
  emitToUser(params.senderId, 'dm:message', { conversationId: conv.id, message });

  // Prevent duplicate unread notification for the same conversation
  const existingUnreadNotif = await prisma.notification.findFirst({
    where: {
      userId: recipientId,
      type: 'DIRECT_MESSAGE',
      isRead: false,
      deepLink: { contains: conv.id },
    },
  });

  if (!existingUnreadNotif) {
    const recipientIsInstructor = recipientId === conv.instructorId;
    await dispatchNotification(prisma, {
      userId: recipientId,
      type: 'DIRECT_MESSAGE',
      titleEn: `New Message from ${senderName}`,
      titleAr: `رسالة جديدة من ${senderName}`,
      bodyEn: body.slice(0, 120),
      bodyAr: body.slice(0, 120),
      deepLink: `${recipientIsInstructor ? '/instructor' : '/student'}?dm=${conv.id}`,
    });
  }

  return { message, duplicate: false };
}

export async function markConversationAsRead(conversationId: string, readerId: string) {
  const conv = await assertConversationMember(conversationId, readerId);
  const now = new Date();
  const result = await prisma.directMessage.updateMany({
    where: {
      conversationId: conv.id,
      senderId: { not: readerId },
      readAt: null,
    },
    data: { readAt: now },
  });

  const otherUserId = conv.instructorId === readerId ? conv.studentId : conv.instructorId;
  if (result.count > 0) {
    emitToUser(otherUserId, 'dm:read', { conversationId: conv.id, readAt: now.toISOString(), readerId });
    emitToUser(readerId, 'dm:read', { conversationId: conv.id, readAt: now.toISOString(), readerId });
  }
  return { markedCount: result.count, readAt: now };
}

export async function getUnreadDirectCount(userId: string): Promise<number> {
  return prisma.directMessage.count({
    where: {
      readAt: null,
      senderId: { not: userId },
      conversation: {
        OR: [{ instructorId: userId }, { studentId: userId }],
      },
    },
  });
}
