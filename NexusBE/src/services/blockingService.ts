import { db } from '../config/database.js';
import { blockedUsers, users } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { logger } from '../utils/logger.js';

class BlockingService {
  async blockUser(blockerId: string, blockedId: string) {
    try {
      // Validate users exist
      const blocker = await db.select().from(users).where(eq(users.id, blockerId));
      const blocked = await db.select().from(users).where(eq(users.id, blockedId));

      if (blocker.length === 0 || blocked.length === 0) {
        throw new Error('User not found');
      }

      // Can't block yourself
      if (blockerId === blockedId) {
        throw new Error('Cannot block yourself');
      }

      // Check if already blocked
      const existing = await db
        .select()
        .from(blockedUsers)
        .where(and(eq(blockedUsers.blockerId, blockerId), eq(blockedUsers.blockedId, blockedId)));

      if (existing.length > 0) {
        logger.info(`User ${blockerId} already has ${blockedId} blocked`);
        return existing[0];
      }

      // Insert block
      await db.insert(blockedUsers).values({
        blockerId,
        blockedId,
        blockedAt: new Date(),
      });

      logger.info(`User ${blockerId} blocked ${blockedId}`);
      return { blockerId, blockedId, blockedAt: new Date() };
    } catch (error) {
      logger.error('Error blocking user:', error);
      throw error;
    }
  }

  async unblockUser(blockerId: string, blockedId: string) {
    try {
      const result = await db
        .delete(blockedUsers)
        .where(and(eq(blockedUsers.blockerId, blockerId), eq(blockedUsers.blockedId, blockedId)))
        .returning();

      logger.info(`User ${blockerId} unblocked ${blockedId}`);
      return { success: true };
    } catch (error) {
      logger.error('Error unblocking user:', error);
      throw error;
    }
  }

  async isUserBlocked(senderId: string, recipientId: string): Promise<boolean> {
    try {
      const blocked = await db
        .select()
        .from(blockedUsers)
        .where(and(eq(blockedUsers.blockerId, recipientId), eq(blockedUsers.blockedId, senderId)));

      return blocked.length > 0;
    } catch (error) {
      logger.error('Error checking if user is blocked:', error);
      return false;
    }
  }

  async getBlockedUsers(userId: string) {
    try {
      const blockedList = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          email: users.email,
          blockedAt: blockedUsers.blockedAt,
        })
        .from(blockedUsers)
        .innerJoin(users, eq(blockedUsers.blockedId, users.id))
        .where(eq(blockedUsers.blockerId, userId));

      return blockedList;
    } catch (error) {
      logger.error('Error getting blocked users:', error);
      throw error;
    }
  }

  async getBlockedByUsers(userId: string) {
    try {
      const blockedByList = await db
        .select({
          id: users.id,
          username: users.username,
          avatar: users.avatar,
          email: users.email,
          blockedAt: blockedUsers.blockedAt,
        })
        .from(blockedUsers)
        .innerJoin(users, eq(blockedUsers.blockerId, users.id))
        .where(eq(blockedUsers.blockedId, userId));

      return blockedByList;
    } catch (error) {
      logger.error('Error getting users who blocked this user:', error);
      throw error;
    }
  }
}

export const blockingService = new BlockingService();
