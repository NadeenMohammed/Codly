import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireParentAccess, requireRoles } from '../middleware/rbac.middleware.js';
import { dispatchNotification } from '../services/realtime.service.js';

export const parentRouter = Router();
parentRouter.use(requireAuth, requireRoles('PARENT', 'ADMIN'));

parentRouter.get('/children', async (req, res, next) => {
  try {
    const links = await prisma.parentStudent.findMany({
      where: { parentId: req.user!.id },
      include: {
        student: {
          include: {
            profile: true,
            enrollments: { include: { course: true } },
            certificates: { include: { course: true } },
            attendances: { include: { session: { include: { course: true } } } },
            submissions: { include: { assignment: true, grade: true } },
          },
        },
      },
    });
    res.json({ children: links });
  } catch (err) {
    next(err);
  }
});

parentRouter.post('/link-student', async (req, res, next) => {
  try {
    const studentEmail = String(req.body.studentEmail || '').toLowerCase();
    const student = await prisma.user.findUnique({ where: { email: studentEmail } });
    if (!student || student.role !== 'STUDENT') {
      return res.status(404).json({ error: 'Student account not found' });
    }
    const link = await prisma.parentStudent.upsert({
      where: { parentId_studentId: { parentId: req.user!.id, studentId: student.id } },
      create: { parentId: req.user!.id, studentId: student.id, isApproved: true },
      update: { isApproved: true },
    });
    res.status(201).json({ link });
  } catch (err) {
    next(err);
  }
});

parentRouter.get('/students/:studentId/overview', requireParentAccess, async (req, res, next) => {
  try {
    const student = await prisma.user.findUnique({
      where: { id: req.params.studentId.toString() },
      include: {
        profile: true,
        enrollments: { include: { course: true } },
        submissions: { include: { assignment: true, grade: true } },
        attendances: { include: { session: true } },
      },
    });
    res.json({ student });
  } catch (err) {
    next(err);
  }
});

export const supportRouter = Router();
supportRouter.use(requireAuth);

supportRouter.get('/tickets', async (req, res, next) => {
  try {
    const isStaff = ['SUPPORT_AGENT', 'ADMIN', 'SUPER_ADMIN'].includes(req.user!.role);
    const tickets = await prisma.supportTicket.findMany({
      where: isStaff ? {} : { userId: req.user!.id },
      include: {
        user: { include: { profile: true } },
        agent: { include: { profile: true } },
        messages: { include: { sender: { include: { profile: true } } }, orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

supportRouter.post('/tickets', async (req, res, next) => {
  try {
    const ticketCode = `TKT-${Date.now().toString().slice(-6)}`;
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketCode,
        userId: req.user!.id,
        subject: req.body.subject,
        category: req.body.category || 'TECHNICAL',
        priority: req.body.priority || 'MEDIUM',
        messages: {
          create: {
            senderId: req.user!.id,
            body: req.body.message,
          },
        },
      },
      include: { messages: true },
    });
    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

supportRouter.post('/tickets/:ticketId/reply', async (req, res, next) => {
  try {
    const ticket = await prisma.supportTicket.update({
      where: { id: req.params.ticketId },
      data: {
        status: req.body.status || 'IN_PROGRESS',
        assignedTo: ['SUPPORT_AGENT', 'ADMIN', 'SUPER_ADMIN'].includes(req.user!.role)
          ? req.user!.id
          : undefined,
        messages: {
          create: {
            senderId: req.user!.id,
            body: req.body.body,
          },
        },
      },
      include: { messages: true },
    });

    if (ticket.userId !== req.user!.id) {
      await dispatchNotification(prisma, {
        userId: ticket.userId,
        type: 'SUPPORT_REPLY',
        titleEn: `Update on Ticket ${ticket.ticketCode}`,
        titleAr: `تحديث على تذكرة الدعم ${ticket.ticketCode}`,
        bodyEn: 'A support agent replied to your ticket.',
        bodyAr: 'قام فريق الدعم بالرد على تذكرتك.',
        deepLink: '/support',
      });
    }

    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});
