import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { conversationService } from '../services/conversationService.js';
import { messageService } from '../services/messageService.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * GET /api/conversations
 * List all user's conversations
 */
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const conversations = await conversationService.getConversations(userId);

    res.status(200).json(conversations);
  } catch (error) {
    logger.error('Failed to list conversations', error);
    res.status(500).json({ error: 'Failed to list conversations' });
  }
});

/**
 * POST /api/conversations
 * Create new conversation (1:1 human or AI)
 */
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { type, participantId, personality } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!type || !['human', 'ai', 'hybrid'].includes(type)) {
      return res.status(400).json({ error: 'Invalid conversation type. Must be "human", "ai", or "hybrid"' });
    }

    if (type === 'human' && !participantId) {
      return res.status(400).json({ error: 'Participant ID is required for human conversations' });
    }

    if (type === 'human' && participantId === userId) {
      return res.status(400).json({ error: 'Cannot create conversation with yourself' });
    }

    if ((type === 'ai' || type === 'hybrid') && !personality) {
      return res.status(400).json({ error: 'Personality is required for AI and hybrid conversations' });
    }

    if ((type === 'ai' || type === 'hybrid') && !['assistant', 'mentor', 'creative', 'analyst'].includes(personality)) {
      return res.status(400).json({ error: 'Invalid personality. Must be one of: assistant, mentor, creative, analyst' });
    }

    if (type === 'hybrid' && !participantId) {
      return res.status(400).json({ error: 'Participant ID is required for hybrid conversations' });
    }

    if (type === 'hybrid' && participantId === userId) {
      return res.status(400).json({ error: 'Cannot create hybrid conversation with yourself' });
    }

    // Import AI service
    const { aiService } = await import('../services/aiService.js');

    const participants = (type === 'human' || type === 'hybrid') ? [participantId] : [];
    const conversation = await conversationService.createConversation(type, userId, participants);

    // If AI or hybrid conversation, create AI session
    if (type === 'ai' || type === 'hybrid') {
      const aiSession = await aiService.createAISession(conversation.id, personality);
      return res.status(201).json({
        ...conversation,
        aiSession: {
          id: aiSession.id,
          personality: aiSession.personality,
        },
      });
    }

    res.status(201).json(conversation);
  } catch (error) {
    logger.error('Failed to create conversation', error);
    res.status(500).json({ error: (error as any).message || 'Failed to create conversation' });
  }
});

/**
 * GET /api/conversations/:id
 * Get conversation details
 */
router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id: conversationId } = req.params;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const conversation = await conversationService.getConversationDetails(conversationId, userId);

    res.status(200).json(conversation);
  } catch (error) {
    logger.error('Failed to get conversation', error);
    if ((error as any).message === 'User is not a participant in this conversation') {
      return res.status(403).json({ error: 'Access denied' });
    }
    if ((error as any).message === 'Conversation not found') {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    res.status(500).json({ error: 'Failed to get conversation' });
  }
});

/**
 * GET /api/conversations/:id/messages
 * Get chat history (paginated)
 */
router.get('/:id/messages', authMiddleware, async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const { id: conversationId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Verify user is participant
    const conversation = await conversationService.getConversationDetails(conversationId, userId);

    if (!conversation) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Fetch messages
    const result = await messageService.getConversationHistory(conversationId, page, limit);

    res.status(200).json(result);
  } catch (error) {
    logger.error('Failed to get messages', error);
    if ((error as any).message === 'User is not a participant in this conversation') {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.status(500).json({ error: 'Failed to get messages' });
  }
});

export default router;
