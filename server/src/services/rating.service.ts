import { prisma } from '../config/db.js';

/** Recalculate a worker's average rating from the reviews they received. */
export async function refreshWorkerRating(userId: string) {
  const stats = await prisma.review.aggregate({
    where: { targetId: userId },
    _avg: { rating: true },
    _count: true,
  });
  await prisma.workerProfile.updateMany({
    where: { userId },
    data: { ratingAvg: stats._avg.rating ?? 0, ratingCount: stats._count },
  });
}
