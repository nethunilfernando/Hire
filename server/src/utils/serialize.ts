import type { User } from '@prisma/client';

/** Fields of a user that are safe to send to the browser. */
export const publicUserSelect = {
  id: true,
  name: true,
  avatarUrl: true,
  location: true,
  createdAt: true,
} as const;

export function toMe(user: User & { workerProfile?: { id: string } | null }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    location: user.location,
    workerProfileId: user.workerProfile?.id ?? null,
    createdAt: user.createdAt,
  };
}
