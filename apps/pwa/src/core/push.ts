import { pushApi, type PushSubscriptionView } from '@/core/api/endpoints';

// Web Push for this device: the service worker shows what the backend sends.
// On an iPhone this only works once the app is added to the Home Screen
// (iOS 16.4+), and the permission prompt must come from a tap.

export type PushStatus =
  | 'unsupported' // no service worker / Push API in this browser
  | 'needs-install' // iPhone Safari tab: add to Home Screen first
  | 'not-configured' // the backend has no VAPID keys
  | 'default' // not asked yet
  | 'denied'
  | 'subscribed'
  | 'granted'; // allowed, but this device isn't subscribed

export function isIos(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function supported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function pushStatus(): Promise<PushStatus> {
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'default') return 'default';
  return (await currentSubscription()) ? 'subscribed' : 'granted';
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) out[i] = raw.charCodeAt(i);
  return out;
}

function toBody(subscription: PushSubscription) {
  const json = subscription.toJSON();
  return { endpoint: subscription.endpoint, keys: { p256dh: json.keys?.p256dh ?? '', auth: json.keys?.auth ?? '' } };
}

/** Asks for permission (call from a tap) and registers this device. */
export async function enablePush(): Promise<PushStatus> {
  if (isIos() && !isStandalone()) return 'needs-install';
  if (!supported()) return 'unsupported';
  const publicKey = await pushApi.publicKey();
  if (!publicKey) return 'not-configured';
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'default';
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }));
  await pushApi.subscribe(toBody(subscription));
  return 'subscribed';
}

export async function disablePush(): Promise<void> {
  if (!supported()) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  await pushApi.unsubscribe(subscription.endpoint).catch(() => undefined);
  await subscription.unsubscribe();
}

/** Re-sends this device's subscription with new preferences; null when the
 * device isn't subscribed. */
export async function updatePushPreferences(prefs: { mealReminders?: boolean; weighInReminders?: boolean }): Promise<PushSubscriptionView | null> {
  if (!supported()) return null;
  const subscription = await currentSubscription();
  if (!subscription) return null;
  return pushApi.subscribe({ ...toBody(subscription), ...prefs });
}

/** This device's saved preferences (re-sending the subscription returns them). */
export async function pushPreferences(): Promise<PushSubscriptionView | null> {
  return updatePushPreferences({});
}
