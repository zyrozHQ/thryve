import { useEffect, useState } from 'react';
import './splash.css';

const STEPS = [
  { status: 'CALIBRATING BIOMETRICS...', percent: 0.42 },
  { status: 'ESTABLISHING SECURE PROTOCOLS...', percent: 0.68 },
  { status: 'LOADING NEURAL ENGINE...', percent: 0.89 },
  { status: 'SYSTEM READY // INITIATING...', percent: 1 },
];

/** The iPhone's boot screen: logo, scan line, staged progress (~2.4 s). */
export function SplashScreen({ onFinished }: { onFinished: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers = STEPS.map((_, i) => window.setTimeout(() => setStep(i), i * 550));
    const done = window.setTimeout(onFinished, STEPS.length * 550 + 250);
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(done);
    };
  }, [onFinished]);

  const current = STEPS[step];
  return (
    <main className="splash" aria-label="Thryve is starting">
      <div className="splash-scan" aria-hidden="true" />
      <div className="splash-top">
        <span className="splash-title">THRYVE HABBIT</span>
        <span className="splash-sub">
          TACTICAL STRENGTH <b>&amp;</b> HABIT PROTOCOL
        </span>
      </div>
      <div className="splash-logo">
        <img src="/images/logo.png" alt="" />
      </div>
      <div className="splash-bottom">
        <div className="splash-status">
          <span>↻ {current.status}</span>
          <span>{Math.round(current.percent * 100)}%</span>
        </div>
        <div className="splash-track">
          <div className="splash-fill" style={{ width: `${current.percent * 100}%` }} />
        </div>
        <div className="splash-meta">
          <span>MEM: SECURE // 64-BIT</span>
          <span className="cyan">CORE SYNCHRONIZED</span>
          <span>NODE: [01_US_WEST]</span>
        </div>
      </div>
    </main>
  );
}
