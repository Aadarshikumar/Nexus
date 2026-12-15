import { db } from '../config/database.js';
import { messages, conversationParticipants, conversations } from '../db/schema.js';
import { eq, and, desc, isNull } from 'drizzle-orm';
import { logger } from '../utils/logger.js';
import { conversationService } from './conversationService.js';

export class MessageService {
  /**
   * Save message to database
   */
  async saveMessage(conversationId: string, senderId: string, content: string) {
    logger.debug('Saving message...', { conversationId, senderId });

    try {
      // Validate input
      if (!content || content.trim().length === 0) {
        throw new Error('Message content cannot be empty');
      }

      if (content.length > 5000) {
        throw new Error('Message content exceeds maximum length of 5000 characters');
      }

      // Verify user is participant
      const [isParticipant] = await db
        .select()
        .from(conversationParticipants)
        .where(
          and(
            eq(conversationParticipants.userId, senderId),
            eq(conversationParticipants.conversationId, conversationId)
          )
        );

      if (!isParticipant) {
        throw new Error('User is not a participant in this conversation');
      }

      // Save message
      const [message] = await db
        .insert(messages)
        .values({
          conversationId,
          senderId,
          content: content.trim(),
          status: 'sent',
        })
        .returning();

      // Update conversation timestamp
      await conversationService.updateConversationTimestamp(conversationId);

      logger.info('Message saved', { messageId: message.id });

      return message;
    } catch (error) {
      logger.error('Failed to save message', error);
      throw error;
    }
  }

  /**
   * Get paginated message history
   */
  async getConversationHistory(conversationId: string, page: number = 1, limit: number = 50) {
    logger.debug('Fetching message history...', { conversationId, page, limit });

    try {
      // Get total count
      const totalResult = await db
        .select({ count: messages.id })
        .from(messages)
        .where(and(eq(messages.conversationId, conversationId), isNull(messages.deletedAt)));

      const total = Array.isArray(totalResult) ? totalResult.length : totalResult[0]?.count || 0;

      // Calculate offset
      const offset = (page - 1) * limit;

      // Fetch messages
      const messageList = await db
        .select()
        .from(messages)
        .where(and(eq(messages.conversationId, conversationId), isNull(messages.deletedAt)))
        .orderBy(desc(messages.sentAt))
        .limit(limit)
        .offset(offset);

      // Reverse to get chronological order (oldest first)
      messageList.reverse();

      const hasMore = offset + limit < total;

      logger.debug('Message history fetched', { conversationId, count: messageList.length, hasMore });

      return {
        messages: messageList,
        hasMore,
        total,
        page,
        pageSize: limit,
      };
    } catch (error) {
      logger.error('Failed to fetch message history', error);
      throw error;
    }
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId: string, userId: string) {
    logger.debug('Marking message as read...', { messageId, userId });

    try {
      // Get message
      const [message] = await db.select().from(messages).where(eq(messages.id, messageId));

      if (!message) {
        throw new Error('Message not found');
      }

      // Verify user is in conversation
      const [isParticipant] = await db
        .select()
        .from(conversationParticipants)
        .where(
          and(
            eq(conversationParticipants.userId, userId),
            eq(conversationParticipants.conversationId, message.conversationId)
          )
        );

      if (!isParticipant) {
        throw new Error('User is not a participant in this conversation');
      }

      // Update message
      const [updated] = await db
        .update(messages)
        .set({
          status: 'read',
          readAt: new Date(),
        })
        .where(eq(messages.id, messageId))
        .returning();

      logger.info('Message marked as read', { messageId });

      return updated;
    } catch (error) {
      logger.error('Failed to mark message as read', error);
      throw error;
    }
  }

  /**
   * Get unread message count for a user in a conversation
   */
  async getUnreadCount(conversationId: string, userId: string) {
    logger.debug('Fetching unread count...', { conversationId, userId });

    try {
      // Get user's lastReadAt timestamp
      const [participant] = await db
        .select()
        .from(conversationParticipants)
        .where(
          and(
            eq(conversationParticipants.userId, userId),
            eq(conversationParticipants.conversationId, conversationId)
          )
        );

      if (!participant) {
        throw new Error('User is not a participant in this conversation');
      }

      // Count unread messages (status != 'read' AND sentAt > lastReadAt)
      const unreadMessages = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conversationId),
            eq(messages.status, 'sent'),
            isNull(messages.deletedAt)
          )
        );

      const count = participant.lastReadAt
        ? unreadMessages.filter((msg) => msg.sentAt > participant.lastReadAt).length
        : unreadMessages.length;

      logger.debug('Unread count fetched', { conversationId, userId, count });

      return count;
    } catch (error) {
      logger.error('Failed to fetch unread count', error);
      throw error;
    }
  }

  /**
   * Edit message
   */
  async editMessage(messageId: string, senderId: string, newContent: string) {
    logger.debug('Editing message...', { messageId, senderId });

    try {
      // Validate input
      if (!newContent || newContent.trim().length === 0) {
        throw new Error('Message content cannot be empty');
      }

      if (newContent.length > 5000) {
        throw new Error('Message content exceeds maximum length of 5000 characters');
      }

      // Get message
      const [message] = await db.select().from(messages).where(eq(messages.id, messageId));

      if (!message) {
        throw new Error('Message not found');
      }

      // Verify sender is the original sender
      if (message.senderId !== senderId) {
        throw new Error('Only the message sender can edit this message');
      }

      // Check if message is deleted
      if (message.deletedAt) {
        throw new Error('Cannot edit a deleted message');
      }

      // Update message
      const [updated] = await db
        .update(messages)
        .set({
          content: newContent.trim(),
          editedAt: new Date(),
        })
        .where(eq(messages.id, messageId))
        .returning();

      logger.info('Message edited', { messageId });

      return updated;
    } catch (error) {
      logger.error('Failed to edit message', error);
      throw error;
    }
  }

  /**
   * Soft delete message
   */
  async deleteMessage(messageId: string, senderId: string) {
    logger.debug('Deleting message...', { messageId, senderId });

    try {
      // Get message
      const [message] = await db.select().from(messages).where(eq(messages.id, messageId));

      if (!message) {
        throw new Error('Message not found');
      }

      // Verify sender is the original sender
      if (message.senderId !== senderId) {
        throw new Error('Only the message sender can delete this message');
      }

      // Check if already deleted
      if (message.deletedAt) {
        throw new Error('Message already deleted');
      }

      // Soft delete message
      const [deleted] = await db
        .update(messages)
        .set({
          deletedAt: new Date(),
        })
        .where(eq(messages.id, messageId))
        .returning();

      logger.info('Message deleted', { messageId });

      return deleted;
    } catch (error) {
      logger.error('Failed to delete message', error);
      throw error;
    }
  }
}

export const messageService = new MessageService();
