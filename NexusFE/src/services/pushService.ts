import { logger } from '../utils/logger.js';

export class PushNotificationService {
  private vapidPublicKey: string;

  constructor(vapidPublicKey: string) {
    this.vapidPublicKey = vapidPublicKey;
  }

  /**
   * Request push notification permission
   */
  async requestPermission(): Promise<boolean> {
    try {
      if (!('Notification' in window)) {
        logger.warn('Notifications not supported in this browser');
        return false;
      }

      if (Notification.permission === 'granted') {
        return true;
      }

      if (Notification.permission === 'denied') {
        logger.warn('User denied notification permission');
        return false;
      }

      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      logger.error('Failed to request notification permission', error);
      return false;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribe(): Promise<PushSubscription | null> {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        logger.warn('Push notifications not supported');
        return null;
      }

      const registration = await navigator.serviceWorker.ready;

      // Check if already subscribed
      let subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        logger.debug('Already subscribed to push notifications');
        return subscription;
      }

      // Create new subscription
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey),
      });

      logger.info('Successfully subscribed to push notifications');
      return subscription;
    } catch (error) {
      logger.error('Failed to subscribe to push notifications', error);
      return null;
    }
  }

  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe(): Promise<boolean> {
    try {
      if (!('serviceWorker' in navigator)) {
        return false;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        return true;
      }

      const success = await subscription.unsubscribe();
      logger.info('Successfully unsubscribed from push notifications');
      return success;
    } catch (error) {
      logger.error('Failed to unsubscribe from push notifications', error);
      return false;
    }
  }

  /**
   * Get current subscription
   */
  async getSubscription(): Promise<PushSubscription | null> {
    try {
      if (!('serviceWorker' in navigator)) {
        return null;
      }

      const registration = await navigator.serviceWorker.ready;
      return await registration.pushManager.getSubscription();
    } catch (error) {
      logger.error('Failed to get push subscription', error);
      return null;
    }
  }

  /**
   * Convert VAPID key from base64 to Uint8Array
   */
  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }

    return outputArray;
  }

  /**
   * Save subscription to backend
   */
  async saveSubscription(subscription: PushSubscription, token: string): Promise<boolean> {
    try {
      const response = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subscription),
      });

      if (!response.ok) {
        logger.error('Failed to save subscription to backend');
        return false;
      }

      logger.info('Subscription saved to backend');
      return true;
    } catch (error) {
      logger.error('Failed to save subscription', error);
      return false;
    }
  }

  /**
   * Remove subscription from backend
   */
  async removeSubscription(subscriptionId: string, token: string): Promise<boolean> {
    try {
      const response = await fetch(`/api/push/subscribe/${subscriptionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        logger.error('Failed to remove subscription from backend');
        return false;
      }

      logger.info('Subscription removed from backend');
      return true;
    } catch (error) {
      logger.error('Failed to remove subscription', error);
      return false;
    }
  }
}

// Initialize with VAPID public key from environment
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';

export const pushNotificationService = new PushNotificationService(VAPID_PUBLIC_KEY);
