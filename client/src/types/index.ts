// Shapes of the data returned by the Hire API. Money is always in minor units (cents).

export type Role = 'USER' | 'ADMIN';

export type BookingStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'CANCELLED'
  | 'PAID'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'RELEASED'
  | 'REFUNDED';

export type PaymentStatus = 'PENDING' | 'HELD' | 'RELEASED' | 'REFUNDED' | 'FAILED';

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl: string | null;
  phone: string | null;
  location: string | null;
  workerProfileId: string | null;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  avatarUrl: string | null;
  location?: string | null;
  createdAt?: string;
}

export interface Speciality {
  id: string;
  name: string;
  categoryId?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  description: string | null;
  specialities: Speciality[];
  _count: { workers: number };
}

export interface WorkerCard {
  id: string;
  headline: string;
  location: string;
  hourlyRate: number | null;
  fixedRateFrom: number | null;
  experienceYears: number;
  ratingAvg: number;
  ratingCount: number;
  isVerified: boolean;
  isAvailable: boolean;
  user: PublicUser;
  category: Pick<Category, 'id' | 'name' | 'slug' | 'icon'>;
  specialities: Speciality[];
}

export interface PortfolioItem {
  id: string;
  title: string;
  description: string | null;
  imageUrl: string;
}

export interface WorkerProfile extends Omit<WorkerCard, 'category'> {
  userId: string;
  bio: string;
  availability: string | null;
  skills: string[];
  categoryId: string;
  category: Category;
  portfolio: PortfolioItem[];
  payoutsEnabled: boolean;
  hasPayoutAccount: boolean;
  completedJobs?: number;
  payoutsRequired?: boolean;
}

export interface SearchResult {
  items: WorkerCard[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorId: string;
  targetId: string;
  author?: PublicUser;
  booking?: { title: string };
}

export interface Payment {
  id: string;
  amount: number;
  platformFee: number;
  currency: string;
  provider: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface Dispute {
  id: string;
  bookingId: string;
  openedById: string;
  reason: string;
  status: 'OPEN' | 'RESOLVED_REFUND' | 'RESOLVED_RELEASE';
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface Booking {
  id: string;
  clientId: string;
  workerId: string;
  client: PublicUser;
  worker: PublicUser & { workerProfile: { id: string; headline: string } | null };
  title: string;
  description: string;
  agreedPrice: number;
  currency: string;
  scheduledDate: string | null;
  status: BookingStatus;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  payment: Payment | null;
  dispute: Dispute | null;
  reviews: Review[];
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  clientId: string;
  workerId: string;
  client: PublicUser;
  worker: PublicUser & { workerProfile: { id: string; headline: string } | null };
  lastMessageAt: string;
  lastMessage?: Message | null;
  unread?: number;
}

export interface Notification {
  id: string;
  message: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface PaymentConfig {
  provider: 'mock' | 'stripe';
  currency: string;
  platformFeePercent: number;
}

export interface Dashboard {
  client: { counts: Partial<Record<BookingStatus, number>>; recent: Booking[]; spent: number };
  worker: null | {
    profile: { id: string; ratingAvg: number; ratingCount: number; isAvailable: boolean; isVerified: boolean };
    counts: Partial<Record<BookingStatus, number>>;
    recent: Booking[];
    earned: number;
    pending: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isBanned: boolean;
  createdAt: string;
  workerProfile: { id: string; isVerified: boolean; headline: string } | null;
}

export interface AdminStats {
  users: number;
  workers: number;
  bookings: number;
  openDisputes: number;
  revenue: number;
  volume: number;
}

export interface AdminDispute extends Dispute {
  booking: Booking;
  openedBy: { id: string; name: string };
}
