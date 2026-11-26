import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import request from 'supertest';
import webpush from 'web-push';
import { e2eMongoUri } from './support/e2e-mongo-uri';

/**
 * PWA — Web Push reminders: the PWA registers its browser subscription, and
 * `POST /api/push/dispatch` (every minute, from the server's own timer or an
 * external cron) sends each due habit / weigh-in / meal reminder once.
 */

interface Sent {
  endpoint: string;
  payload: { title: string; body: string; url: string; tag: string };
}

const sent: Sent[] = [];
let failWith: number | null = null;
const fakeSender = {
  send: jest.fn(async (subscription: { endpoint: string }, payload: string) => {
    if (failWith) {
      const status = failWith;
      throw Object.assign(new Error('push failed'), { statusCode: status });
    }
    sent.push({ endpoint: subscription.endpoint, payload: JSON.parse(payload) });
  }),
};

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** A habit time whose reminder (10 minutes before) is this very minute. */
const dueNow = () => new Date(Date.now() + 10 * 60_000);

const subscription = (n: number, extra: Record<string, unknown> = {}) => ({
  endpoint: `https://push.example.com/send/${n}`,
  keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' },
  ...extra,
});

describe('Push reminders (e2e)', () => {
  let app: INestApplication;
  let connection: Connection;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.MONGODB_URI = e2eMongoUri('thryve_test_push');
    const keys = webpush.generateVAPIDKeys();
    process.env.VAPID_PUBLIC_KEY = keys.publicKey;
    process.env.VAPID_PRIVATE_KEY = keys.privateKey;
    process.env.VAPID_SUBJECT = 'mailto:owner@example.com';

    const { AppModule } = await import('../src/app.module');
    const { configureApp } = await import('../src/core/bootstrap');
    const { PUSH_SENDER } = await import('../src/modules/push/push-sender');

    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PUSH_SENDER)
      .useValue(fakeSender)
      .compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    connection = app.get<Connection>(getConnectionToken());
    await connection.asPromise();
  }, 30000);

  afterAll(async () => {
    await app.close();
    delete process.env.MONGODB_URI;
    delete process.env.VAPID_PUBLIC_KEY;
    delete process.env.VAPID_PRIVATE_KEY;
    delete process.env.VAPID_SUBJECT;
  });

  afterEach(async () => {
    sent.length = 0;
    failWith = null;
    for (const name of ['push_subscriptions', 'push_sent', 'push_state', 'habits', 'habit_completions', 'goals', 'diet_plans']) {
      await connection.collection(name).deleteMany({});
    }
  });

  const server = () => request(app.getHttpServer());
  const subscribe = (body: Record<string, unknown>) => server().post('/api/push/subscriptions').send(body);
  const dispatch = async () => (await server().post('/api/push/dispatch').expect(200)).body.data as { sent: number };
  const createHabit = async (overrides: Record<string, unknown> = {}) => {
    const time = dueNow();
    const res = await server()
      .post('/api/habits')
      .send({ name: 'Water', icon: 'waterDrop', repeat: 'daily', timeOfDay: hhmm(time), remindersEnabled: true, remindBeforeMinutes: 10, ...overrides })
      .expect(201);
    return res.body.data as { id: string; timeOfDay: string };
  };

  it('GET /api/push/vapid-public-key returns the server key', async () => {
    const res = await server().get('/api/push/vapid-public-key').expect(200);
    expect(res.body.data.publicKey).toBe(process.env.VAPID_PUBLIC_KEY);
  });

  it('POST /api/push/subscriptions saves a subscription with its preferences, once per endpoint', async () => {
    const res = await subscribe(subscription(1)).expect(201);
    expect(res.body.data).toEqual({ endpoint: subscription(1).endpoint, mealReminders: false, weighInReminders: true });
    const again = await subscribe(subscription(1, { mealReminders: true, weighInReminders: false })).expect(201);
    expect(again.body.data).toEqual({ endpoint: subscription(1).endpoint, mealReminders: true, weighInReminders: false });
    expect(await connection.collection('push_subscriptions').countDocuments()).toBe(1);
  });

  it('rejects a subscription without keys or with a non-https endpoint', async () => {
    await subscribe({ endpoint: 'https://push.example.com/x' }).expect(400);
    await subscribe({ ...subscription(1), endpoint: 'http://push.example.com/x' }).expect(400);
  });

  it('dispatch sends a due habit reminder once, to every subscription', async () => {
    await subscribe(subscription(1)).expect(201);
    await subscribe(subscription(2)).expect(201);
    const habit = await createHabit();

    expect(await dispatch()).toEqual({ sent: 2 });
    expect(sent.map((s) => s.endpoint).sort()).toEqual([subscription(1).endpoint, subscription(2).endpoint]);
    expect(sent[0].payload).toEqual({ title: 'Water', body: `Coming up at ${habit.timeOfDay}`, url: '/habits', tag: `habit:${habit.id}:${ymd(dueNow())}` });

    expect(await dispatch()).toEqual({ sent: 0 });
  });

  it('dispatch skips a habit already done today', async () => {
    await subscribe(subscription(1)).expect(201);
    const habit = await createHabit();
    await server().post(`/api/habits/${habit.id}/completions/${ymd(dueNow())}`).expect(201);
    expect(await dispatch()).toEqual({ sent: 0 });
  });

  it('dispatch removes a subscription the push service says is gone', async () => {
    await subscribe(subscription(1)).expect(201);
    await createHabit();
    failWith = 410;
    expect(await dispatch()).toEqual({ sent: 0 });
    expect(await connection.collection('push_subscriptions').countDocuments()).toBe(0);
  });

  it('DELETE /api/push/subscriptions removes a subscription', async () => {
    await subscribe(subscription(1)).expect(201);
    await server().delete('/api/push/subscriptions').send({ endpoint: subscription(1).endpoint }).expect(204);
    expect(await connection.collection('push_subscriptions').countDocuments()).toBe(0);
  });

  it('POST /api/push/test sends a test notification to every subscription', async () => {
    await subscribe(subscription(1)).expect(201);
    const res = await server().post('/api/push/test').expect(200);
    expect(res.body.data).toEqual({ sent: 1 });
    expect(sent[0].payload.title).toBe('Thryve');
  });
});
