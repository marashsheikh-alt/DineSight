/**
 * Logger utility for controlling console output
 * 
 * This provides controlled logging that can be disabled in production
 * while maintaining useful logging in development
 */

// Set to true to enable all logs, false to suppress most logs
const VERBOSE_LOGGING = false;

// Set to true to enable logs even in production (use with caution)
const FORCE_LOGS = false;

// Determine if we're in a development environment
const isDev = process.env.NODE_ENV !== 'production';

/**
 * A controlled way to log information
 * Only logs in development or if FORCE_LOGS is enabled
 */
export const log = (...args: any[]) => {
  if (isDev || FORCE_LOGS) {
    console.log(...args);
  }
};

/**
 * A controlled way to log debug information
 * Only logs in development with VERBOSE_LOGGING or if FORCE_LOGS is enabled
 */
export const debug = (...args: any[]) => {
  if ((isDev && VERBOSE_LOGGING) || FORCE_LOGS) {
    console.log('[DEBUG]', ...args);
  }
};

/**
 * Always logs errors regardless of environment
 */
export const error = (...args: any[]) => {
  console.error(...args);
};

/**
 * Always logs warnings regardless of environment
 */
export const warn = (...args: any[]) => {
  console.warn(...args);
};

/**
 * Log information about API responses (limited in production)
 */
export const logResponse = (label: string, response: any) => {
  if (isDev || FORCE_LOGS) {
    if (VERBOSE_LOGGING) {
      console.log(`[API] ${label}:`, response);
    } else {
      // Log a more limited version in non-verbose mode
      console.log(`[API] ${label} received with status: ${response?.status || 'unknown'}`);
    }
  }
};

const logger = {
  log,
  debug,
  error,
  warn,
  logResponse,
};

export default logger; 