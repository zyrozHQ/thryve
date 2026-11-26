import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from './Icon';

/** The sticky "ThryvE" wordmark bar (or a title), with an optional back button. */
export function AppHeader({ title, back, trailing }: { title?: string; back?: boolean | (() => void); trailing?: ReactNode }) {
  const navigate = useNavigate();
  const onBack = typeof back === 'function' ? back : () => navigate(-1);
  return (
    <header className="app-header">
      {back ? (
        <button className="icon-btn lead" onClick={onBack} aria-label="Back">
          <Icon name="chevronLeft" />
        </button>
      ) : null}
      {title ? <h1 className="title balance" style={{ margin: 0 }}>{title}</h1> : <div className="wordmark" aria-label="Thryve">ThryvE</div>}
      {trailing ? <div className="trail">{trailing}</div> : null}
    </header>
  );
}

export function Spinner({ dark, small }: { dark?: boolean; small?: boolean }) {
  return <span className={`spinner${dark ? ' dark' : ''}${small ? ' sm' : ''}`} role="status" aria-label="Loading" />;
}

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (value: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function OneTimePlanBadge() {
  return <span className="pill pill-primary">ONE-TIME PLAN</span>;
}

export function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button className="fab" onClick={onClick} aria-label={label}>
      <Icon name="plus" size={28} strokeWidth={2.5} />
    </button>
  );
}

/** Bottom sheet (the iPhone's `.sheet`). */
export function Sheet({ title, onClose, left, right, children }: { title: string; onClose: () => void; left?: ReactNode; right?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    // Lock whatever scrolls behind the sheet: the tabbed app's content, or the page.
    const scroller = document.querySelector<HTMLElement>('.app-scroll') ?? document.body;
    const previous = scroller.style.overflow;
    scroller.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      scroller.style.overflow = previous;
    };
  }, [onClose]);
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <div className="left">{left ?? <button className="text-btn" onClick={onClose}>Cancel</button>}</div>
          <div className="title">{title}</div>
          <div className="right">{right}</div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

/** A confirmation step built into the page (alert/confirm don't exist here). */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  destructive,
  onConfirm,
  onCancel,
}: {
  title: string;
  message?: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="backdrop" style={{ alignItems: 'center' }} onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {message ? <p>{message}</p> : null}
        <div className="dialog-actions">
          <button onClick={onCancel}>Cancel</button>
          <button className={destructive ? 'destructive' : ''} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/** A short message that clears itself. */
export function useToast(): [ReactNode, (message: string) => void] {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);
  return [message ? <div className="toast" role="status">{message}</div> : null, setMessage];
}

export function RemoteImage({ src, alt, className, style, fit = 'contain' }: { src?: string | null; alt: string; className?: string; style?: React.CSSProperties; fit?: 'contain' | 'cover' }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <img src={src} alt={alt} className={className} style={{ objectFit: fit, ...style }} loading="lazy" onError={() => setFailed(true)} />;
}
