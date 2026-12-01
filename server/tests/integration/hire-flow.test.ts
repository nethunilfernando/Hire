import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { prisma } from '../../src/config/db.js';

const app = createApp();
const api = () => request(app);

async function register(name: string, email: string) {
  const res = await api().post('/api/auth/register').send({ name, email, password: 'Password123!' });
  expect(res.status).toBe(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

let client: { token: string; id: string };
let worker: { token: string; id: string };
let admin: { token: string; id: string };
let stranger: { token: string; id: string };
let workerProfileId: string;

beforeAll(async () => {
  const category = await prisma.category.create({
    data: { name: 'Home Services', slug: 'home-services', specialities: { create: [{ name: 'Plumbing' }] } },
  });
  client = await register('Client', 'client@test.local');
  worker = await register('Worker', 'worker@test.local');
  stranger = await register('Stranger', 'stranger@test.local');
  admin = await register('Admin', 'admin@test.local');
  await prisma.user.update({ where: { id: admin.id }, data: { role: 'ADMIN' } });
  const login = await api().post('/api/auth/login').send({ email: 'admin@test.local', password: 'Password123!' });
  admin.token = login.body.accessToken;

  const speciality = await prisma.speciality.findFirstOrThrow({ where: { categoryId: category.id } });
  const res = await api()
    .put('/api/workers/me/profile')
    .set(auth(worker.token))
    .send({
      headline: 'Experienced plumber',
      bio: 'I fix leaks and install bathrooms across the city.',
      categoryId: category.id,
      specialityIds: [speciality.id],
      skills: ['Leaks', 'Boilers'],
      hourlyRate: 2500,
      location: 'Colombo',
    });
  expect(res.status).toBe(200);
  workerProfileId = res.body.id;
});

afterAll(() => prisma.$disconnect());

async function bookAndPay(title: string) {
  const created = await api()
    .post('/api/bookings')
    .set(auth(client.token))
    .send({ workerId: worker.id, title, description: 'Kitchen sink is leaking badly', agreedPrice: 10000 });
  expect(created.status).toBe(201);
  const id = created.body.id as string;

  expect((await api().patch(`/api/bookings/${id}/accept`).set(auth(client.token))).status).toBe(403);
  expect((await api().patch(`/api/bookings/${id}/accept`).set(auth(worker.token))).body.status).toBe('ACCEPTED');

  const checkout = await api().post('/api/payments/checkout').set(auth(client.token)).send({ bookingId: id });
  expect(checkout.body.provider).toBe('mock');
  const paid = await api().post(`/api/payments/mock/${id}/confirm`).set(auth(client.token));
  expect(paid.body.status).toBe('PAID');
  expect(paid.body.payment.status).toBe('HELD');
  return id;
}

describe('hire flow', () => {
  it('finds the worker by search and category', async () => {
    const byText = await api().get('/api/workers?q=plumb');
    expect(byText.body.total).toBe(1);
    expect(byText.body.items[0].specialities[0].name).toBe('Plumbing');
    const byCategory = await api().get('/api/workers?category=home-services&maxRate=3000');
    expect(byCategory.body.total).toBe(1);
    expect((await api().get('/api/workers?maxRate=1000')).body.total).toBe(0);
    const profile = await api().get(`/api/workers/${workerProfileId}`);
    expect(profile.body.skills).toEqual(['Leaks', 'Boilers']);
    expect(profile.body.payoutAccountId).toBeUndefined();
  });

  it('lets the client message the worker', async () => {
    const convo = await api()
      .post('/api/conversations')
      .set(auth(client.token))
      .send({ workerId: worker.id, message: 'Hi, are you free on Monday?' });
    expect(convo.status).toBe(201);
    expect((await api().get('/api/conversations/unread-count').set(auth(worker.token))).body.count).toBe(1);
    const thread = await api().get(`/api/conversations/${convo.body.id}/messages`).set(auth(worker.token));
    expect(thread.body.messages).toHaveLength(1);
    expect((await api().get('/api/conversations/unread-count').set(auth(worker.token))).body.count).toBe(0);
    expect((await api().get(`/api/conversations/${convo.body.id}/messages`).set(auth(stranger.token))).status).toBe(404);
  });

  it('runs book → pay → complete → confirm → release → review', async () => {
    const id = await bookAndPay('Fix kitchen sink');
    expect((await api().get(`/api/bookings/${id}`).set(auth(stranger.token))).status).toBe(404);

    expect((await api().patch(`/api/bookings/${id}/start`).set(auth(worker.token))).body.status).toBe('IN_PROGRESS');
    expect((await api().patch(`/api/bookings/${id}/complete`).set(auth(worker.token))).body.status).toBe('COMPLETED');
    const released = await api().patch(`/api/bookings/${id}/confirm`).set(auth(client.token));
    expect(released.body.status).toBe('RELEASED');
    expect(released.body.payment.status).toBe('RELEASED');

    const review = await api().post(`/api/bookings/${id}/review`).set(auth(client.token)).send({ rating: 5, comment: 'Great work' });
    expect(review.status).toBe(201);
    expect((await api().post(`/api/bookings/${id}/review`).set(auth(client.token)).send({ rating: 1, comment: 'again' })).status).toBe(409);
    expect((await api().post(`/api/bookings/${id}/review`).set(auth(worker.token)).send({ rating: 4, comment: 'Nice client' })).status).toBe(201);

    const profile = await api().get(`/api/workers/${workerProfileId}`);
    expect(profile.body.ratingAvg).toBe(5);
    expect(profile.body.completedJobs).toBe(1);

    const dashboard = await api().get('/api/dashboard').set(auth(worker.token));
    expect(dashboard.body.worker.earned).toBe(9000); // 10% platform fee
  });

  it('refunds the client when an admin resolves a dispute in their favour', async () => {
    const id = await bookAndPay('Install boiler');
    const disputed = await api().post(`/api/bookings/${id}/dispute`).set(auth(client.token)).send({ reason: 'The worker never showed up' });
    expect(disputed.body.status).toBe('DISPUTED');

    const disputes = await api().get('/api/admin/disputes').set(auth(admin.token));
    expect((await api().get('/api/admin/disputes').set(auth(client.token))).status).toBe(403);
    const dispute = disputes.body.find((d: { bookingId: string }) => d.bookingId === id);
    const resolved = await api()
      .post(`/api/admin/disputes/${dispute.id}/resolve`)
      .set(auth(admin.token))
      .send({ outcome: 'refund', resolution: 'Worker did not attend' });
    expect(resolved.body.status).toBe('RESOLVED_REFUND');

    const booking = await api().get(`/api/bookings/${id}`).set(auth(client.token));
    expect(booking.body.status).toBe('REFUNDED');
    expect(booking.body.payment.status).toBe('REFUNDED');
  });

  it('only lets a booking change status from the right state', async () => {
    const created = await api()
      .post('/api/bookings')
      .set(auth(client.token))
      .send({ workerId: worker.id, title: 'Paint fence', description: 'Paint the garden fence white', agreedPrice: 5000 });
    const id = created.body.id;
    expect((await api().patch(`/api/bookings/${id}/complete`).set(auth(worker.token))).status).toBe(409);
    expect((await api().post('/api/payments/checkout').set(auth(client.token)).send({ bookingId: id })).status).toBe(400);
    expect((await api().patch(`/api/bookings/${id}/cancel`).set(auth(client.token))).body.status).toBe('CANCELLED');
    expect((await api().patch(`/api/bookings/${id}/accept`).set(auth(worker.token))).status).toBe(409);
  });

  it('refreshes sessions from the cookie and rejects bad logins', async () => {
    const login = await api().post('/api/auth/login').send({ email: 'client@test.local', password: 'Password123!' });
    const cookie = login.headers['set-cookie'];
    const refreshed = await api().post('/api/auth/refresh').set('Cookie', cookie);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.user.email).toBe('client@test.local');
    expect((await api().post('/api/auth/login').send({ email: 'client@test.local', password: 'wrong-password' })).status).toBe(401);
    expect((await api().get('/api/auth/me')).status).toBe(401);
  });
});
