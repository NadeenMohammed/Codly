import { Server as SocketServer } from 'socket.io';
import { Prisma, PrismaClient } from '@prisma/client';

let ioInstance: SocketServer | null = null;
const onlineSockets = new Map<string, Set<string>>();

export function setSocketServer(io: SocketServer) {
  ioInstance = io;
}

export function markUserOnline(userId: string, socketId: string) {
  const set = onlineSockets.get(userId) || new Set<string>();
  set.add(socketId);
  onlineSockets.set(userId, set);
}

export function markUserOffline(userId: string, socketId: string) {
  const set = onlineSockets.get(userId);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) onlineSockets.delete(userId);
}

export function isUserOnline(userId: string): boolean {
  const set = onlineSockets.get(userId);
  return Boolean(set && set.size > 0);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  if (ioInstance) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
}

export function emitGlobal(event: string, payload: unknown) {
  if (ioInstance) {
    ioInstance.emit(event, payload);
  }
}

export async function dispatchNotification(
  db: Prisma.TransactionClient | PrismaClient,
  params: {
    userId: string;
    type: string;
    titleEn: string;
    titleAr: string;
    bodyEn: string;
    bodyAr: string;
    deepLink?: string;
  }
) {
  const notification = await db.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      titleEn: params.titleEn,
      titleAr: params.titleAr,
      bodyEn: params.bodyEn,
      bodyAr: params.bodyAr,
      deepLink: params.deepLink,
    },
  });

  emitToUser(params.userId, 'notification:new', notification);
  return notification;
}
