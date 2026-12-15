import { create } from 'zustand';
import { conversationsAPI, messagesAPI } from '../services/api.js';
import { useConversationStore } from './useConversationStore.js';
import { sendMessage as socketSendMessage, markAsRead as socketMarkAsRead } from '../services/socket.js';

interface Sender {
  id: string;
  username: string;
  avatar?: string;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  sender?: Sender;
  content: string;
  status: 'sent' | 'delivered' | 'read';
  sentAt: string;
  readAt?: string;
  editedAt?: string;
}

interface MessageStore {
  messages: Message[];
  currentConversationId: string | null;
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  currentPage: number;
  fetchMessages: (conversationId: string, page?: number) => Promise<void>;
  sendMessage: (conversationId: string, content: string) => Promise<void>;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  markAsRead: (messageId: string) => void;
  addMessage: (message: Message) => void;
  updateMessageStatus: (messageId: string, status: string) => void;
  clearMessages: () => void;
}

export const useMessageStore = create<MessageStore>((set, get) => ({
  messages: [],
  currentConversationId: null,
  loading: false,
  error: null,
  hasMore: true,
  currentPage: 1,

  fetchMessages: async (conversationId: string, page = 1) => {
    set({ loading: true, error: null, currentConversationId: conversationId });
    try {
      const response = await conversationsAPI.getMessages(conversationId, page);
      const { messages: newMessages, hasMore } = response.data;

      set((state) => {
        const updatedMessages = page === 1 ? newMessages : [...newMessages, ...state.messages];
        return {
          messages: updatedMessages,
          hasMore,
          currentPage: page,
          loading: false,
        };
      });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch messages',
        loading: false,
      });
    }
  },

  sendMessage: async (conversationId: string, content: string) => {
    try {
      if (!content || content.trim().length === 0) {
        set({ error: 'Message cannot be empty' });
        return;
      }

      // Optimistic UI: add message immediately
      const tempMessage: Message = {
        id: `temp-${Date.now()}`,
        conversationId,
        senderId: localStorage.getItem('userId') || '',
        content,
        status: 'sent',
        sentAt: new Date().toISOString(),
      };

      set((state) => ({
        messages: [...state.messages, tempMessage],
        error: null,
      }));

      useConversationStore.getState().updateConversation(conversationId, {
        lastMessage: {
          content,
          sentAt: tempMessage.sentAt,
          senderId: tempMessage.senderId,
        },
        updatedAt: tempMessage.sentAt,
      });

      // Send via socket
      socketSendMessage(conversationId, content);
    } catch (error: any) {
      set({ error: error.message || 'Failed to send message' });
    }
  },

  editMessage: async (messageId: string, content: string) => {
    try {
      // To be implemented in Week 7
      console.log('Editing message:', messageId, content);
    } catch (error: any) {
      set({ error: 'Failed to edit message' });
    }
  },

  deleteMessage: async (messageId: string) => {
    try {
      // To be implemented in Week 7
      console.log('Deleting message:', messageId);
    } catch (error: any) {
      set({ error: 'Failed to delete message' });
    }
  },

  markAsRead: (messageId: string) => {
    socketMarkAsRead(messageId);
  },

  addMessage: (message: Message) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  updateMessageStatus: (messageId: string, status: string) => {
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.id === messageId ? { ...msg, status: status as any } : msg
      ),
    }));
  },

  clearMessages: () => {
    set({ messages: [], currentConversationId: null, currentPage: 1, hasMore: true });
  },
}));
