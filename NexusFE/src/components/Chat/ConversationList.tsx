import React from 'react';
import { useConversationStore } from '../../stores/useConversationStore.js';
import { formatRelativeTime, formatMessagePreview } from '../../utils/formatters.js';

interface Conversation {
  id: string;
  type: 'human' | 'ai' | 'hybrid';
  title?: string;
  participants: any[];
  lastMessage?: {
    content: string;
    sentAt: string;
    senderId: string;
  };
  unreadCount?: number;
  createdAt: string;
  updatedAt: string;
}

export function ConversationList() {
  const { conversations, selectedConversation, selectConversation, loading } = useConversationStore();

  return (
    <div className="w-full h-full flex flex-col bg-white border-r border-[var(--wa-border)]">
      <div className="px-5 py-3 border-b border-[var(--wa-border)] bg-[#f7f9fa]">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Messages</h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Loading conversations...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center px-8">
            <p className="text-gray-500">No conversations yet. Search for users to start chatting!</p>
          </div>
        ) : (
          <div className="divide-y divide-[#eef1f3]">
            {conversations.map((conversation: Conversation) => {
              const isSelected = selectedConversation?.id === conversation.id;
              const otherUser = conversation.participants.find((p) => p.id !== localStorage.getItem('userId'));

              return (
                <button
                  key={conversation.id}
                  onClick={() => selectConversation(conversation)}
                  className={`w-full px-5 py-3 text-left transition-colors hover:bg-[#f7f9fa] ${
                    isSelected ? 'bg-[#e9f5ef] border-l-4 border-[#25d366]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {otherUser?.avatar ? (
                      <img
                        src={otherUser.avatar}
                        alt={otherUser.username}
                        className="w-10 h-10 rounded-full flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#dfe7e2] flex items-center justify-center text-[#075e54] font-bold flex-shrink-0">
                        {otherUser?.username?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-gray-900 truncate">
                          {otherUser?.username || 'Unknown'}
                        </h3>
                        {otherUser?.isOnline && <div className="w-2 h-2 bg-[#25d366] rounded-full flex-shrink-0" />}
                      </div>
                      {conversation.lastMessage && (
                        <p className="text-sm text-gray-600 truncate">
                          {formatMessagePreview(conversation.lastMessage.content)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="text-xs text-gray-500">
                        {formatRelativeTime(conversation.lastMessage?.sentAt || conversation.updatedAt)}
                      </span>
                      {conversation.unreadCount && conversation.unreadCount > 0 && (
                        <span className="px-2 py-1 bg-[#25d366] text-white text-xs rounded-full min-w-max">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default ConversationList;
