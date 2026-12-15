import { db } from '../config/database.js';
import { conversations, conversationParticipants, messages, users } from '../db/schema.js';
import { eq, and, desc, isNull } from 'drizzle-orm';
import { logger } from '../utils/logger.js';

export class ConversationService {
  /**
   * Create a new conversation with participants
   */
  async createConversation(type: 'human' | 'ai' | 'hybrid', createdBy: string, participantIds: string[]) {
    logger.debug('Creating conversation...', { type, createdBy, participantCount: participantIds.length });

    try {
      // Create conversation record
      const [conversation] = await db
        .insert(conversations)
        .values({
          type,
          createdBy,
        })
        .returning();

      // Add creator as participant
      const allParticipants = [createdBy, ...participantIds.filter((id) => id !== createdBy)];

      // Add all participants
      const participantRecords = await db
        .insert(conversationParticipants)
        .values(
          allParticipants.map((userId) => ({
            userId,
            conversationId: conversation.id,
          }))
        )
        .returning();

      logger.info('Conversation created', { conversationId: conversation.id });

      // Fetch participants with user data
      const participantsWithData = await this.getConversationParticipants(conversation.id);

      return {
        ...conversation,
        participants: participantsWithData,
      };
    } catch (error) {
      logger.error('Failed to create conversation', error);
      throw error;
    }
  }

  /**
   * Get all conversations for a user
   */
  async getConversations(userId: string) {
    logger.debug('Fetching conversations for user...', { userId });

    try {
      // Get conversations where user is a participant
      const userConversations = await db
        .select({
          id: conversations.id,
          type: conversations.type,
          title: conversations.title,
          createdAt: conversations.createdAt,
          updatedAt: conversations.updatedAt,
        })
        .from(conversations)
        .innerJoin(conversationParticipants, eq(conversations.id, conversationParticipants.conversationId))
        .where(and(eq(conversationParticipants.userId, userId), isNull(conversations.deletedAt)))
        .orderBy(desc(conversations.updatedAt));

      // For each conversation, get last message and participants
      const enrichedConversations = await Promise.all(
        userConversations.map(async (conv) => {
          const [lastMsg] = await db
            .select({
              content: messages.content,
              sentAt: messages.sentAt,
              senderId: messages.senderId,
            })
            .from(messages)
            .where(and(eq(messages.conversationId, conv.id), isNull(messages.deletedAt)))
            .orderBy(desc(messages.sentAt))
            .limit(1);

          const participants = await this.getConversationParticipants(conv.id);

          // Count unread messages for this user
          const [unreadResult] = await db
            .select({ count: messages.id })
            .from(messages)
            .innerJoin(conversationParticipants, eq(conversationParticipants.conversationId, messages.conversationId))
            .where(
              and(
                eq(messages.conversationId, conv.id),
                eq(messages.status, 'sent'),
                isNull(messages.deletedAt)
              )
            );

          return {
            ...conv,
            lastMessage: lastMsg
              ? {
                  content: lastMsg.content,
                  sentAt: lastMsg.sentAt,
                  senderId: lastMsg.senderId,
                }
              : null,
            participants,
            unreadCount: unreadResult?.count ? (Array.isArray(unreadResult.count) ? unreadResult.count.length : 1) : 0,
          };
        })
      );

      return enrichedConversations;
    } catch (error) {
      logger.error('Failed to fetch conversations', error);
      throw error;
    }
  }

  /**
   * Get conversation details
   */
  async getConversationDetails(conversationId: string, userId: string) {
    logger.debug('Fetching conversation details...', { conversationId, userId });

    try {
      // Check if user is participant
      const [userParticipant] = await db
        .select()
        .from(conversationParticipants)
        .where(and(eq(conversationParticipants.userId, userId), eq(conversationParticipants.conversationId, conversationId)));

      if (!userParticipant) {
        throw new Error('User is not a participant in this conversation');
      }

      // Get conversation
      const [conversation] = await db
        .select()
        .from(conversations)
        .where(eq(conversations.id, conversationId));

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      // Get participants with user data
      const participants = await this.getConversationParticipants(conversationId);

      return {
        ...conversation,
        participants,
      };
    } catch (error) {
      logger.error('Failed to fetch conversation details', error);
      throw error;
    }
  }

  /**
   * Get all participants of a conversation with user data
   */
  async getConversationParticipants(conversationId: string) {
    logger.debug('Fetching conversation participants...', { conversationId });

    try {
      const participants = await db
        .select({
          id: users.id,
          username: users.username,
          email: users.email,
          avatar: users.avatar,
          bio: users.bio,
          isOnline: users.isOnline,
          lastSeen: users.lastSeen,
        })
        .from(users)
        .innerJoin(conversationParticipants, eq(users.id, conversationParticipants.userId))
        .where(eq(conversationParticipants.conversationId, conversationId));

      return participants;
    } catch (error) {
      logger.error('Failed to fetch conversation participants', error);
      throw error;
    }
  }

  /**
   * Add a participant to an existing conversation
   */
  async addParticipant(conversationId: string, userId: string) {
    logger.debug('Adding participant to conversation...', { conversationId, userId });

    try {
      // Check if already a participant
      const [existing] = await db
        .select()
        .from(conversationParticipants)
        .where(
          and(eq(conversationParticipants.userId, userId), eq(conversationParticipants.conversationId, conversationId))
        );

      if (existing) {
        return existing;
      }

      // Add participant
      const [participant] = await db
        .insert(conversationParticipants)
        .values({
          userId,
          conversationId,
        })
        .returning();

      logger.info('Participant added', { conversationId, userId });

      return participant;
    } catch (error) {
      logger.error('Failed to add participant', error);
      throw error;
    }
  }

  /**
   * Update conversation's last message timestamp
   */
  async updateConversationTimestamp(conversationId: string) {
    logger.debug('Updating conversation timestamp...', { conversationId });

    try {
      const [updated] = await db
        .update(conversations)
        .set({
          updatedAt: new Date(),
        })
        .where(eq(conversations.id, conversationId))
        .returning();

      return updated;
    } catch (error) {
      logger.error('Failed to update conversation timestamp', error);
      throw error;
    }
  }
}

export const conversationService = new ConversationService();
