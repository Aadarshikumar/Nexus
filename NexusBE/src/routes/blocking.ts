import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { blockingService } from '../services/blockingService.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * POST /api/block/:userId
 * Block a user
 */
router.post('/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId = (req as any).user?.id;

    if (!blockerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await blockingService.blockUser(blockerId, userId);
    res.status(201).json({ message: 'User blocked', data: result });
  } catch (error) {
    logger.error('Failed to block user', error);
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({ error: error.message });
      }
      if (error.message.includes('Cannot block')) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to block user' });
  }
});

/**
 * DELETE /api/block/:userId
 * Unblock a user
 */
router.delete('/:userId', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const blockerId = (req as any).user?.id;

    if (!blockerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    const result = await blockingService.unblockUser(blockerId, userId);
    res.status(200).json({ message: 'User unblocked', data: result });
  } catch (error) {
    logger.error('Failed to unblock user', error);
    if (error instanceof Error) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to unblock user' });
  }
});

/**
 * GET /api/block/list
 * Get list of blocked users
 */
router.get('/list', authMiddleware, async (req, res) => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const blockedUsers = await blockingService.getBlockedUsers(userId);
    res.status(200).json({ data: blockedUsers });
  } catch (error) {
    logger.error('Failed to get blocked users', error);
    res.status(500).json({ error: 'Failed to get blocked users' });
  }
});

/**
 * GET /api/block/:userId/check
 * Check if user is blocked
 */
router.get('/:userId/check', authMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const requesterId = (req as any).user?.id;

    if (!requesterId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const isBlocked = await blockingService.isUserBlocked(requesterId, userId);
    res.status(200).json({ isBlocked });
  } catch (error) {
    logger.error('Failed to check block status', error);
    res.status(500).json({ error: 'Failed to check block status' });
  }
});

export default router;
