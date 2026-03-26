let notificationPermission: NotificationPermission = 'default';

export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') {
    notificationPermission = 'granted';
    return true;
  }
  const result = await Notification.requestPermission();
  notificationPermission = result;
  return result === 'granted';
}

export function sendNotification(title: string, body: string, icon?: string): void {
  if (notificationPermission !== 'granted') return;
  if (!('Notification' in window)) return;
  try {
    new Notification(title, {
      body,
      icon: icon ?? '/favicon.svg',
      badge: '/favicon.svg',
      requireInteraction: false,
    });
  } catch {
    // Notifications blocked or not supported — silently ignore
  }
}

export function isNotificationsSupported(): boolean {
  return 'Notification' in window;
}
