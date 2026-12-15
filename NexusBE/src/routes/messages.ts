import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { messageService } from '../services/messageService.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * POST /api/messages
 * Send message (via WebSocket, fallback to REST)
 */
router.post('/', async (req, res) => {
  try {
    // To be implemented in Week 3
    res.status(201).json({ message: 'Send message endpoint - coming soon' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

/**
 * PUT /api/messages/:id
 * Edit message
 */
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!content || typeof content !== 'string') {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const updated = await messageService.editMessage(id, userId, content);
    res.status(200).json({ message: updated });
  } catch (error) {
    logger.error('Failed to edit message', error);
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({ error: error.message });
      }
      if (error.message.includes('Cannot edit') || error.message.includes('Only the')) {
        return res.status(403).json({ error: error.message });
      }
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to edit message' });
  }
});

/**
 * DELETE /api/messages/:id
 * Soft delete message (mark as deleted, not removed from DB)
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const deleted = await messageService.deleteMessage(id, userId);
    res.status(200).json({ message: deleted });
  } catch (error) {
    logger.error('Failed to delete message', error);
    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return res.status(404).json({ error: error.message });
      }
      if (error.message.includes('Cannot delete') || error.message.includes('Only the')) {
        return res.status(403).json({ error: error.message });
      }
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

export default router;
