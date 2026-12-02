export type NotificationSupport = 'unsupported' | NotificationPermission;

export function getNotificationPermission(): NotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

/**
 * Asks the browser for notification permission. Only ever call this from a
 * direct user action (the user ticking the option) — never on page load.
 */
export async function requestNotificationPermission(): Promise<NotificationSupport> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Shows a session-end notification if permission was granted. Silent on the
 * notification side, because the tool plays its own tone (and respects mute).
 * Never throws: some mobile browsers only allow notifications via a service
 * worker, and there is nothing useful to do if one is refused.
 */
export function showSessionNotification(title: string, body: string): void {
  if (getNotificationPermission() !== 'granted') return;
  try {
    new Notification(title, { body, tag: 'aakasa-pomodoro', silent: true });
  } catch {
    // Not available in this context — the on-page alert and tone still happen.
  }
}
