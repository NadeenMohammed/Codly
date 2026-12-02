import { createRequire } from 'module';
import path from 'path';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const [
    publishedCourses,
    enrollments,
    codingLabs,
    visibleReviews,
    nodeCourse,
  ] = await Promise.all([
    prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        category: true,
        instructor: { select: { id: true, email: true } },
        sections: { include: { lessons: { select: { durationSeconds: true } } } },
        reviews: { where: { isVisible: true }, select: { rating: true } },
        _count: { select: { enrollments: true, reviews: true } },
      },
    }),
    prisma.enrollment.findMany({
      where: { course: { status: 'PUBLISHED' } },
      select: { userId: true, progressPct: true },
    }),
    prisma.lesson.count({
      where: { type: 'CODING', section: { course: { status: 'PUBLISHED' } } },
    }),
    prisma.review.findMany({
      where: { isVisible: true, course: { status: 'PUBLISHED' } },
      select: { rating: true },
    }),
    prisma.course.findUnique({
      where: { id: 'cmx4xmu9f000ujn07ouu4xeot' },
      include: { category: true },
    }),
  ]);

  const expected = {
    publishedCourses: publishedCourses.length,
    activeLearners: new Set(enrollments.map((e) => e.userId)).size,
    totalEnrollments: enrollments.length,
    codingLabsCount: codingLabs,
    completionRate:
      enrollments.length > 0
        ? Math.round((enrollments.reduce((s, e) => s + Number(e.progressPct || 0), 0) / enrollments.length) * 10) / 10
        : 0,
    totalReviews: visibleReviews.length,
    avgRating:
      visibleReviews.length > 0
        ? Math.round((visibleReviews.reduce((s, r) => s + Number(r.rating), 0) / visibleReviews.length) * 10) / 10
        : null,
  };

  const mismatches = [];

  if (!nodeCourse || nodeCourse.category?.slug !== 'web-development') {
    mismatches.push(`Node.js category mismatch: expected web-development, got ${nodeCourse?.category?.slug}`);
  }

  for (const c of publishedCourses) {
    if (!c.instructor?.id) {
      mismatches.push(`Course ${c.slug} missing instructor relation`);
    }
    const totalSec = c.sections.flatMap((s) => s.lessons).reduce((a, l) => a + (l.durationSeconds || 0), 0);
    if (totalSec < 0) {
      mismatches.push(`Course ${c.slug} has negative duration`);
    }
    if (Array.isArray(c.tags)) {
      const lower = c.tags.map((t) => String(t).trim().toLowerCase());
      if (new Set(lower).size !== lower.length) {
        mismatches.push(`Course ${c.slug} has duplicate tags: ${JSON.stringify(c.tags)}`);
      }
    }
  }

  // Compare against running local API if available
  const apiUrl = process.env.VERIFY_API_URL || 'http://localhost:4000/api/v1/public/home';
  let apiChecked = false;
  try {
    const res = await fetch(apiUrl);
    if (res.ok) {
      apiChecked = true;
      const body = await res.json();
      const apiStats = body.stats || {};
      for (const key of ['publishedCourses', 'activeLearners', 'totalEnrollments', 'codingLabsCount', 'completionRate', 'totalReviews', 'avgRating']) {
        if (apiStats[key] !== expected[key]) {
          mismatches.push(`API mismatch on stats.${key}: expected ${expected[key]}, got ${apiStats[key]}`);
        }
      }
    }
  } catch {
    // If local server isn't running, still report DB checks
  }

  console.log(JSON.stringify({ expected, apiChecked, mismatches }, null, 2));
  if (mismatches.length > 0) {
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
