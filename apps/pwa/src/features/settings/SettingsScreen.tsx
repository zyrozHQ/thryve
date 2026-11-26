import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Icon, type IconName } from '@/components/Icon';
import { AppHeader, ConfirmDialog, Spinner } from '@/components/ui';
import { profileApi } from '@/core/api/endpoints';
import { toJpeg } from '@/core/image';

/** The Progress tab (titled Settings, as on the iPhone): profile, tools,
 * notifications, and this device's connection. */
export function SettingsScreen({ onSignOut, onResetOnboarding }: { onSignOut: () => void; onResetOnboarding: () => void }) {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState<'signout' | 'reset' | null>(null);

  return (
    <main className="screen">
      <AppHeader title="SETTINGS" />
      <div className="pad stack gap-lg" style={{ paddingTop: 'var(--md)' }}>
        <div className="stack gap-sm">
          <ProfileCard />
          <NavRow label="Physical Baseline" onClick={() => navigate('/progress/baseline')} />
        </div>
        <hr className="divider" />
        <div className="stack gap-sm">
          <NavRow label="Exercise Planner" onClick={() => navigate('/progress/planner')} />
          <NavRow label="Workout Diary" onClick={() => navigate('/progress/diary')} />
          <NavRow label="Weight Log" onClick={() => navigate('/progress/weight')} />
        </div>
        <hr className="divider" />
        <div className="stack gap-sm">
          <span className="section-label">ACCOUNT</span>
          <NavRow label="Notifications" onClick={() => navigate('/progress/notifications')} />
        </div>
        <hr className="divider" />
        <div className="stack gap-sm">
          <span className="section-label">THIS DEVICE</span>
          <NavRow label="Show onboarding again" icon="undo" onClick={() => setConfirm('reset')} />
          <NavRow label="Disconnect (forget API key)" icon="key" onClick={() => setConfirm('signout')} />
          <p className="body-md muted" style={{ margin: 0, fontSize: 14 }}>Apple Health sync is iPhone-only; the web app uses everything else from the same account.</p>
        </div>
      </div>
      {confirm === 'signout' ? (
        <ConfirmDialog title="Disconnect this device?" message="The API key is removed from this device. You'll enter it again to reconnect." confirmLabel="Disconnect" destructive onCancel={() => setConfirm(null)} onConfirm={onSignOut} />
      ) : null}
      {confirm === 'reset' ? (
        <ConfirmDialog title="Show onboarding again?" message="Your data stays on the server; only this device's onboarding is shown again." confirmLabel="Show" onCancel={() => setConfirm(null)} onConfirm={onResetOnboarding} />
      ) : null}
    </main>
  );
}

export function NavRow({ label, onClick, icon = 'chevronRight', trailing }: { label: string; onClick: () => void; icon?: IconName; trailing?: ReactNode }) {
  return (
    <button className="nav-row" onClick={onClick}>
      <span className="grow">{label}</span>
      {trailing}
      <Icon name={icon} size={20} className="chev" />
    </button>
  );
}

function ProfileCard() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['profile'], queryFn: profileApi.get, retry: false });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const commitName = async () => {
    setEditing(false);
    try {
      const updated = await profileApi.update({ name: name.trim() });
      queryClient.setQueryData(['profile'], updated);
      setError(null);
    } catch {
      setError("Couldn't save your name. Try again.");
    }
  };

  const onPhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const avatarUrl = await profileApi.uploadAvatar(await toJpeg(file, 800, 0.85));
      queryClient.setQueryData(['profile'], { ...profile.data, avatarUrl });
      setAvatarFailed(false);
      setError(null);
    } catch {
      setError("Couldn't upload your photo. Try again.");
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <section className="card-container row gap-md">
      <button onClick={() => fileInput.current?.click()} aria-label="Change profile photo" style={{ position: 'relative', width: 64, height: 64, borderRadius: '50%', overflow: 'hidden', background: 'var(--surface-high)', flex: 'none', boxShadow: 'inset 0 0 0 1px rgba(132,148,149,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--outline)' }}>
        {profile.data?.avatarUrl && !avatarFailed ? (
          <img src={profile.data.avatarUrl} alt="" onError={() => setAvatarFailed(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <Icon name="person" size={28} />
        )}
        {uploading ? <span style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner small /></span> : null}
      </button>
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void onPhoto(e.target.files?.[0])} />
      <div className="stack grow gap-xs">
        {editing ? (
          <form onSubmit={(e) => { e.preventDefault(); void commitName(); }}>
            <input className="field" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => void commitName()} placeholder="Your name" enterKeyHint="done" id="profile-name" />
          </form>
        ) : (
          <button className="row gap-xs body-lg" style={{ textAlign: 'left' }} onClick={() => { setName(profile.data?.name ?? ''); setEditing(true); }}>
            <span className={profile.data?.name ? '' : 'muted'}>{profile.data?.name || 'Add your name'}</span>
            <Icon name="pencil" size={16} className="outline-text" />
          </button>
        )}
        {profile.isLoading ? <Spinner small /> : error ? <span className="body-md error-text" style={{ fontSize: 14 }}>{error}</span> : null}
      </div>
    </section>
  );
}
