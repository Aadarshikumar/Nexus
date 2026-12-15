import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../utils/logger.js';
import { authService } from '../services/authService.js';
import { messageService } from '../services/messageService.js';
import { aiService } from '../services/aiService.js';
import { conversationService } from '../services/conversationService.js';
import { rateLimitService } from '../services/rateLimitService.js';
import { pushNotificationBackendService } from '../services/pushNotificationService.js';
import { db } from '../config/database.js';
import { users, conversations, conversationParticipants } from '../db/schema.js';
import { eq } from 'drizzle-orm';

/**
 * Setup Socket.IO event handlers
 */
export function setupSocketHandlers(io: SocketIOServer) {
  // Middleware for authentication
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.substring(7);

      if (!token) {
        return next(new Error('Missing authentication token'));
      }

      const payload = authService.verifyToken(token);
      socket.data.userId = payload.sub;
      socket.data.email = payload.email;

      logger.info(`Socket authenticated for user: ${payload.sub}`);
      next();
    } catch (error) {
      logger.error('Socket authentication failed', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId;
    logger.info(`User connected: ${socket.id} (userId: ${userId})`);

    /**
     * join_conversation event
     * User joins a conversation room
     */
    socket.on('join_conversation', async (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return socket.emit('error', { message: 'Conversation ID is required' });
        }

        socket.join(conversationId);
        logger.info(`User ${userId} joined conversation: ${conversationId}`);
      } catch (error) {
        logger.error('Error joining conversation', error);
        socket.emit('error', { message: 'Failed to join conversation' });
      }
    });

    /**
     * leave_conversation event
     * User leaves a conversation room
     */
    socket.on('leave_conversation', (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return socket.emit('error', { message: 'Conversation ID is required' });
        }

        socket.leave(conversationId);
        logger.info(`User ${userId} left conversation: ${conversationId}`);
      } catch (error) {
        logger.error('Error leaving conversation', error);
        socket.emit('error', { message: 'Failed to leave conversation' });
      }
    });

    /**
     * send_message event
     * Client sends message to server
     */
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, content } = data;

        if (!conversationId || !content) {
          return socket.emit('error', { message: 'Conversation ID and content are required' });
        }

        // Save user message to database
        const message = await messageService.saveMessage(conversationId, userId, content);

        // Fetch sender info
        const [sender] = await db.select().from(users).where(eq(users.id, userId));

        // Broadcast user message to conversation participants
        const messageData = {
          id: message.id,
          conversationId: message.conversationId,
          senderId: message.senderId,
          sender: {
            id: sender.id,
            username: sender.username,
            avatar: sender.avatar,
          },
          content: message.content,
          status: message.status,
          sentAt: message.sentAt,
          readAt: message.readAt,
          editedAt: message.editedAt,
        };

        io.to(conversationId).emit('new_message', messageData);

        logger.info(`Message sent in conversation ${conversationId}`);

        // Trigger push notifications to other participants
        try {
          const notification = {
            title: `New message from ${sender.username}`,
            body: content.substring(0, 100),
            tag: `message-${conversationId}`,
            data: {
              conversationId,
              messageId: message.id,
              senderId: userId,
              type: 'new_message',
            },
          };
          await pushNotificationBackendService.broadcastNotification(conversationId, notification, userId);
        } catch (error) {
          logger.error('Failed to send push notification', error);
        }

        // Check if this is an AI conversation
        const [conversation] = await db.select().from(conversations).where(eq(conversations.id, conversationId));

        if (conversation.type === 'ai') {
          // Handle AI response
          handleAIResponse(io, socket, userId, conversationId, content, message);
        }
      } catch (error) {
        logger.error('Failed to send message', error);
        socket.emit('error', { message: (error as any).message || 'Failed to send message' });
      }
    });

    /**
     * Handle AI response generation
     */
    async function handleAIResponse(io: SocketIOServer, socket: Socket, userId: string, conversationId: string, userMessage: string, userMessageData: any) {
      try {
        // Check rate limit
        const withinLimit = await rateLimitService.checkAILimit(userId);
        if (!withinLimit) {
          const remaining = rateLimitService.getAILimitRemaining(userId);
          const resetAt = rateLimitService.getAILimitResetAt(userId);
          socket.emit('error', {
            message: 'AI request limit exceeded (60 per minute)',
            remaining,
            resetAt,
          });
          return;
        }

        // Get AI session
        const aiSession = await aiService.getAISession(conversationId);
        if (!aiSession) {
          logger.error('AI session not found for conversation', { conversationId });
          socket.emit('error', { message: 'AI configuration error' });
          return;
        }

        // Get conversation history (last 10 messages)
        const history = await messageService.getConversationHistory(conversationId, 1, 10);

        // Generate AI response
        const aiResponse = await aiService.generateResponse(userMessage, aiSession.personality, history.messages);

        // Save AI response message
        const aiUserId = '00000000-0000-0000-0000-000000000001'; // Special AI user
        const aiMessage = await messageService.saveMessage(conversationId, aiUserId, aiResponse);

        // Fetch AI user info
        const [aiUser] = await db.select().from(users).where(eq(users.id, aiUserId));

        // Broadcast AI response
        const aiMessageData = {
          id: aiMessage.id,
          conversationId: aiMessage.conversationId,
          senderId: aiMessage.senderId,
          sender: {
            id: aiUser.id,
            username: aiUser.username,
            avatar: aiUser.avatar,
          },
          content: aiMessage.content,
          status: 'read', // AI messages auto-read
          sentAt: aiMessage.sentAt,
          readAt: aiMessage.readAt,
          editedAt: aiMessage.editedAt,
        };

        io.to(conversationId).emit('new_message', aiMessageData);

        logger.info(`AI response generated and sent in conversation ${conversationId}`);

        // Trigger push notification for AI response to the user who triggered it
        try {
          const aiNotification = {
            title: `AI Response from ${aiSession.personality}`,
            body: aiResponse.substring(0, 100),
            tag: `ai-response-${conversationId}`,
            data: {
              conversationId,
              messageId: aiMessage.id,
              senderId: aiUserId,
              type: 'ai_response',
              personality: aiSession.personality,
            },
          };
          await pushNotificationBackendService.sendNotification(userId, aiNotification);
        } catch (error) {
          logger.error('Failed to send AI response notification', error);
        }

        // Update context summary (every 5 messages)
        if ((aiSession.messageCount + 1) % 5 === 0) {
          const newHistory = await messageService.getConversationHistory(conversationId, 1, 10);
          const summary = await aiService.generateContextSummary(newHistory.messages);
          await aiService.updateContextSummary(conversationId, summary, aiSession.messageCount + 2);
        }
      } catch (error: any) {
        logger.error('Failed to generate AI response', error);
        socket.emit('error', {
          message: error.message || 'Failed to generate AI response',
        });
      }
    }

    /**
     * typing_start event
     * User started typing
     */
    socket.on('typing_start', (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return socket.emit('error', { message: 'Conversation ID is required' });
        }

        // Broadcast to conversation (excluding sender)
        socket.to(conversationId).emit('user_typing', {
          userId,
          conversationId,
          isTyping: true,
        });

        logger.debug(`User ${userId} started typing in ${conversationId}`);
      } catch (error) {
        logger.error('Error on typing_start', error);
        socket.emit('error', { message: 'Failed to send typing indicator' });
      }
    });

    /**
     * typing_end event
     * User stopped typing
     */
    socket.on('typing_end', (data) => {
      try {
        const { conversationId } = data;

        if (!conversationId) {
          return socket.emit('error', { message: 'Conversation ID is required' });
        }

        // Broadcast to conversation (excluding sender)
        socket.to(conversationId).emit('user_typing', {
          userId,
          conversationId,
          isTyping: false,
        });

        logger.debug(`User ${userId} stopped typing in ${conversationId}`);
      } catch (error) {
        logger.error('Error on typing_end', error);
        socket.emit('error', { message: 'Failed to send typing indicator' });
      }
    });

    /**
     * mark_read event
     * User marked message as read
     */
    socket.on('mark_read', async (data) => {
      try {
        const { messageId } = data;

        if (!messageId) {
          return socket.emit('error', { message: 'Message ID is required' });
        }

        // Update message in database
        const updatedMessage = await messageService.markAsRead(messageId, userId);

        // Get conversation ID from message
        const message = await messageService.markAsRead(messageId, userId);

        // Broadcast to conversation
        io.to(message.conversationId).emit('message_read', {
          messageId,
          status: 'read',
        });

        logger.info(`Message ${messageId} marked as read by ${userId}`);
      } catch (error) {
        logger.error('Failed to mark message as read', error);
        socket.emit('error', { message: (error as any).message || 'Failed to mark message as read' });
      }
    });

    /**
     * user_status event
     * User online/offline status update
     */
    socket.on('user_status', async (data) => {
      try {
        const { isOnline } = data;

        if (typeof isOnline !== 'boolean') {
          return socket.emit('error', { message: 'isOnline must be a boolean' });
        }

        // Update user online status
        await db
          .update(users)
          .set({
            isOnline,
            lastSeen: !isOnline ? new Date() : undefined,
          })
          .where(eq(users.id, userId));

        // Broadcast to all clients
        io.emit(isOnline ? 'user_online' : 'user_offline', {
          userId,
          isOnline,
        });

        logger.info(`User ${userId} status updated: ${isOnline ? 'online' : 'offline'}`);
      } catch (error) {
        logger.error('Failed to update user status', error);
        socket.emit('error', { message: 'Failed to update status' });
      }
    });

    /**
     * disconnect event
     * User disconnected
     */
    socket.on('disconnect', async () => {
      try {
        logger.info(`User ${userId} disconnected`);

        // Update user as offline
        await db
          .update(users)
          .set({
            isOnline: false,
            lastSeen: new Date(),
          })
          .where(eq(users.id, userId));

        // Broadcast user offline event
        io.emit('user_offline', {
          userId,
          isOnline: false,
        });
      } catch (error) {
        logger.error('Error on disconnect', error);
      }
    });

    /**
     * edit_message event
     * User edits a message
     */
    socket.on('edit_message', async (data) => {
      try {
        const { messageId, content, conversationId } = data;

        if (!messageId || !content || !conversationId) {
          return socket.emit('error', { message: 'Message ID, content, and conversation ID are required' });
        }

        // Update message in database
        const updated = await messageService.editMessage(messageId, userId, content);

        // Fetch sender info
        const [sender] = await db.select().from(users).where(eq(users.id, userId));

        // Broadcast edited message to conversation participants
        const messageData = {
          id: updated.id,
          conversationId: updated.conversationId,
          senderId: updated.senderId,
          sender: {
            id: sender.id,
            username: sender.username,
            avatar: sender.avatar,
          },
          content: updated.content,
          status: updated.status,
          sentAt: updated.sentAt,
          readAt: updated.readAt,
          editedAt: updated.editedAt,
        };

        io.to(conversationId).emit('message_edited', messageData);

        logger.info(`Message ${messageId} edited in conversation ${conversationId}`);
      } catch (error) {
        logger.error('Failed to edit message', error);
        socket.emit('error', { message: (error as any).message || 'Failed to edit message' });
      }
    });

    /**
     * delete_message event
     * User deletes a message
     */
    socket.on('delete_message', async (data) => {
      try {
        const { messageId, conversationId } = data;

        if (!messageId || !conversationId) {
          return socket.emit('error', { message: 'Message ID and conversation ID are required' });
        }

        // Soft delete message in database
        const deleted = await messageService.deleteMessage(messageId, userId);

        // Broadcast deleted message to conversation participants
        io.to(conversationId).emit('message_deleted', {
          id: deleted.id,
          conversationId: deleted.conversationId,
          deletedAt: deleted.deletedAt,
        });

        logger.info(`Message ${messageId} deleted in conversation ${conversationId}`);
      } catch (error) {
        logger.error('Failed to delete message', error);
        socket.emit('error', { message: (error as any).message || 'Failed to delete message' });
      }
    });
  });
}
