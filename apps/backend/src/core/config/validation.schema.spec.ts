import { validationSchema } from './validation.schema';

/**
 * Production readiness — the API key and the app timezone are optional in
 * development (so local work isn't blocked) but required in production, so
 * a misconfigured server refuses to start instead of running open or on
 * the wrong day.
 */
describe('validationSchema', () => {
  const base = { MONGODB_URI: 'mongodb://localhost:27017/thryve' };
  const strongKey = 'a'.repeat(32);
  const adminKey = 'b'.repeat(32);

  function validate(env: Record<string, string>) {
    return validationSchema.validate({ ...base, ...env }, { abortEarly: false });
  }

  it('allows development without an API key or timezone', () => {
    expect(validate({ NODE_ENV: 'development' }).error).toBeUndefined();
  });

  it('requires API_KEY in production', () => {
    const { error } = validate({ NODE_ENV: 'production', APP_TIMEZONE: 'Asia/Kolkata' });
    expect(error?.message).toContain('API_KEY');
  });

  it('requires APP_TIMEZONE in production', () => {
    const { error } = validate({ NODE_ENV: 'production', API_KEY: strongKey });
    expect(error?.message).toContain('APP_TIMEZONE');
  });

  it('accepts a complete production config', () => {
    expect(
      validate({ NODE_ENV: 'production', API_KEY: strongKey, ADMIN_API_KEY: adminKey, APP_TIMEZONE: 'Asia/Kolkata' }).error,
    ).toBeUndefined();
  });

  // Story 13-01 — the admin web app's own secret (X-Admin-Key).
  describe('ADMIN_API_KEY', () => {
    const prod = { NODE_ENV: 'production', API_KEY: strongKey, APP_TIMEZONE: 'Asia/Kolkata' };

    it('is optional in development', () => {
      expect(validate({ NODE_ENV: 'development', API_KEY: strongKey }).error).toBeUndefined();
    });

    it('is required in production', () => {
      expect(validate(prod).error?.message).toContain('ADMIN_API_KEY');
    });

    it('rejects one shorter than 32 characters', () => {
      expect(validate({ ...prod, ADMIN_API_KEY: 'short' }).error?.message).toContain('ADMIN_API_KEY');
    });

    it('rejects one equal to API_KEY, so the app key can never be the admin key', () => {
      expect(validate({ ...prod, ADMIN_API_KEY: strongKey }).error?.message).toContain('ADMIN_API_KEY');
    });
  });

  it('rejects an API key shorter than 32 characters', () => {
    const { error } = validate({ NODE_ENV: 'production', API_KEY: 'short', APP_TIMEZONE: 'Asia/Kolkata' });
    expect(error?.message).toContain('API_KEY');
  });

  it.each(['Mars/Olympus', 'IST+5', 'not a zone'])('rejects an unknown timezone (%s)', (zone) => {
    const { error } = validate({ NODE_ENV: 'development', APP_TIMEZONE: zone });
    expect(error?.message).toContain('APP_TIMEZONE');
  });
});
