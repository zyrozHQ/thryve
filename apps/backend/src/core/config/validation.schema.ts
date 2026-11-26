import * as Joi from 'joi';
import { isValidTimeZone } from './timezone';

const isProduction = Joi.ref('NODE_ENV');

export const validationSchema = Joi.object({
  NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
  PORT: Joi.number().default(3000),
  MONGODB_URI: Joi.string()
    .uri({ scheme: [/mongodb(\+srv)?/] })
    .required(),
  // Production readiness — the shared secret every request must send in
  // `X-API-Key` (see ApiKeyGuard). Optional outside production so local
  // work isn't blocked; required — and long — in production.
  API_KEY: Joi.string()
    .min(32)
    .when(isProduction, { is: 'production', then: Joi.required(), otherwise: Joi.optional().allow('') }),
  // Story 13-01 — the local admin web app's own secret, sent in
  // `X-Admin-Key` (see AdminKeyGuard). Same rules as API_KEY, and never equal
  // to it, so the iPhone app's key can't double as the admin key.
  ADMIN_API_KEY: Joi.string()
    .min(32)
    .invalid(Joi.ref('API_KEY'))
    .when(isProduction, { is: 'production', then: Joi.required(), otherwise: Joi.optional().allow('') }),
  // IANA zone, e.g. Asia/Kolkata — see core/config/timezone.ts.
  APP_TIMEZONE: Joi.string()
    .custom((value: string, helpers) => (isValidTimeZone(value) ? value : helpers.error('any.invalid')))
    .when(isProduction, { is: 'production', then: Joi.required(), otherwise: Joi.optional() }),
  // PWA — Web Push. Optional everywhere: without them reminders are simply off.
  VAPID_PUBLIC_KEY: Joi.string().optional().allow(''),
  VAPID_PRIVATE_KEY: Joi.string().optional().allow(''),
  VAPID_SUBJECT: Joi.string().optional().allow(''),
});
