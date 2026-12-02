import { prisma } from '../config/prisma.js';

export function computeCourseRating(reviews: Array<{ rating: number; isVisible?: boolean }>): {
  rating: number | null;
  reviewCount: number;
} {
  const visible = reviews.filter((r) => r.isVisible !== false && Number.isFinite(r.rating));
  if (visible.length === 0) {
    return { rating: null, reviewCount: 0 };
  }
  const sum = visible.reduce((acc, r) => acc + Number(r.rating), 0);
  return {
    rating: Math.round((sum / visible.length) * 10) / 10,
    reviewCount: visible.length,
  };
}

export function computeCourseDuration(
  sections: Array<{ lessons?: Array<{ durationSeconds?: number | null }> }>
): { durationMinutes: number; durationHours: number } {
  const totalSeconds = (sections || []).reduce((secSum, sec) => {
    const lessons = Array.isArray(sec.lessons) ? sec.lessons : [];
    return (
      secSum +
      lessons.reduce((lSum, l) => {
        const secs = typeof l.durationSeconds === 'number' && l.durationSeconds > 0 ? l.durationSeconds : 0;
        return lSum + secs;
      }, 0)
    );
  }, 0);

  return {
    durationMinutes: Math.round(totalSeconds / 60),
    durationHours: Math.round((totalSeconds / 3600) * 10) / 10,
  };
}

export function deduplicateTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function computeGradingStats(
  submissions: Array<{
    status: string;
    submittedAt: Date | string;
    grade?: { score: number; gradedAt: Date | string } | null;
  }>
): { gradedCount: number; averageScore: number | null; avgTurnaroundHours: number | null } {
  const graded = submissions.filter((s) => s.status === 'GRADED' && s.grade);
  if (graded.length === 0) {
    return { gradedCount: 0, averageScore: null, avgTurnaroundHours: null };
  }

  const scoreSum = graded.reduce((acc, s) => acc + Number(s.grade!.score || 0), 0);
  const turnaroundHoursList = graded
    .map((s) => {
      const subTime = new Date(s.submittedAt).getTime();
      const gradeTime = new Date(s.grade!.gradedAt).getTime();
      if (!Number.isFinite(subTime) || !Number.isFinite(gradeTime)) return null;
      return Math.max(0, (gradeTime - subTime) / 3600000);
    })
    .filter((v): v is number => v !== null);

  const avgTurnaroundHours =
    turnaroundHoursList.length > 0
      ? Math.round((turnaroundHoursList.reduce((a, b) => a + b, 0) / turnaroundHoursList.length) * 10) / 10
      : null;

  return {
    gradedCount: graded.length,
    averageScore: Math.round((scoreSum / graded.length) * 10) / 10,
    avgTurnaroundHours,
  };
}

export function enrichCourseWithStats<T extends Record<string, any>>(course: T) {
  const reviews = Array.isArray(course.reviews) ? course.reviews : [];
  const { rating, reviewCount } = computeCourseRating(reviews);
  const { durationMinutes, durationHours } = computeCourseDuration(course.sections || []);
  const enrolledCount =
    typeof course._count?.enrollments === 'number'
      ? course._count.enrollments
      : Array.isArray(course.enrollments)
        ? course.enrollments.length
        : 0;

  return {
    ...course,
    rating,
    reviewCount: typeof course._count?.reviews === 'number' && reviews.length === 0 ? course._count.reviews : reviewCount,
    enrolledCount,
    durationMinutes,
    durationHours,
    tags: deduplicateTags(course.tags),
  };
}

export async function getActivePromoBanner(now = new Date(), userId?: string) {
  const banner = await prisma.promoBanner.findFirst({
    where: {
      isEnabled: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
      ...(userId
        ? {
            dismissals: {
              none: { userId },
            },
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
  return banner;
}

export async function computePublicPlatformStats() {
  const [
    publishedCoursesCount,
    enrollments,
    codingLabsCount,
    visibleReviews,
    categoriesCount,
  ] = await Promise.all([
    prisma.course.count({ where: { status: 'PUBLISHED' } }),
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
    prisma.category.count(),
  ]);

  const activeLearners = new Set(enrollments.map((e) => e.userId)).size;
  const totalEnrollments = enrollments.length;
  const avgCompletionRate =
    enrollments.length > 0
      ? Math.round((enrollments.reduce((acc, e) => acc + Number(e.progressPct || 0), 0) / enrollments.length) * 10) / 10
      : 0;

  const { rating: avgRating, reviewCount: totalReviews } = computeCourseRating(visibleReviews);

  return {
    students: activeLearners,
    activeLearners,
    totalEnrollments,
    courses: publishedCoursesCount,
    publishedCourses: publishedCoursesCount,
    categoriesCount,
    codingLabsCount,
    completionRate: avgCompletionRate,
    avgRating,
    totalReviews,
  };
}
