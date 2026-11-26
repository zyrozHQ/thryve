/** Installed from the Home Screen with a see-through status bar, iOS reports the
 * full-screen height (100dvh, innerHeight) as the screen minus the status bar,
 * so a full-height app column stops short and leaves a strip under the tab bar.
 * There the app is the whole screen, so size it from the screen itself. */
export function appHeight(env: { standalone: boolean; screenHeight: number; innerHeight: number }): number | null {
  if (!env.standalone) return null; // a browser tab: 100dvh is right
  return Math.max(env.screenHeight, env.innerHeight);
}

export function fitAppToScreen(): void {
  if (typeof window === 'undefined') return;
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const apply = () => {
    // Portrait-only app: the screen's height is its long side.
    const screenHeight = Math.max(window.screen?.height ?? 0, window.screen?.width ?? 0);
    const height = appHeight({ standalone, screenHeight, innerHeight: window.innerHeight });
    if (height) document.documentElement.style.setProperty('--app-height', `${height}px`);
  };
  apply();
  window.addEventListener('resize', apply);
}
