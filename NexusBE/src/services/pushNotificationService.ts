import webpush from 'web-push';
import { db } from '../config/database.js';
import { pushSubscriptions, conversationParticipants, users } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { logger } from '../utils/logger.js';

export class PushNotificationBackendService {
  constructor() {
    // Set VAPID keys for web-push
    const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

    if (vapidPublicKey && vapidPrivateKey) {
      webpush.setVapidDetails(
        process.env.VAPID_EMAIL || 'admin@nexus.app',
        vapidPublicKey,
        vapidPrivateKey
      );
      logger.info('VAPID keys configured for push notifications');
    } else {
      logger.warn('VAPID keys not configured - push notifications will not work');
    }
  }

  /**
   * Save push subscription
   */
  async saveSubscription(userId: string, subscription: any) {
    try {
      const endpoint = subscription.endpoint;

      // Check if already exists
      const existing = await db
        .select()
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.endpoint, endpoint));

      if (existing.length > 0) {
        logger.info(`Subscription already exists for endpoint`);
        return existing[0];
      }

      // Save new subscription
      const [saved] = await db
        .insert(pushSubscriptions)
        .values({
          userId,
          endpoint,
          auth: subscription.keys?.auth || '',
          p256dh: subscription.keys?.p256dh || '',
        })
        .returning();

      logger.info(`Push subscription saved for user ${userId}`);
      return saved;
    } catch (error) {
      logger.error('Failed to save push subscription', error);
      throw error;
    }
  }

  /**
   * Remove push subscription
   */
  async removeSubscription(subscriptionId: string) {
    try {
      await db
        .delete(pushSubscriptions)
        .where(eq(pushSubscriptions.id, subscriptionId));

      logger.info(`Push subscription removed: ${subscriptionId}`);
      return { success: true };
    } catch (error) {
      logger.error('Failed to remove push subscription', error);
      throw error;
    }
  }

  /**
   * Get user subscriptions
   */
  async getUserSubscriptions(userId: string) {
    try {
      const subs = await db
        .select()
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.userId, userId));

      return subs;
    } catch (error) {
      logger.error('Failed to get user subscriptions', error);
      throw error;
    }
  }

  /**
   * Send notification to user's subscriptions
   */
  async sendNotification(userId: string, notification: any) {
    try {
      const subscriptions = await this.getUserSubscriptions(userId);

      if (subscriptions.length === 0) {
        logger.warn(`No subscriptions found for user ${userId}`);
        return { sent: 0, failed: 0 };
      }

      let sent = 0;
      let failed = 0;

      const payload = JSON.stringify({
        title: notification.title || 'Nexus Notification',
        body: notification.body || '',
        icon: notification.icon || '/icon-192x192.png',
        badge: '/badge-72x72.png',
        tag: notification.tag || 'nexus-notification',
        data: notification.data || {},
      });

      for (const sub of subscriptions) {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                auth: sub.auth,
                p256dh: sub.p256dh,
              },
            },
            payload
          );

          logger.info(`Notification sent to subscription: ${sub.id}`);
          sent++;
        } catch (error: any) {
          // Remove invalid subscriptions (410 Gone, 404 Not Found)
          if (error.statusCode === 410 || error.statusCode === 404) {
            await this.removeSubscription(sub.id);
            logger.info(`Removed invalid subscription: ${sub.id}`);
          } else {
            logger.error(`Failed to send notification to subscription ${sub.id}`, error);
          }
          failed++;
        }
      }

      return { sent, failed };
    } catch (error) {
      logger.error('Failed to send notification', error);
      throw error;
    }
  }

  /**
   * Broadcast notification to conversation participants
   */
  async broadcastNotification(conversationId: string, notification: any, excludeUserId?: string) {
    try {
      // Get all participants in conversation
      const participants = await db
        .select({ userId: conversationParticipants.userId })
        .from(conversationParticipants)
        .where(eq(conversationParticipants.conversationId, conversationId));

      let broadcastCount = 0;
      for (const participant of participants) {
        // Skip sender if specified
        if (excludeUserId && participant.userId === excludeUserId) {
          continue;
        }

        try {
          const result = await this.sendNotification(participant.userId, notification);
          broadcastCount += result.sent;
        } catch (error) {
          logger.error(`Failed to notify participant ${participant.userId}`, error);
        }
      }

      logger.info(`Broadcast notification to ${broadcastCount} users in conversation ${conversationId}`);
      return { success: true, notifiedCount: broadcastCount };
    } catch (error) {
      logger.error('Failed to broadcast notification', error);
      throw error;
    }
  }
}

export const pushNotificationBackendService = new PushNotificationBackendService();
