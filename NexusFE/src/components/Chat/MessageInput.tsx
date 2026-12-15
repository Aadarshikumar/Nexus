import React, { useState, useRef, useEffect } from 'react';
import { useMessageStore } from '../../stores/useMessageStore.js';
import { startTyping, stopTyping } from '../../services/socket.js';

interface MessageInputProps {
  conversationId: string;
  conversationType?: 'human' | 'ai' | 'hybrid';
  typingUsers?: string[];
  participantUsernames?: Map<string, string>;
  rateLimitRemaining?: number;
  isRateLimited?: boolean;
}

export function MessageInput({
  conversationId,
  conversationType = 'human',
  typingUsers = [],
  participantUsernames = new Map(),
  rateLimitRemaining,
  isRateLimited = false
}: MessageInputProps) {
  const [content, setContent] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { sendMessage } = useMessageStore();

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);

    if (!isTyping) {
      setIsTyping(true);
      startTyping(conversationId);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      stopTyping(conversationId);
    }, 3000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) return;

    await sendMessage(conversationId, content);
    setContent('');
    setIsTyping(false);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const typingUsernames = typingUsers
    .map((id) => participantUsernames.get(id))
    .filter(Boolean)
    .join(', ');

  return (
    <div className="w-full flex-shrink-0 px-4 md:px-6 py-3 border-t border-[var(--wa-border)] bg-[#f0f2f5]">
      {typingUsernames && (
        <p className="text-sm text-gray-500 mb-3 italic">
          {typingUsernames} {typingUsers.length === 1 ? 'is' : 'are'} typing...
        </p>
      )}

      {conversationType === 'ai' && rateLimitRemaining !== undefined && (
        <div className={`mb-3 text-sm px-3 py-2 rounded-lg ${
          isRateLimited
            ? 'bg-red-100 text-red-700'
            : rateLimitRemaining < 10
            ? 'bg-yellow-100 text-yellow-700'
            : 'bg-blue-100 text-blue-700'
        }`}>
          {isRateLimited
            ? 'AI request limit exceeded (60/min). Please wait before sending another message.'
            : `${rateLimitRemaining} AI requests remaining this minute`}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex w-full gap-3 items-end">
        <textarea
          value={content}
          onChange={handleChange}
          placeholder={isRateLimited ? 'Waiting for rate limit reset...' : 'Type a message...'}
          disabled={isRateLimited}
          className="flex-1 min-w-0 px-4 py-2 border border-[#d1d7db] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[var(--wa-accent)] resize-none disabled:bg-gray-100 disabled:cursor-not-allowed bg-white"
          rows={2}
          maxLength={5000}
        />
        <button
          type="submit"
          disabled={!content.trim() || isRateLimited}
          className="px-4 py-2 bg-[var(--wa-accent)] text-white rounded-full hover:bg-[var(--wa-accent-dark)] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isRateLimited ? '⏱️' : 'Send'}
        </button>
      </form>

      {content.length > 0 && <p className="text-xs text-gray-500 mt-2">{content.length}/5000</p>}
    </div>
  );
}

export default MessageInput;
