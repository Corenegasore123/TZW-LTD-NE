export const NOTIFICATION_READ_CHANGED = 'tzw-notification-read-changed';

export function notifyReadStateChanged(detail = {}) {
  window.dispatchEvent(new CustomEvent(NOTIFICATION_READ_CHANGED, { detail }));
}
