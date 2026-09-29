import { spawnSync } from 'child_process';
import { applyAppTimezone, isValidTimeZone } from './timezone';

describe('app timezone', () => {
  const originalTz = process.env.TZ;

  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it('recognises IANA zones and rejects anything else', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('America/New_York')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('sets the process timezone to the configured zone', () => {
    applyAppTimezone('America/New_York');
    expect(process.env.TZ).toBe('America/New_York');
  });

  // Jest gives each test file its own copy of `process.env`, so a runtime TZ
  // change can't be observed in-process here. main.ts relies on Node picking
  // up a `TZ` assignment immediately — check that in a real Node process.
  it('a runtime TZ change moves "today" in a real Node process', () => {
    // 2026-09-29 20:00 UTC is already 30 September in Kolkata (UTC+5:30)
    // but still 29 September in New York (UTC-4).
    const script = [
      'const instant = new Date(Date.UTC(2026, 8, 29, 20));',
      "process.env.TZ = 'Asia/Kolkata'; const kolkata = instant.getDate();",
      "process.env.TZ = 'America/New_York'; const newYork = instant.getDate();",
      'process.stdout.write(`${kolkata},${newYork}`);',
    ].join(' ');
    const result = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' });

    expect(result.stdout).toBe('30,29');
  });

  it('leaves the machine timezone alone when none is configured', () => {
    process.env.TZ = 'Europe/London';

    applyAppTimezone(undefined);

    expect(process.env.TZ).toBe('Europe/London');
  });
});
