import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { blockingService } from '../blockingService.js';
import { db } from '../../config/database.js';
import { blocked_users, users } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';

// Mock database
vi.mock('../../config/database.js');

describe('BlockingService', () => {
  const mockBlockerId = '00000000-0000-0000-0000-000000000001';
  const mockBlockedId = '00000000-0000-0000-0000-000000000002';
  const mockUser1 = {
    id: mockBlockerId,
    username: 'user1',
    email: 'user1@test.com',
    avatar: null,
    bio: null,
  };
  const mockUser2 = {
    id: mockBlockedId,
    username: 'user2',
    email: 'user2@test.com',
    avatar: null,
    bio: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('blockUser', () => {
    it('should successfully block a user', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockUser1, mockUser2]),
        }),
      });

      (db.insert as any).mockReturnValue({
        values: vi.fn().mockResolvedValue(undefined),
      });

      const result = await blockingService.blockUser(mockBlockerId, mockBlockedId);
      expect(result).toHaveProperty('blockerId', mockBlockerId);
      expect(result).toHaveProperty('blockedId', mockBlockedId);
    });

    it('should throw error if blocker user not found', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      await expect(blockingService.blockUser(mockBlockerId, mockBlockedId)).rejects.toThrow(
        'User not found'
      );
    });

    it('should throw error if trying to block yourself', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([mockUser1]),
        }),
      });

      await expect(blockingService.blockUser(mockBlockerId, mockBlockerId)).rejects.toThrow(
        'Cannot block yourself'
      );
    });

    it('should return existing block if user already blocked', async () => {
      const existingBlock = { blockerId: mockBlockerId, blockedId: mockBlockedId, blockedAt: new Date() };

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi
            .fn()
            .mockResolvedValueOnce([mockUser1, mockUser2]) // First call for user checks
            .mockResolvedValueOnce([existingBlock]), // Second call for existing check
        }),
      });

      const result = await blockingService.blockUser(mockBlockerId, mockBlockedId);
      expect(result).toEqual(existingBlock);
    });
  });

  describe('unblockUser', () => {
    it('should successfully unblock a user', async () => {
      (db.delete as any).mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([{}]),
        }),
      });

      const result = await blockingService.unblockUser(mockBlockerId, mockBlockedId);
      expect(result).toHaveProperty('success', true);
    });
  });

  describe('isUserBlocked', () => {
    it('should return true if user is blocked', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([{ blockerId: mockBlockerId }]),
        }),
      });

      const result = await blockingService.isUserBlocked(mockBlockedId, mockBlockerId);
      expect(result).toBe(true);
    });

    it('should return false if user is not blocked', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

      const result = await blockingService.isUserBlocked(mockBlockedId, mockBlockerId);
      expect(result).toBe(false);
    });

    it('should return false on error', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockRejectedValue(new Error('DB error')),
        }),
      });

      const result = await blockingService.isUserBlocked(mockBlockedId, mockBlockerId);
      expect(result).toBe(false);
    });
  });

  describe('getBlockedUsers', () => {
    it('should return list of blocked users', async () => {
      const blockedList = [
        {
          id: mockBlockedId,
          username: 'user2',
          avatar: null,
          email: 'user2@test.com',
          blockedAt: new Date(),
        },
      ];

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(blockedList),
          }),
        }),
      });

      const result = await blockingService.getBlockedUsers(mockBlockerId);
      expect(result).toEqual(blockedList);
      expect(result).toHaveLength(1);
    });

    it('should return empty array if no blocked users', async () => {
      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([]),
          }),
        }),
      });

      const result = await blockingService.getBlockedUsers(mockBlockerId);
      expect(result).toEqual([]);
    });
  });

  describe('getBlockedByUsers', () => {
    it('should return list of users who blocked this user', async () => {
      const blockedByList = [
        {
          id: mockBlockerId,
          username: 'user1',
          avatar: null,
          email: 'user1@test.com',
          blockedAt: new Date(),
        },
      ];

      (db.select as any).mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(blockedByList),
          }),
        }),
      });

      const result = await blockingService.getBlockedByUsers(mockBlockedId);
      expect(result).toEqual(blockedByList);
      expect(result).toHaveLength(1);
    });
  });
});
