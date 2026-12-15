import { create } from 'zustand';

interface OnlineStore {
  onlineUsers: Map<string, boolean>;
  typingUsers: Map<string, string[]>; // conversationId -> userIds typing
  updateUserStatus: (userId: string, isOnline: boolean) => void;
  setUserTyping: (conversationId: string, userId: string, isTyping: boolean) => void;
  getTypingUsers: (conversationId: string) => string[];
}

export const useOnlineStore = create<OnlineStore>((set, get) => ({
  onlineUsers: new Map(),
  typingUsers: new Map(),
  updateUserStatus: (userId: string, isOnline: boolean) => {
    set((state) => {
      const newOnlineUsers = new Map(state.onlineUsers);
      newOnlineUsers.set(userId, isOnline);
      return { onlineUsers: newOnlineUsers };
    });
  },
  setUserTyping: (conversationId: string, userId: string, isTyping: boolean) => {
    set((state) => {
      const newTypingUsers = new Map(state.typingUsers);
      const currentTypers = newTypingUsers.get(conversationId) || [];

      if (isTyping && !currentTypers.includes(userId)) {
        newTypingUsers.set(conversationId, [...currentTypers, userId]);
      } else if (!isTyping) {
        newTypingUsers.set(conversationId, currentTypers.filter((id) => id !== userId));
      }
      return { typingUsers: newTypingUsers };
    });
  },
  getTypingUsers: (conversationId: string) => {
    return get().typingUsers.get(conversationId) || [];
  },
}));
