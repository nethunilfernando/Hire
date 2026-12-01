import type {
  AdminDispute,
  AdminStats,
  AdminUser,
  Booking,
  BookingStatus,
  Category,
  Conversation,
  Dashboard,
  Me,
  Message,
  Notification,
  PaymentConfig,
  PortfolioItem,
  Review,
  SearchResult,
  Speciality,
  WorkerProfile,
} from '../types';
import { http, type Session } from './http';

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    http<Session>('/auth/register', { method: 'POST', body }),
  login: (body: { email: string; password: string }) => http<Session>('/auth/login', { method: 'POST', body }),
  logout: () => http<{ ok: true }>('/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) => http<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token: string, password: string) =>
    http<{ message: string }>('/auth/reset-password', { method: 'POST', body: { token, password } }),
  changePassword: (currentPassword: string, newPassword: string) =>
    http<Session>('/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
};

export const userApi = {
  updateMe: (body: { name?: string; phone?: string | null; location?: string | null }) =>
    http<Me>('/users/me', { method: 'PATCH', body }),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append('image', file);
    return http<Me>('/users/me/avatar', { method: 'POST', body: form });
  },
};

export interface SearchParams {
  q?: string;
  category?: string;
  speciality?: string;
  location?: string;
  minRate?: number;
  maxRate?: number;
  minRating?: number;
  sort?: string;
  page?: number;
}

export interface WorkerProfileInput {
  headline: string;
  bio: string;
  categoryId: string;
  specialityIds: string[];
  skills: string[];
  hourlyRate: number | null;
  fixedRateFrom: number | null;
  experienceYears: number;
  location: string;
  availability: string | null;
  isAvailable: boolean;
}

export const workerApi = {
  search: (params: SearchParams) => http<SearchResult>('/workers', { query: { ...params } }),
  get: (id: string) => http<WorkerProfile>(`/workers/${id}`),
  reviews: (id: string) => http<Review[]>(`/workers/${id}/reviews`),
  myProfile: () => http<WorkerProfile | null>('/workers/me/profile'),
  saveMyProfile: (body: WorkerProfileInput) => http<WorkerProfile>('/workers/me/profile', { method: 'PUT', body }),
  addPortfolio: (file: File, title: string, description?: string) => {
    const form = new FormData();
    form.append('image', file);
    form.append('title', title);
    if (description) form.append('description', description);
    return http<PortfolioItem>('/workers/me/portfolio', { method: 'POST', body: form });
  },
  deletePortfolio: (itemId: string) => http<{ ok: true }>(`/workers/me/portfolio/${itemId}`, { method: 'DELETE' }),
};

export const categoryApi = {
  list: () => http<Category[]>('/categories'),
  get: (slug: string) => http<Category>(`/categories/${slug}`),
  create: (body: { name: string; icon?: string; description?: string }) =>
    http<Category>('/categories', { method: 'POST', body }),
  update: (id: string, body: { name?: string; icon?: string; description?: string }) =>
    http<Category>(`/categories/${id}`, { method: 'PATCH', body }),
  remove: (id: string) => http<{ ok: true }>(`/categories/${id}`, { method: 'DELETE' }),
  addSpeciality: (id: string, name: string) =>
    http<Speciality>(`/categories/${id}/specialities`, { method: 'POST', body: { name } }),
  removeSpeciality: (id: string, specialityId: string) =>
    http<{ ok: true }>(`/categories/${id}/specialities/${specialityId}`, { method: 'DELETE' }),
};

export const messageApi = {
  conversations: () => http<Conversation[]>('/conversations'),
  unreadCount: () => http<{ count: number }>('/conversations/unread-count'),
  start: (workerId: string, message?: string) =>
    http<Conversation>('/conversations', { method: 'POST', body: { workerId, message } }),
  messages: (id: string) => http<{ conversation: Conversation; messages: Message[] }>(`/conversations/${id}/messages`),
  send: (id: string, body: string) => http<Message>(`/conversations/${id}/messages`, { method: 'POST', body: { body } }),
};

export type BookingAction = 'accept' | 'decline' | 'cancel' | 'start' | 'complete' | 'confirm';

export const bookingApi = {
  create: (body: { workerId: string; title: string; description: string; agreedPrice: number; scheduledDate?: string | null }) =>
    http<Booking>('/bookings', { method: 'POST', body }),
  list: (as: 'client' | 'worker' | 'all' = 'all', status?: BookingStatus) =>
    http<Booking[]>('/bookings', { query: { as, status } }),
  get: (id: string) => http<Booking>(`/bookings/${id}`),
  action: (id: string, action: BookingAction) => http<Booking>(`/bookings/${id}/${action}`, { method: 'PATCH' }),
  dispute: (id: string, reason: string) => http<Booking>(`/bookings/${id}/dispute`, { method: 'POST', body: { reason } }),
  review: (id: string, rating: number, comment: string) =>
    http<Review>(`/bookings/${id}/review`, { method: 'POST', body: { rating, comment } }),
};

export const paymentApi = {
  config: () => http<PaymentConfig>('/payments/config'),
  checkout: (bookingId: string) =>
    http<{ provider: 'mock' | 'stripe'; url: string | null }>('/payments/checkout', { method: 'POST', body: { bookingId } }),
  confirmMock: (bookingId: string) => http<Booking>(`/payments/mock/${bookingId}/confirm`, { method: 'POST' }),
  sync: (bookingId: string) => http<Booking>(`/payments/sync/${bookingId}`, { method: 'POST' }),
  connectOnboard: () => http<{ url: string }>('/payments/connect/onboard', { method: 'POST' }),
  connectStatus: () => http<{ required: boolean; enabled: boolean }>('/payments/connect/status'),
};

export const notificationApi = {
  list: () => http<{ items: Notification[]; unread: number }>('/notifications'),
  read: (id: string) => http<{ ok: true }>(`/notifications/${id}/read`, { method: 'POST' }),
  readAll: () => http<{ ok: true }>('/notifications/read-all', { method: 'POST' }),
};

export const dashboardApi = {
  get: () => http<Dashboard>('/dashboard'),
};

export const adminApi = {
  stats: () => http<AdminStats>('/admin/stats'),
  users: (q?: string) => http<AdminUser[]>('/admin/users', { query: { q } }),
  updateUser: (id: string, body: { isBanned?: boolean; role?: 'USER' | 'ADMIN' }) =>
    http<{ id: string }>(`/admin/users/${id}`, { method: 'PATCH', body }),
  verifyWorker: (profileId: string, isVerified: boolean) =>
    http<{ id: string }>(`/admin/workers/${profileId}/verify`, { method: 'PATCH', body: { isVerified } }),
  bookings: (status?: BookingStatus) => http<Booking[]>('/admin/bookings', { query: { status } }),
  disputes: () => http<AdminDispute[]>('/admin/disputes'),
  resolveDispute: (id: string, outcome: 'refund' | 'release', resolution: string) =>
    http<{ id: string }>(`/admin/disputes/${id}/resolve`, { method: 'POST', body: { outcome, resolution } }),
};
