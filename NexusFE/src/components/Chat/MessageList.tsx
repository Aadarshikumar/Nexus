import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { formatMessageTime } from '../../utils/formatters.js';

const AI_USER_ID = '00000000-0000-0000-0000-000000000001';

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  sender?: {
    id: string;
    username: string;
    avatar?: string;
  };
  content: string;
  status: 'sent' | 'delivered' | 'read';
  sentAt: string;
  readAt?: string;
  editedAt?: string;
  deletedAt?: string;
}

interface MessageListProps {
  messages: Message[];
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  conversationId: string;
}

export function MessageList({ messages, loading, hasMore, onLoadMore, conversationId }: MessageListProps) {
  const { markAsRead } = useMessageStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const messageRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
  const [undoDeleteId, setUndoDeleteId] = useState<string | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const messageId = entry.target.getAttribute('data-message-id');
            if (messageId) {
              markAsRead(messageId);
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    return () => observerRef.current?.disconnect();
  }, [markAsRead]);

  useEffect(() => {
    messages.forEach((msg) => {
      const el = messageRefsMap.current.get(msg.id);
      if (el && observerRef.current) {
        observerRef.current.observe(el);
      }
    });
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      onLoadMore();
    }
  }, [loading, hasMore, onLoadMore]);

  const currentUserId = localStorage.getItem('userId') || '';

  const handleEditMessage = useCallback((message: Message) => {
    setEditingId(message.id);
    setEditContent(message.content);
  }, []);

  const handleSaveEdit = useCallback(async (messageId: string) => {
    if (!editContent.trim()) return;

    try {
      const token = localStorage.getItem('authToken');
      await fetch(`http://localhost:3000/api/messages/${messageId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: editContent.trim() }),
      });
      setEditingId(null);
    } catch (error) {
      console.error('Failed to edit message:', error);
    }
  }, [editContent]);

  const handleDeleteMessage = useCallback(async (messageId: string) => {
    try {
      const token = localStorage.getItem('authToken');
      await fetch(`http://localhost:3000/api/messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      setUndoDeleteId(messageId);
      setTimeout(() => setUndoDeleteId(null), 5000);
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
  }, []);

  return (
    <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto p-4 md:p-6 flex flex-col gap-4 wa-chat-bg">
      {loading && messages.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500">Loading messages...</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-500">No messages yet. Start the conversation!</p>
        </div>
      ) : (
        <>
          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={loading}
              className="mx-auto px-4 py-2 text-sm text-blue-500 hover:text-blue-600 disabled:text-gray-400 transition-colors"
            >
              {loading ? 'Loading...' : 'Load earlier messages'}
            </button>
          )}

          {messages.map((message) => {
            const isOwnMessage = message.senderId === currentUserId;
            const isAIMessage = message.senderId === AI_USER_ID;
            const isDeleted = message.deletedAt;

            return (
              <div
                key={message.id}
                ref={(el) => {
                  if (el) messageRefsMap.current.set(message.id, el);
                }}
                data-message-id={message.id}
                className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                onMouseEnter={() => !isDeleted && setHoveredMessageId(message.id)}
                onMouseLeave={() => setHoveredMessageId(null)}
              >
                <div className="relative group">
                  <div
                    className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-2 rounded-lg shadow-sm ${
                      isDeleted
                        ? 'bg-gray-100 text-gray-400 italic'
                        : isOwnMessage
                        ? 'bg-[var(--wa-bubble-out)] text-gray-900'
                        : isAIMessage
                        ? 'bg-white text-gray-900 border-l-4 border-[var(--wa-accent)]'
                        : 'bg-white text-gray-900'
                    }`}
                  >
                    {!isOwnMessage && message.sender && !isDeleted && (
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs font-semibold opacity-75">{message.sender.username}</p>
                        {isAIMessage && (
                          <span className="bg-purple-500 text-white text-xs px-2 py-0.5 rounded">
                            🤖 AI
                          </span>
                        )}
                      </div>
                    )}

                    {editingId === message.id ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="flex-1 px-2 py-1 text-gray-900 rounded text-sm"
                          autoFocus
                        />
                        <button
                          onClick={() => handleSaveEdit(message.id)}
                          className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-2 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="break-words">{isDeleted ? 'This message was deleted' : message.content}</p>
                        <div className="flex items-center justify-end gap-2 mt-1 text-xs text-gray-500">
                          <span>{formatMessageTime(message.sentAt)}</span>
                          {message.editedAt && <span className="text-xs">(edited)</span>}
                          {isOwnMessage && !isDeleted && (
                            <span className={message.status === 'read' ? 'text-[#34b7f1]' : ''}>
                              {message.status === 'read' ? '✓✓' : message.status === 'delivered' ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {isOwnMessage && !isDeleted && hoveredMessageId === message.id && editingId !== message.id && (
                    <div className="absolute top-0 right-0 transform translate-x-full ml-2 flex gap-1 bg-white rounded-lg shadow-lg p-1 z-10">
                      <button
                        onClick={() => handleEditMessage(message)}
                        className="p-2 hover:bg-blue-100 rounded text-sm"
                        title="Edit message"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteMessage(message.id)}
                        className="p-2 hover:bg-red-100 rounded text-sm"
                        title="Delete message"
                      >
                        🗑️
                      </button>
                    </div>
                  )}

                  {isDeleted && undoDeleteId === message.id && (
                    <div className="text-xs text-center mt-2 text-blue-500">
                      Message deleted (undo available for 5 seconds)
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
}

export default MessageList;
