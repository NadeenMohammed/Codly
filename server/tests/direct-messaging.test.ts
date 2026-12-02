import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/config/prisma.js';
import {
  assertConversationMember,
  findOrCreatePrivateConversation,
  getUnreadDirectCount,
  markConversationAsRead,
  MAX_MESSAGE_LENGTH,
  sanitizeMessageBody,
  sendPrivateMessage,
  validateAttachmentUrl,
} from '../src/services/dm.service.js';

const testSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const createdUserIds: string[] = [];
const createdCourseIds: string[] = [];
const createdConvIds: string[] = [];
let createdCategoryId: string | null = null;

after(async () => {
  // Clean up ONLY temporary records created by this test suite
  if (createdConvIds.length > 0) {
    await prisma.notification.deleteMany({
      where: {
        type: 'DIRECT_MESSAGE',
        OR: createdConvIds.map((cid) => ({ deepLink: { contains: cid } })),
      },
    });
    await prisma.directMessage.deleteMany({ where: { conversationId: { in: createdConvIds } } });
    await prisma.directConversation.deleteMany({ where: { id: { in: createdConvIds } } });
  }
  if (createdCourseIds.length > 0) {
    await prisma.enrollment.deleteMany({ where: { courseId: { in: createdCourseIds } } });
    await prisma.course.deleteMany({ where: { id: { in: createdCourseIds } } });
  }
  if (createdUserIds.length > 0) {
    await prisma.notification.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.userProfile.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
  }
  if (createdCategoryId) {
    await prisma.category.deleteMany({ where: { id: createdCategoryId } });
  }
});

test('1. Message validation: trims whitespace, enforces 2000-char limit, neutralizes XSS', () => {
  assert.throws(() => sanitizeMessageBody('   '), /cannot be empty/i);
  assert.throws(() => sanitizeMessageBody('a'.repeat(MAX_MESSAGE_LENGTH + 1)), /exceeds maximum length/i);
  const sanitized = sanitizeMessageBody('  <script>alert("xss")</script> Hello!  ');
  assert.equal(sanitized, '&lt;script&gt;alert("xss")&lt;/script&gt; Hello!');
});

test('2. Attachment validation: allows valid mime/https and rejects oversized or unsupported types', () => {
  assert.equal(validateAttachmentUrl(null), null);
  assert.equal(validateAttachmentUrl('https://cdn.example.com/file.pdf'), 'https://cdn.example.com/file.pdf');
  const smallPng = `data:image/png;base64,${Buffer.from('hello').toString('base64')}`;
  assert.equal(validateAttachmentUrl(smallPng), smallPng);
  assert.throws(() => validateAttachmentUrl('data:text/html;base64,PGgxPkZhaWw8L2gxPg=='), /Unsupported attachment/i);
  const bigBase64 = 'A'.repeat(136 * 1024 * 1024);
  assert.throws(() => validateAttachmentUrl(`data:application/pdf;base64,${bigBase64}`), /100MB/i);
});

test('3. Migrated 3 real DiscussionReply messages exist in DirectMessage', async () => {
  const migratedIds = [
    'cmx5znw5s0009tv4g3nouupfb',
    'cmx5znxaa000dtv4gxp2oif72',
    'cmx5zor1s0001ld083doxta7o',
  ];
  const found = await prisma.directMessage.findMany({
    where: { id: { in: migratedIds } },
    select: { id: true },
  });
  assert.equal(found.length, 3, 'All 3 migrated direct messages must be preserved in DirectMessage');
});

test('4-11. Private 1-on-1 DM uniqueness, RBAC, unread/read, duplicate notification prevention & cursor pagination', async () => {
  const cat = await prisma.category.create({
    data: {
      slug: `dm-test-cat-${testSuffix}`,
      nameEn: 'DM Test Category',
      nameAr: 'تصنيف اختبار',
    },
  });
  createdCategoryId = cat.id;

  const [inst1, inst2, stu1, stu2] = await Promise.all([
    prisma.user.create({
      data: {
        email: `dm_inst1_${testSuffix}@test.local`,
        passwordHash: 'hash',
        role: 'INSTRUCTOR',
        profile: { create: { firstName: 'Inst', lastName: 'One', displayName: 'Inst One' } },
      },
    }),
    prisma.user.create({
      data: {
        email: `dm_inst2_${testSuffix}@test.local`,
        passwordHash: 'hash',
        role: 'INSTRUCTOR',
        profile: { create: { firstName: 'Inst', lastName: 'Two', displayName: 'Inst Two' } },
      },
    }),
    prisma.user.create({
      data: {
        email: `dm_stu1_${testSuffix}@test.local`,
        passwordHash: 'hash',
        role: 'STUDENT',
        profile: { create: { firstName: 'Student', lastName: 'One', displayName: 'Student One' } },
      },
    }),
    prisma.user.create({
      data: {
        email: `dm_stu2_${testSuffix}@test.local`,
        passwordHash: 'hash',
        role: 'STUDENT',
        profile: { create: { firstName: 'Student', lastName: 'Two', displayName: 'Student Two' } },
      },
    }),
  ]);
  createdUserIds.push(inst1.id, inst2.id, stu1.id, stu2.id);

  const [courseA, courseB] = await Promise.all([
    prisma.course.create({
      data: {
        slug: `dm-course-a-${testSuffix}`,
        titleEn: 'DM Course A',
        titleAr: 'دورة أ',
        subtitleEn: 'Sub A',
        subtitleAr: 'فرعي أ',
        descriptionEn: 'Desc A',
        descriptionAr: 'وصف أ',
        instructorId: inst1.id,
        categoryId: cat.id,
        status: 'PUBLISHED',
      },
    }),
    prisma.course.create({
      data: {
        slug: `dm-course-b-${testSuffix}`,
        titleEn: 'DM Course B',
        titleAr: 'دورة ب',
        subtitleEn: 'Sub B',
        subtitleAr: 'فرعي ب',
        descriptionEn: 'Desc B',
        descriptionAr: 'وصف ب',
        instructorId: inst1.id,
        categoryId: cat.id,
        status: 'PUBLISHED',
      },
    }),
  ]);
  createdCourseIds.push(courseA.id, courseB.id);

  await prisma.enrollment.createMany({
    data: [
      { userId: stu1.id, courseId: courseA.id },
      { userId: stu1.id, courseId: courseB.id },
    ],
  });

  // 4. Student enrolled in two courses of inst1 gets ONE single private conversation
  const convA = await findOrCreatePrivateConversation({
    actorId: stu1.id,
    actorRole: 'STUDENT',
    participantId: inst1.id,
    courseId: courseA.id,
  });
  createdConvIds.push(convA.id);

  const convB = await findOrCreatePrivateConversation({
    actorId: stu1.id,
    actorRole: 'STUDENT',
    participantId: inst1.id,
    courseId: courseB.id,
  });
  assert.equal(convA.id, convB.id, 'Shared courses between same instructor & student must reuse 1 conversation');

  // 5. Unauthorized student (stu1 not enrolled with inst2) -> 403
  await assert.rejects(
    () =>
      findOrCreatePrivateConversation({
        actorId: stu1.id,
        actorRole: 'STUDENT',
        participantId: inst2.id,
      }),
    (err: any) => err.statusCode === 403
  );

  // 6. Unauthorized instructor (inst2 has no enrollment from stu1) -> 403
  await assert.rejects(
    () =>
      findOrCreatePrivateConversation({
        actorId: inst2.id,
        actorRole: 'INSTRUCTOR',
        participantId: stu1.id,
      }),
    (err: any) => err.statusCode === 403
  );

  // 7. Non-member user (stu2) cannot access convA -> 403
  await assert.rejects(
    () => assertConversationMember(convA.id, stu2.id),
    (err: any) => err.statusCode === 403
  );

  // 8 & 10. Send two messages from stu1 -> unread count for inst1 is 2, but only 1 unread DIRECT_MESSAGE notification
  await sendPrivateMessage({
    conversationId: convA.id,
    senderId: stu1.id,
    rawBody: 'First question from student',
  });
  await sendPrivateMessage({
    conversationId: convA.id,
    senderId: stu1.id,
    rawBody: 'Second follow-up question from student',
  });

  const unreadBefore = await getUnreadDirectCount(inst1.id);
  assert.equal(unreadBefore, 2);

  const unreadNotifs = await prisma.notification.count({
    where: {
      userId: inst1.id,
      type: 'DIRECT_MESSAGE',
      isRead: false,
      deepLink: { contains: convA.id },
    },
  });
  assert.equal(unreadNotifs, 1, 'Should not create duplicate unread notifications for same conversation');

  // 9. Mark as read clears unread count and sets readAt
  const readRes = await markConversationAsRead(convA.id, inst1.id);
  assert.equal(readRes.markedCount, 2);
  const unreadAfter = await getUnreadDirectCount(inst1.id);
  assert.equal(unreadAfter, 0);

  // 11. Cursor pagination: create 33 more messages (total 35) and verify page size 30 + cursor
  for (let i = 1; i <= 33; i++) {
    await prisma.directMessage.create({
      data: {
        conversationId: convA.id,
        senderId: i % 2 === 0 ? inst1.id : stu1.id,
        body: `Paginated message #${i}`,
        createdAt: new Date(Date.now() + i * 10),
      },
    });
  }

  const page1Desc = await prisma.directMessage.findMany({
    where: { conversationId: convA.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 31,
  });
  assert.equal(page1Desc.length, 31, 'take: 31 detects hasMore when 35 messages exist');
  const nextCursor = page1Desc[29].id;

  const page2Desc = await prisma.directMessage.findMany({
    where: { conversationId: convA.id },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    cursor: { id: nextCursor },
    skip: 1,
    take: 31,
  });
  assert.equal(page2Desc.length, 5, 'Second page returns the remaining 5 oldest messages');
});
