import React, { useEffect, useState } from 'react';
import { useConversationStore } from '../stores/useConversationStore.js';
import { useAIStore } from '../stores/useAIStore.js';
import { usersAPI } from '../services/api.js';
import ConversationList from '../components/Chat/ConversationList.js';
import ChatWindow from '../components/Chat/ChatWindow.js';
import PersonalitySelector from '../components/AIPersonality/PersonalitySelector.js';

interface SearchUser {
  id: string;
  username: string;
  avatar?: string;
  bio?: string;
  isOnline?: boolean;
}

export function ChatPage() {
  const { fetchConversations, selectedConversation, createConversation, clearSelectedConversation } = useConversationStore();
  const { setSelectedPersonality, resetPersonality } = useAIStore();
  const [showSearch, setShowSearch] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isCreatingAI, setIsCreatingAI] = useState(false);
  const [aiError, setAIError] = useState<string | null>(null);

  useEffect(() => {
    fetchConversations();

    const previousConversationId = localStorage.getItem('previousConversationId');
    if (previousConversationId) {
      // Try to restore previous conversation
      // This would be set when selecting a conversation
    }

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchConversations();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [fetchConversations]);

  useEffect(() => {
    if (selectedConversation) {
      localStorage.setItem('previousConversationId', selectedConversation.id);
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    if (!showSearch) return;

    const trimmed = searchQuery.trim();
    if (trimmed.length < 1) {
      setSearchResults([]);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    setSearchError(null);

    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await usersAPI.searchUsers(trimmed);
        const currentUserId = localStorage.getItem('userId');
        const results = Array.isArray(response.data) ? response.data : [];
        setSearchResults(results.filter((user: SearchUser) => user.id !== currentUserId));
      } catch (error: any) {
        setSearchError(error.response?.data?.error || 'Unable to search right now. Try again soon.');
      } finally {
        setSearchLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery, showSearch]);

  const handleStartChat = async (userId: string) => {
    const conversation = await createConversation('human', userId);
    if (conversation) {
      setShowSearch(false);
      setSearchQuery('');
      setSearchResults([]);
      setSearchError(null);
    }
  };

  const handleCreateAI = async (personality: string) => {
    try {
      setIsCreatingAI(true);
      setAIError(null);
      await createConversation('ai', undefined, { personality });
      setShowAIModal(false);
      resetPersonality();
    } catch (error: any) {
      setAIError(error.message || 'Failed to create AI conversation');
    } finally {
      setIsCreatingAI(false);
    }
  };

  const isChatOpen = Boolean(selectedConversation);

  return (
    <div className="flex h-screen w-full bg-[#f0f2f5]">
      {/* Sidebar */}
      <div
        className={`w-full md:w-96 lg:w-[420px] flex flex-col bg-[#f0f2f5] border-r border-[var(--wa-border)] ${
          isChatOpen ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="px-5 py-4 bg-[var(--wa-green)] text-white border-b border-[var(--wa-green-dark)]">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-wide">Nexus</h1>
            <span className="text-xs opacity-80">Online</span>
          </div>
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="flex-1 px-4 py-2 bg-[var(--wa-accent)] text-white rounded-full hover:bg-[var(--wa-accent-dark)] transition-colors text-sm font-semibold"
            >
              + New Chat
            </button>
            <button
              onClick={() => setShowAIModal(true)}
              className="flex-1 px-4 py-2 bg-white/15 text-white rounded-full hover:bg-white/25 transition-colors text-sm font-semibold"
              title="Start AI conversation"
            >
              🤖 AI
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="px-4 py-3 border-b border-[var(--wa-border)] bg-white">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name..."
              className="w-full px-4 py-2.5 bg-[#f7f9fa] border border-[#e3e6e8] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--wa-accent)] text-sm"
            />
            {searchLoading && (
              <p className="text-xs text-gray-500 mt-2">Searching...</p>
            )}
            {searchError && (
              <p className="text-xs text-red-600 mt-2">{searchError}</p>
            )}
            {!searchLoading && searchQuery.trim().length > 0 && searchResults.length === 0 && !searchError && (
              <p className="text-xs text-gray-500 mt-2">
                User not found. Ask them to join Nexus!
              </p>
            )}
            {searchResults.length > 0 && (
              <div className="mt-3 max-h-64 overflow-y-auto rounded-xl border border-[#e9edef]">
                {searchResults.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => handleStartChat(user.id)}
                    className="w-full px-4 py-3 flex items-center gap-3 bg-white hover:bg-[#f7f9fa] transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#dfe7e2] flex items-center justify-center text-[#075e54] font-semibold">
                      {user.username?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{user.username}</p>
                      {user.bio && <p className="text-xs text-gray-500 truncate">{user.bio}</p>}
                    </div>
                    <span className="text-xs text-[#128c7e] font-semibold">Chat</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <ConversationList />
      </div>

      {/* AI Modal */}
      {showAIModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
            <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Create AI Chat</h2>
              <button
                onClick={() => {
                  setShowAIModal(false);
                  resetPersonality();
                  setAIError(null);
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              {aiError && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
                  {aiError}
                </div>
              )}
              <PersonalitySelector
                onSelect={handleCreateAI}
                onClose={() => {
                  setShowAIModal(false);
                  resetPersonality();
                  setAIError(null);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className={`${isChatOpen ? 'flex' : 'hidden md:flex'} flex-1 w-full`}>
        <ChatWindow onBack={clearSelectedConversation} />
      </div>
    </div>
  );
}

export default ChatPage;
