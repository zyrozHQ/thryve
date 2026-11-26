import { useCallback, useEffect, useState } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { AppHeader, Spinner, Switch, useToast } from '@/components/ui';
import { pushApi } from '@/core/api/endpoints';
import { disablePush, enablePush, isIos, pushPreferences, pushStatus, updatePushPreferences, type PushStatus } from '@/core/push';

const STATUS: Record<PushStatus, { title: string; detail: string; icon: IconName }> = {
  subscribed: { title: 'Allowed', detail: 'This device gets your habit reminders.', icon: 'bell' },
  granted: { title: 'Not set up on this device', detail: 'Notifications are allowed; turn reminders on to register this device.', icon: 'bell' },
  default: { title: 'Not set up yet', detail: 'Allow notifications so habit reminders can reach you.', icon: 'bell' },
  denied: { title: 'Off', detail: 'Blocked in this browser’s settings — reminders won’t appear. Allow notifications for this site, then come back.', icon: 'bellOff' },
  'needs-install': { title: 'Add to Home Screen first', detail: 'On iPhone, web reminders work only from the installed app: tap Share, then “Add to Home Screen”, and open Thryve from there.', icon: 'share' },
  unsupported: { title: 'Not supported here', detail: 'This browser can’t receive web push notifications.', icon: 'bellOff' },
  'not-configured': { title: 'Server not set up', detail: 'The Thryve server has no push keys yet (VAPID_* in its .env).', icon: 'bellOff' },
};

/** Web Push on this device, plus which optional reminders it gets. Habit
 * reminders are set on each habit. */
export function NotificationsScreen() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState<{ mealReminders: boolean; weighInReminders: boolean } | null>(null);
  const [toast, showToast] = useToast();

  const refresh = useCallback(async () => {
    const next = await pushStatus().catch((): PushStatus => 'unsupported');
    setStatus(next);
    setPrefs(next === 'subscribed' ? await pushPreferences().catch(() => null) : null);
  }, []);

  useEffect(() => {
    void refresh();
    const onVisible = () => document.visibilityState === 'visible' && void refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const allow = async () => {
    setBusy(true);
    try {
      const next = await enablePush();
      setStatus(next);
      if (next === 'subscribed') setPrefs(await pushPreferences());
    } catch {
      showToast("Couldn't turn on notifications. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    await disablePush();
    await refresh();
    setBusy(false);
  };

  const setPref = async (key: 'mealReminders' | 'weighInReminders', value: boolean) => {
    const saved = await updatePushPreferences({ [key]: value }).catch(() => null);
    if (saved) setPrefs({ mealReminders: saved.mealReminders, weighInReminders: saved.weighInReminders });
  };

  const sendTest = async () => {
    try {
      const { sent } = await pushApi.test();
      showToast(sent > 0 ? 'Test sent — it should arrive in a few seconds.' : 'No devices are registered yet.');
    } catch {
      showToast("Couldn't send a test. Try again.");
    }
  };

  const info = status ? STATUS[status] : null;
  const canAllow = status === 'default' || status === 'granted';
  return (
    <main className="screen">
      <AppHeader back title="NOTIFICATIONS" />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <section className="card-container stack gap-sm">
          <span className="section-label">THIS DEVICE</span>
          {!info ? (
            <Spinner />
          ) : (
            <div className="row gap-sm" style={{ alignItems: 'flex-start' }}>
              <Icon name={info.icon} className={status === 'subscribed' ? 'primary-text' : 'outline-text'} />
              <div className="stack grow" style={{ gap: 2 }}>
                <span className="body-lg">{info.title}</span>
                <span className="body-md muted">{info.detail}</span>
              </div>
            </div>
          )}
          {canAllow ? (
            <button className="btn btn-primary btn-block" style={{ minHeight: 44, borderRadius: 999 }} onClick={() => void allow()} disabled={busy}>
              {busy ? <Spinner dark /> : 'ALLOW NOTIFICATIONS'}
            </button>
          ) : null}
          {status === 'subscribed' ? (
            <div className="row gap-sm">
              <button className="btn btn-ghost grow" onClick={() => void sendTest()}>SEND A TEST</button>
              <button className="btn btn-secondary grow" onClick={() => void turnOff()} disabled={busy}>TURN OFF</button>
            </div>
          ) : null}
        </section>

        {status === 'subscribed' && prefs ? (
          <section className="card-container stack gap-md">
            <span className="section-label">ALSO REMIND ME</span>
            <div className="row gap-md">
              <div className="stack grow" style={{ gap: 2 }}>
                <span className="body-lg">Meal reminders</span>
                <span className="body-md muted">10 minutes before each meal in your diet plan.</span>
              </div>
              <Switch label="Meal reminders" checked={prefs.mealReminders} onChange={(v) => void setPref('mealReminders', v)} />
            </div>
            <div className="row gap-md">
              <div className="stack grow" style={{ gap: 2 }}>
                <span className="body-lg">Weigh-in reminder</span>
                <span className="body-md muted">06:30 on your goal's weigh-in day.</span>
              </div>
              <Switch label="Weigh-in reminder" checked={prefs.weighInReminders} onChange={(v) => void setPref('weighInReminders', v)} />
            </div>
          </section>
        ) : null}

        <p className="body-md muted" style={{ margin: 0 }}>
          Habit reminders are set on each habit — open it from the Habits tab and use Reminders.
          {isIos() ? ' On iPhone, keep Thryve on your Home Screen; reminders come from the server, so they arrive even when the app is closed.' : ''}
        </p>
      </div>
      {toast}
    </main>
  );
}
