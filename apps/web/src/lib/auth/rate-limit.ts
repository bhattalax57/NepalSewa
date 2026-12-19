/**
 * Login throttling rules (pure logic; storage lives in login_attempts).
 * - 5 failed attempts for one account within 15 minutes locks that account for 15 minutes.
 * - 20 failed attempts from one IP within 15 minutes blocks that IP for 15 minutes.
 */
export const WINDOW_SECONDS = 15 * 60;
export const MAX_FAILS_PER_ACCOUNT = 5;
export const MAX_FAILS_PER_IP = 20;

export function isLimited(failsForAccount: number, failsForIp: number): boolean {
  return failsForAccount >= MAX_FAILS_PER_ACCOUNT || failsForIp >= MAX_FAILS_PER_IP;
}
