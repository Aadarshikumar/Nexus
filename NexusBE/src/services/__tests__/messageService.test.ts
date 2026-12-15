import { describe, it, expect, beforeEach, vi } from 'vitest';
import { messageService } from '../messageService.js';
import { db } from '../../config/database.js';

vi.mock('../../config/database.js');

describe('MessageService - Edit & Delete', () => {
  const mockMessageId = '00000000-0000-0000-0000-000000000001';
  const mockUserId = '00000000-0000-0000-0000-000000000002';
  const mockOtherId = '00000000-0000-0000-0000-000000000003';
  const mockConversationId = '00000000-0000-0000-0000-000000000004';

  const mockMessage = {
    id: mockMessageId,
    conversationId: mockConversationId,
    senderId: mockUserId,
    content: 'Original message',
    status: 'sent',
    sentAt: new Date(),
    readAt: null,
    editedAt: null,
    deletedAt: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('editMessage', () => {
    it('should successfully edit a message', async () => {
      const updatedMessage = { ...mockMessage, content: 'Edited message', editedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockMessage]),
        }),
      });

      (db.update as any).mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([updatedMessage]),
          }),
        }),
      });

      const result = await messageService.editMessage(mockMessageId, mockUserId, 'Edited message');

      expect(result.content).toBe('Edited message');
      expect(result.editedAt).toBeDefined();
    });

    it('should throw error if message not found', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      await expect(messageService.editMessage(mockMessageId, mockUserId, 'Text')).rejects.toThrow(
        'Message not found'
      );
    });

    it('should throw error if sender is not the message creator', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockMessage]),
        }),
      });

      await expect(messageService.editMessage(mockMessageId, mockOtherId, 'Text')).rejects.toThrow(
        'Only the message sender can edit this message'
      );
    });

    it('should throw error if message is deleted', async () => {
      const deletedMessage = { ...mockMessage, deletedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([deletedMessage]),
        }),
      });

      await expect(messageService.editMessage(mockMessageId, mockUserId, 'Text')).rejects.toThrow(
        'Cannot edit a deleted message'
      );
    });

    it('should throw error if content is empty', async () => {
      await expect(messageService.editMessage(mockMessageId, mockUserId, '')).rejects.toThrow(
        'Message content cannot be empty'
      );
    });

    it('should throw error if content exceeds max length', async () => {
      const tooLongContent = 'x'.repeat(5001);

      await expect(messageService.editMessage(mockMessageId, mockUserId, tooLongContent)).rejects.toThrow(
        'Message content exceeds maximum length of 5000 characters'
      );
    });

    it('should trim whitespace from content', async () => {
      const updatedMessage = { ...mockMessage, content: 'Trimmed', editedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockMessage]),
        }),
      });

      (db.update as any).mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([updatedMessage]),
          }),
        }),
      });

      const result = await messageService.editMessage(mockMessageId, mockUserId, '  Trimmed  ');

      expect(result.content).toBe('Trimmed');
    });
  });

  describe('deleteMessage', () => {
    it('should successfully soft delete a message', async () => {
      const deletedMessage = { ...mockMessage, deletedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockMessage]),
        }),
      });

      (db.update as any).mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            returning: vi.fn().mockResolvedValue([deletedMessage]),
          }),
        }),
      });

      const result = await messageService.deleteMessage(mockMessageId, mockUserId);

      expect(result.deletedAt).toBeDefined();
    });

    it('should throw error if message not found', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      await expect(messageService.deleteMessage(mockMessageId, mockUserId)).rejects.toThrow(
        'Message not found'
      );
    });

    it('should throw error if sender is not the message creator', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockMessage]),
        }),
      });

      await expect(messageService.deleteMessage(mockMessageId, mockOtherId)).rejects.toThrow(
        'Only the message sender can delete this message'
      );
    });

    it('should throw error if message already deleted', async () => {
      const alreadyDeletedMessage = { ...mockMessage, deletedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([alreadyDeletedMessage]),
        }),
      });

      await expect(messageService.deleteMessage(mockMessageId, mockUserId)).rejects.toThrow(
        'Message already deleted'
      );
    });
  });
});
