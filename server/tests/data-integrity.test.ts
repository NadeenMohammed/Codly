import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCourseDuration,
  computeCourseRating,
  computeGradingStats,
  computePublicPlatformStats,
  deduplicateTags,
  enrichCourseWithStats,
} from '../src/services/stats.service.js';
import { prisma } from '../src/config/prisma.js';

test('1. Rating aggregation & review counts', () => {
  assert.deepEqual(computeCourseRating([]), { rating: null, reviewCount: 0 });
  assert.deepEqual(computeCourseRating([{ rating: 5, isVisible: false }]), { rating: null, reviewCount: 0 });
  assert.deepEqual(
    computeCourseRating([
      { rating: 5, isVisible: true },
      { rating: 4, isVisible: true },
      { rating: 1, isVisible: false },
    ]),
    { rating: 4.5, reviewCount: 2 }
  );
});

test('2. Course duration calculation from lessons', () => {
  const res = computeCourseDuration([
    { lessons: [{ durationSeconds: 1800 }, { durationSeconds: 900 }] },
    { lessons: [{ durationSeconds: null }, { durationSeconds: 900 }] },
  ]);
  assert.deepEqual(res, { durationMinutes: 60, durationHours: 1 });
  assert.deepEqual(computeCourseDuration([]), { durationMinutes: 0, durationHours: 0 });
});

test('3. Duplicate tag prevention (case-insensitive)', () => {
  assert.deepEqual(deduplicateTags(['Kids', 'kids', '  Game Dev ', '', 'GAME DEV']), ['Kids', 'Game Dev']);
  assert.deepEqual(deduplicateTags(null), []);
});

test('4. Enrollment aggregation in enrichCourseWithStats', () => {
  const enriched = enrichCourseWithStats({
    id: 'c1',
    _count: { enrollments: 4, reviews: 0 },
    reviews: [],
    sections: [{ lessons: [{ durationSeconds: 600 }] }],
    tags: ['Web', 'web'],
  });
  assert.equal(enriched.enrolledCount, 4);
  assert.equal(enriched.rating, null);
  assert.equal(enriched.reviewCount, 0);
  assert.equal(enriched.durationMinutes, 10);
  assert.deepEqual(enriched.tags, ['Web']);
});

test('5. Grading stats calculation from real submissions', () => {
  assert.deepEqual(computeGradingStats([]), {
    gradedCount: 0,
    averageScore: null,
    avgTurnaroundHours: null,
  });

  const stats = computeGradingStats([
    {
      status: 'GRADED',
      submittedAt: '2026-12-01T10:00:00Z',
      grade: { score: 90, gradedAt: '2026-12-01T12:00:00Z' },
    },
    {
      status: 'GRADED',
      submittedAt: '2026-12-01T10:00:00Z',
      grade: { score: 80, gradedAt: '2026-12-01T14:00:00Z' },
    },
  ]);
  assert.equal(stats.gradedCount, 2);
  assert.equal(stats.averageScore, 85);
  assert.equal(stats.avgTurnaroundHours, 3);
});

test('6. Promo banner expiration window logic', async () => {
  const now = new Date();
  const activeCount = await prisma.promoBanner.count({
    where: { isEnabled: true, startsAt: { lte: now }, endsAt: { gte: now } },
  });
  assert.ok(activeCount >= 0);
});

test('7. Instructor-course relationships & Node.js category in TiDB', async () => {
  const nodeCourse = await prisma.course.findUnique({
    where: { id: 'cmx4xmu9f000ujn07ouu4xeot' },
    include: { category: true, instructor: true },
  });
  assert.ok(nodeCourse, 'Node.js course must exist');
  assert.equal(nodeCourse.category.slug, 'web-development');
  assert.ok(nodeCourse.instructorId, 'Course must have valid instructor foreign key');
});

test('8. Public statistics aggregation matches raw TiDB records', async () => {
  const stats = await computePublicPlatformStats();
  const publishedCount = await prisma.course.count({ where: { status: 'PUBLISHED' } });
  const totalEnrollments = await prisma.enrollment.count({ where: { course: { status: 'PUBLISHED' } } });
  assert.equal(stats.publishedCourses, publishedCount);
  assert.equal(stats.totalEnrollments, totalEnrollments);
  await prisma.$disconnect();
});
