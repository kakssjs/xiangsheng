import { ConsoleLogger, type LogLevel } from '@nestjs/common';
import { LOG_LEVELS, type Env } from './env.schema.js';

/** The chosen level and every more severe one, e.g. "warn" gives warn, error and fatal. */
export function logLevelsFrom(minimum: Env['LOG_LEVEL']): LogLevel[] {
  return LOG_LEVELS.slice(LOG_LEVELS.indexOf(minimum));
}

/** JSON lines in production (for the log collector); readable output elsewhere. */
export function createLogger(
  env: Pick<Env, 'NODE_ENV' | 'LOG_LEVEL'>,
): ConsoleLogger {
  return new ConsoleLogger({
    json: env.NODE_ENV === 'production',
    logLevels: logLevelsFrom(env.LOG_LEVEL),
  });
}
