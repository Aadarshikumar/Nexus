import { useEffect, useState } from 'react';
import { useConversationStore } from '../../stores/useConversationStore.js';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { useOnlineStore } from '../../stores/useOnlineStore.js';
import { useAIStore } from '../../stores/useAIStore.js';
import { getSocket } from '../../services/socket.js';
import { ConversationHeader } from './ConversationHeader.js';
import MessageList from './MessageList.js';
import MessageInput from './MessageInput.js';

export function ChatWindow({ onBack }: { onBack?: () => void }) {
  const { selectedConversation } = useConversationStore();
  const { messages, loading, hasMore, fetchMessages } = useMessageStore();
  const { getTypingUsers } = useOnlineStore();
  const { rateLimitRemaining, updateRateLimit } = useAIStore();
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleError = (errorData: any) => {
      if (errorData.message?.includes('rate limit') || errorData.message?.includes('AI request limit')) {
        setIsRateLimited(true);
        if (errorData.remaining !== undefined) {
          updateRateLimit(errorData.remaining, errorData.resetAt || null);
        }
        setError('AI request limit exceeded. Please wait before sending another message.');
      } else {
        setError(errorData.message || 'An error occurred');
      }

      setTimeout(() => setError(null), 5000);
    };

    socket.on('error', handleError);
    socket.on('ai_error', handleError);

    return () => {
      socket.off('error', handleError);
      socket.off('ai_error', handleError);
    };
  }, [updateRateLimit]);

  useEffect(() => {
    if (selectedConversation) {
      setPage(1);
      setError(null);
      setIsRateLimited(false);
      fetchMessages(selectedConversation.id, 1);
    }
  }, [selectedConversation?.id, fetchMessages]);

  const handleLoadMore = () => {
    const nextPage = page + 1;
    if (selectedConversation) {
      fetchMessages(selectedConversation.id, nextPage);
      setPage(nextPage);
    }
  };

  if (!selectedConversation) {
    return (
      <div className="flex-1 min-w-0 w-full h-full flex items-center justify-center wa-chat-bg">
        <p className="text-gray-600 text-center">Select a conversation to start chatting</p>
      </div>
    );
  }

  const typingUsers = getTypingUsers(selectedConversation.id);
  const participantMap = new Map(selectedConversation.participants.map((p) => [p.id, p.username]));
  const isAIConversation = selectedConversation.type === 'ai';

  return (
    <div className="flex flex-col flex-1 min-w-0 w-full h-full overflow-hidden wa-chat-bg">
      <ConversationHeader
        participants={selectedConversation.participants}
        conversationType={selectedConversation.type}
        aiPersonality={isAIConversation ? (selectedConversation as any).aiSession?.personality : undefined}
        onBack={onBack}
      />
      {error && (
        <div className="px-6 py-3 bg-red-100 text-red-700 border-b border-red-200 flex-shrink-0">
          <p className="text-sm">{error}</p>
        </div>
      )}
      <MessageList
        messages={messages}
        loading={loading}
        hasMore={hasMore}
        onLoadMore={handleLoadMore}
        conversationId={selectedConversation.id}
      />
      <MessageInput
        conversationId={selectedConversation.id}
        conversationType={selectedConversation.type}
        typingUsers={typingUsers}
        participantUsernames={participantMap}
        rateLimitRemaining={isAIConversation ? rateLimitRemaining : undefined}
        isRateLimited={isAIConversation && isRateLimited}
      />
    </div>
  );
}

export default ChatWindow;
