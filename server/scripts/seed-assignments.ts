import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
  const course = await prisma.course.findFirst({ where: { slug: 'full-stack-typescript-mastery' } });
  const student = await prisma.user.findFirst({ where: { email: 'student@codly.io' } });
  const instructor = await prisma.user.findFirst({ where: { email: 'instructor@codly.io' } });

  if (!course || !student || !instructor) {
    console.log('Course or user not found');
    return;
  }

  // Ensure course is assigned to instructor
  await prisma.course.update({
    where: { id: course.id },
    data: { instructorId: instructor.id },
  });

  let a1 = await prisma.assignment.findFirst({
    where: { courseId: course.id, titleEn: 'SaaS Capstone: Build Type-Safe REST API & Prisma Schema' },
  });
  if (!a1) {
    a1 = await prisma.assignment.create({
      data: {
        courseId: course.id,
        titleEn: 'SaaS Capstone: Build Type-Safe REST API & Prisma Schema',
        titleAr: 'مشروع SaaS النهائي: بناء واجهة REST آمنة ومخطط Prisma',
        instructions: 'Deliver a production-ready Express API with Prisma migrations, Zod validation, and complete test coverage.',
        maxScore: 100,
        dueDate: new Date(Date.now() + 5 * 86400000),
      },
    });
  }

  let a2 = await prisma.assignment.findFirst({
    where: { courseId: course.id, titleEn: 'Milestone 2: JWT Refresh Authentication & Role Guards' },
  });
  if (!a2) {
    a2 = await prisma.assignment.create({
      data: {
        courseId: course.id,
        titleEn: 'Milestone 2: JWT Refresh Authentication & Role Guards',
        titleAr: 'المرحلة 2: مصادقة JWT وحماية الصلاحيات',
        instructions: 'Implement token refresh rotation and role-based guards for Students, Instructors, and Admins.',
        maxScore: 100,
        dueDate: new Date(Date.now() + 3 * 86400000),
      },
    });
  }

  const existing1 = await prisma.submission.findFirst({ where: { assignmentId: a1.id, userId: student.id } });
  if (existing1) {
    await prisma.submission.update({
      where: { id: existing1.id },
      data: {
        status: 'SUBMITTED',
        repoOrLinkUrl: 'https://github.com/ziad-mahmoud/codly-saas-capstone',
        notes: 'Implemented the entire Prisma schema with relations and strict Zod validation endpoints. Unit tests passing at 100%.',
      },
    });
  } else {
    await prisma.submission.create({
      data: {
        assignmentId: a1.id,
        userId: student.id,
        status: 'SUBMITTED',
        repoOrLinkUrl: 'https://github.com/ziad-mahmoud/codly-saas-capstone',
        notes: 'Implemented the entire Prisma schema with relations and strict Zod validation endpoints. Unit tests passing at 100%.',
        submittedAt: new Date(Date.now() - 2 * 3600000),
      },
    });
  }

  const existing2 = await prisma.submission.findFirst({ where: { assignmentId: a2.id, userId: student.id } });
  if (existing2) {
    await prisma.submission.update({
      where: { id: existing2.id },
      data: {
        status: 'SUBMITTED',
        repoOrLinkUrl: 'https://github.com/ziad-mahmoud/codly-jwt-auth',
        notes: 'Implemented refresh token rotation and RBAC middleware. Added cookie-based session handling.',
      },
    });
  } else {
    await prisma.submission.create({
      data: {
        assignmentId: a2.id,
        userId: student.id,
        status: 'SUBMITTED',
        repoOrLinkUrl: 'https://github.com/ziad-mahmoud/codly-jwt-auth',
        notes: 'Implemented refresh token rotation and RBAC middleware. Added cookie-based session handling.',
        submittedAt: new Date(Date.now() - 5 * 3600000),
      },
    });
  }

  console.log('Seeded assignments and student submissions successfully.');
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
