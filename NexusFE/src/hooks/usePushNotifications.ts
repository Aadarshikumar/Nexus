import { useEffect, useState, useCallback } from 'react';
import { pushNotificationService } from '../services/pushService.js';
import { logger } from '../utils/logger.js';

export function usePushNotifications() {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = localStorage.getItem('authToken');

  useEffect(() => {
    const initializePush = async () => {
      try {
        setLoading(true);
        setError(null);

        // Check permission status
        if ('Notification' in window) {
          setPermissionGranted(Notification.permission === 'granted');
        }

        // Check if already subscribed
        const currentSub = await pushNotificationService.getSubscription();
        setSubscription(currentSub);
        setIsSubscribed(!!currentSub);
      } catch (err) {
        logger.error('Failed to initialize push notifications', err);
        setError('Failed to initialize push notifications');
      } finally {
        setLoading(false);
      }
    };

    initializePush();
  }, []);

  const requestPermissionAndSubscribe = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Request permission
      const granted = await pushNotificationService.requestPermission();

      if (!granted) {
        setError('Permission denied');
        setPermissionGranted(false);
        return false;
      }

      setPermissionGranted(true);

      // Subscribe
      const sub = await pushNotificationService.subscribe();

      if (!sub) {
        setError('Failed to subscribe');
        return false;
      }

      // Save to backend
      if (token) {
        const saved = await pushNotificationService.saveSubscription(sub, token);
        if (!saved) {
          logger.warn('Failed to save subscription to backend');
        }
      }

      setSubscription(sub);
      setIsSubscribed(true);
      return true;
    } catch (err) {
      logger.error('Failed to request permission and subscribe', err);
      setError('Failed to setup push notifications');
      return false;
    } finally {
      setLoading(false);
    }
  }, [token]);

  const unsubscribe = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Unsubscribe locally
      const success = await pushNotificationService.unsubscribe();

      if (!success) {
        setError('Failed to unsubscribe');
        return false;
      }

      // Remove from backend if we have subscription ID
      if (subscription && token) {
        // Try to get the subscription ID from backend
        try {
          const response = await fetch('/api/push/subscriptions', {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const data = await response.json();
            const subs = data.data || [];

            // Delete all subscriptions
            for (const sub of subs) {
              await pushNotificationService.removeSubscription(sub.id, token);
            }
          }
        } catch (err) {
          logger.error('Failed to remove subscriptions from backend', err);
        }
      }

      setSubscription(null);
      setIsSubscribed(false);
      return true;
    } catch (err) {
      logger.error('Failed to unsubscribe', err);
      setError('Failed to unsubscribe');
      return false;
    } finally {
      setLoading(false);
    }
  }, [subscription, token]);

  return {
    permissionGranted,
    isSubscribed,
    subscription,
    loading,
    error,
    requestPermissionAndSubscribe,
    unsubscribe,
  };
}
