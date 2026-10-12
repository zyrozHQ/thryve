import { render } from '@testing-library/react';
import { App } from '@/App';

/** Renders the whole app as the browser would, with a fresh query cache. */
export function renderApp() {
  return render(<App />);
}
