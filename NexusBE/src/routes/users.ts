import { Router, Request, Response } from 'express';
import { db } from '../config/database.js';
import { users } from '../db/schema.js';
import { eq, ilike } from 'drizzle-orm';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/authMiddleware.js';
import { logger } from '../utils/logger.js';

const router = Router();

/**
 * GET /api/users/search?q=term
 * Search users by username
 */
router.get('/search', optionalAuthMiddleware, async (req: Request, res: Response) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== 'string' || q.length < 1) {
      return res.status(400).json({ error: 'Search query must be at least 1 character' });
    }

    const results = await db.query.users.findMany({
      where: ilike(users.username, `${q}%`),
      limit: 20,
    });

    const sanitizedResults = results.map((u) => ({
      id: u.id,
      username: u.username,
      avatar: u.avatar,
      bio: u.bio,
      isOnline: u.isOnline,
    }));

    res.status(200).json(sanitizedResults);
  } catch (error: any) {
    logger.error('Search users error', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

/**
 * GET /api/users/:id
 * Get user profile by ID
 */
router.get('/:id([0-9a-fA-F-]{36})', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await db.query.users.findFirst({
      where: eq(users.id, id),
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      id: user.id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      bio: user.bio,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      createdAt: user.createdAt,
    });
  } catch (error: any) {
    logger.error('Get user error', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

/**
 * PATCH /api/users/:id
 * Update user profile (username, bio, avatar)
 */
router.patch('/:id([0-9a-fA-F-]{36})', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { username, bio, avatar } = req.body;

    // Check ownership
    if (req.user?.id !== id) {
      return res.status(403).json({ error: 'Unauthorized to update this profile' });
    }

    // Check if username is taken
    if (username) {
      const existingUser = await db.query.users.findFirst({
        where: eq(users.username, username),
      });

      if (existingUser && existingUser.id !== id) {
        return res.status(400).json({ error: 'Username already taken' });
      }
    }

    const updateData: any = { updatedAt: new Date() };
    if (username) updateData.username = username;
    if (bio !== undefined) updateData.bio = bio;
    if (avatar !== undefined) updateData.avatar = avatar;

    const updated = await db.update(users).set(updateData).where(eq(users.id, id)).returning();

    if (!updated[0]) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      id: updated[0].id,
      username: updated[0].username,
      email: updated[0].email,
      avatar: updated[0].avatar,
      bio: updated[0].bio,
      message: 'Profile updated successfully',
    });
  } catch (error: any) {
    logger.error('Update user error', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

/**
 * GET /api/users/:id/status
 * Get user online status
 */
router.get('/:id([0-9a-fA-F-]{36})/status', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const user = await db.query.users.findFirst({
      where: eq(users.id, id),
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.status(200).json({
      id: user.id,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
    });
  } catch (error: any) {
    logger.error('Get user status error', error);
    res.status(500).json({ error: 'Failed to get user status' });
  }
});

export default router;
