import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Curated Unsplash tech & coding course cover photos (1200px wide)
const CATEGORY_IMAGES = {
  'web-development': [
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=1200&q=80',
  ],
  'data-ai': [
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
  ],
  'cloud-devops': [
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
  ],
  'ui-ux-design': [
    'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=1200&q=80',
  ],
  'mobile-development': [
    'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=1200&q=80',
  ],
  cybersecurity: [
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=1200&q=80',
  ],
  'kids-coding': [
    'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
  ],
};

const SLUG_OVERRIDES = {
  'python-data-science-ai-bootcamp': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
  'react-nextjs-fullstack-apps': 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
  'docker-kubernetes-devops-lab': 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
  'ui-ux-design-systems-figma': 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=1200&q=80',
};

async function isReachableImage(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const courses = await prisma.course.findMany({
    include: { category: { select: { slug: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const catCursor = {};
  const results = [];

  for (const c of courses) {
    const catSlug = c.category?.slug || 'web-development';
    const pool = CATEGORY_IMAGES[catSlug] || CATEGORY_IMAGES['web-development'];
    const idx = catCursor[catSlug] || 0;
    catCursor[catSlug] = idx + 1;

    let chosenUrl = SLUG_OVERRIDES[c.slug] || pool[idx % pool.length];
    const ok = await isReachableImage(chosenUrl);
    if (!ok) {
      chosenUrl = CATEGORY_IMAGES['web-development'][0];
    }

    await prisma.course.update({
      where: { id: c.id },
      data: { thumbnailUrl: chosenUrl },
    });

    results.push({
      id: c.id,
      slug: c.slug,
      titleEn: c.titleEn,
      category: catSlug,
      thumbnailUrl: chosenUrl,
      verifiedHttp200: ok,
    });
  }

  console.log(JSON.stringify({ updatedCount: results.length, courses: results }, null, 2));
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
