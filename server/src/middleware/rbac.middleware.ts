import { Request, Response, NextFunction } from 'express';
import { AccountStatus, RoleType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { verifyAccessToken } from '../utils/tokens.js';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: RoleType;
        status: AccountStatus;
        approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
      };
    }
  }
}

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const payload = verifyAccessToken(header.slice(7));
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, status: true, approvalStatus: true },
    });
    if (!user || user.status === AccountStatus.SUSPENDED || user.status === AccountStatus.DELETED) {
      return res.status(403).json({ error: 'Account is suspended or inactive' });
    }
    if (user.approvalStatus === 'REJECTED') {
      return res.status(403).json({ error: 'Account application was not approved' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired access token' });
  }
};

export const optionalAuth = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      const payload = verifyAccessToken(header.slice(7));
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, role: true, status: true, approvalStatus: true },
      });
      if (user && user.status === AccountStatus.ACTIVE && user.approvalStatus === 'APPROVED') {
        req.user = user;
      }
    }
  } catch {
    // Ignore optional auth failures
  }
  next();
};

export const requireRoles = (...allowed: RoleType[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required' });
    if (req.user.role === RoleType.SUPER_ADMIN || allowed.includes(req.user.role)) {
      return next();
    }
    return res.status(403).json({ error: 'Access denied for your role' });
  };
};

export const requireCourseAccess = async (req: Request, res: Response, next: NextFunction) => {
  const courseId = req.params.courseId || req.body.courseId;
  if (!courseId) return res.status(400).json({ error: 'Course ID is required' });
  if (req.user!.role === RoleType.SUPER_ADMIN || req.user!.role === RoleType.ADMIN) return next();

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { teachingAssistants: { where: { userId: req.user!.id } } },
  });
  if (!course) return res.status(404).json({ error: 'Course not found' });

  const isOwner = course.instructorId === req.user!.id;
  const isTA = course.teachingAssistants.length > 0;
  if (!isOwner && !isTA) {
    return res.status(403).json({ error: 'You do not have permission to manage this course' });
  }
  next();
};

export const requireParentAccess = async (req: Request, res: Response, next: NextFunction) => {
  const studentId = req.params.studentId.toString();
  if (req.user!.role === RoleType.SUPER_ADMIN || req.user!.role === RoleType.ADMIN) return next();

  const link = await prisma.parentStudent.findUnique({
    where: { parentId_studentId: { parentId: req.user!.id, studentId } },
  });
  if (!link || !link.isApproved) {
    return res.status(403).json({ error: 'Student account is not linked or approved' });
  }
  next();
};
