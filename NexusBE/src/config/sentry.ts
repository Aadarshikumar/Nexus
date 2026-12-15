import * as Sentry from '@sentry/node';
import { config } from './env.js';

export function initSentry() {
  if (config.sentryDsn) {
    Sentry.init({
      dsn: config.sentryDsn,
      environment: config.nodeEnv,
      tracesSampleRate: config.nodeEnv === 'production' ? 0.1 : 1.0,
    });
  }
}
