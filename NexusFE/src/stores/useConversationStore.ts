import { create } from 'zustand';
import { conversationsAPI } from '../services/api.js';
import { joinConversation, leaveConversation } from '../services/socket.js';

interface Participant {
  id: string;
  username: string;
  avatar?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen?: string;
}

interface Conversation {
  id: string;
  type: 'human' | 'ai' | 'hybrid';
  title?: string;
  participants: Participant[];
  lastMessage?: {
    content: string;
    sentAt: string;
    senderId: string;
  };
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

interface ConversationStore {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  loading: boolean;
  error: string | null;
  fetchConversations: () => Promise<void>;
  createConversation: (type: string, participantId?: string, options?: any) => Promise<Conversation | null>;
  selectConversation: (conversation: Conversation) => Promise<void>;
  clearSelectedConversation: () => void;
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void;
  deleteConversation: (id: string) => Promise<void>;
}

export const useConversationStore = create<ConversationStore>((set, get) => ({
  conversations: [],
  selectedConversation: null,
  loading: false,
  error: null,

  fetchConversations: async () => {
    set({ loading: true, error: null });
    try {
      const response = await conversationsAPI.list();
      set({ conversations: response.data, loading: false });
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to fetch conversations',
        loading: false,
      });
    }
  },

  createConversation: async (type: string, participantId?: string, options?: any) => {
    set({ loading: true, error: null });
    try {
      const response = await conversationsAPI.create(type, participantId, options);
      const newConversation = response.data;

      set((state) => ({
        conversations: [newConversation, ...state.conversations],
        selectedConversation: newConversation,
        loading: false,
      }));

      // Join the conversation room
      joinConversation(newConversation.id);

      return newConversation;
    } catch (error: any) {
      set({
        error: error.response?.data?.error || 'Failed to create conversation',
        loading: false,
      });
      return null;
    }
  },

  selectConversation: async (conversation: Conversation) => {
    set({ selectedConversation: conversation });
    // Join the conversation room
    joinConversation(conversation.id);
  },

  clearSelectedConversation: () => {
    const { selectedConversation } = get();
    if (selectedConversation) {
      leaveConversation(selectedConversation.id);
    }
    set({ selectedConversation: null });
  },

  updateConversation: (conversationId: string, updates: Partial<Conversation>) => {
    set((state) => {
      const updatedConversations = state.conversations.map((conv) =>
        conv.id === conversationId ? { ...conv, ...updates } : conv
      );

      const updated = updatedConversations.find((conv) => conv.id === conversationId);
      const reordered = updated
        ? [updated, ...updatedConversations.filter((conv) => conv.id !== conversationId)]
        : updatedConversations;

      return {
        conversations: reordered,
        selectedConversation:
          state.selectedConversation?.id === conversationId
            ? { ...state.selectedConversation, ...updates }
            : state.selectedConversation,
      };
    });
  },

  deleteConversation: async (id: string) => {
    set({ loading: true, error: null });
    try {
      // To be implemented in Week 7
      console.log('Deleting conversation:', id);
    } catch (error) {
      set({ error: 'Failed to delete conversation' });
    } finally {
      set({ loading: false });
    }
  },
}));
