import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { pushNotificationBackendService } from '../services/pushNotificationService.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * POST /api/push/subscribe
 * Subscribe user to push notifications
 */
router.post('/subscribe', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    const subscription = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription' });
    }

    const saved = await pushNotificationBackendService.saveSubscription(userId, subscription);
    res.status(201).json({ message: 'Subscribed to push notifications', data: saved });
  } catch (error) {
    logger.error('Failed to subscribe to push notifications', error);
    res.status(500).json({ error: 'Failed to subscribe to push notifications' });
  }
});

/**
 * DELETE /api/push/subscribe/:subscriptionId
 * Unsubscribe from push notifications
 */
router.delete('/subscribe/:subscriptionId', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    const { subscriptionId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!subscriptionId) {
      return res.status(400).json({ error: 'Subscription ID is required' });
    }

    await pushNotificationBackendService.removeSubscription(subscriptionId);
    res.status(200).json({ message: 'Unsubscribed from push notifications' });
  } catch (error) {
    logger.error('Failed to unsubscribe from push notifications', error);
    res.status(500).json({ error: 'Failed to unsubscribe from push notifications' });
  }
});

/**
 * GET /api/push/subscriptions
 * Get all user subscriptions
 */
router.get('/subscriptions', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const subscriptions = await pushNotificationBackendService.getUserSubscriptions(userId);
    res.status(200).json({ data: subscriptions });
  } catch (error) {
    logger.error('Failed to get subscriptions', error);
    res.status(500).json({ error: 'Failed to get subscriptions' });
  }
});

/**
 * POST /api/push/test
 * Send test notification
 */
router.post('/test', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const notification = {
      title: 'Test Notification',
      body: 'This is a test notification from Nexus',
      tag: 'test-notification',
      data: {
        url: '/',
      },
    };

    const result = await pushNotificationBackendService.sendNotification(userId, notification);
    res.status(200).json({ message: 'Test notification sent', data: result });
  } catch (error) {
    logger.error('Failed to send test notification', error);
    res.status(500).json({ error: 'Failed to send test notification' });
  }
});

export default router;

