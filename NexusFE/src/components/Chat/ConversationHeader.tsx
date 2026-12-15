import React from 'react';
import { formatLastSeen } from '../../utils/formatters.js';

interface Participant {
  id: string;
  username: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: string;
}

interface ConversationHeaderProps {
  participants: Participant[];
  conversationType: 'human' | 'ai' | 'hybrid';
  aiPersonality?: string;
  onBack?: () => void;
}

export function ConversationHeader({ participants, conversationType, aiPersonality, onBack }: ConversationHeaderProps) {
  const otherParticipants = participants.filter((p) => p.id !== localStorage.getItem('userId'));

  if (conversationType === 'ai') {
    return (
      <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-[var(--wa-green-dark)] bg-[var(--wa-green)] text-white">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="md:hidden text-white/90 text-lg" aria-label="Back to chats">
              ←
            </button>
          )}
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-lg">
            🤖
          </div>
          <div>
            <h2 className="font-semibold text-white">Nexus AI</h2>
            <p className="text-xs text-white/80">Always available</p>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="px-3 py-1 bg-white/15 text-white rounded-full text-xs font-semibold">
            {aiPersonality ? `AI: ${aiPersonality.charAt(0).toUpperCase() + aiPersonality.slice(1)}` : 'AI Chat'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b border-[var(--wa-green-dark)] bg-[var(--wa-green)] text-white">
      <div className="flex items-center gap-3">
        {onBack && (
          <button onClick={onBack} className="md:hidden text-white/90 text-lg" aria-label="Back to chats">
            ←
          </button>
        )}
        {otherParticipants[0]?.avatar ? (
          <img
            src={otherParticipants[0].avatar}
            alt={otherParticipants[0].username}
            className="w-9 h-9 rounded-full"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-white font-bold">
            {otherParticipants[0]?.username?.[0]?.toUpperCase() || 'U'}
          </div>
        )}

        <div>
          <h2 className="font-semibold text-white">{otherParticipants[0]?.username || 'Unknown'}</h2>
          <p className="text-xs text-white/80">
            {otherParticipants[0]?.isOnline ? (
              <span className="text-white">Online</span>
            ) : (
              <span>Last seen {formatLastSeen(otherParticipants[0]?.lastSeen)}</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex gap-4">
        {conversationType === 'hybrid' && (
          <div className="px-3 py-1 bg-white/15 text-white rounded-full text-xs font-semibold">
            AI Enabled
          </div>
        )}
      </div>
    </div>
  );
}

export default ConversationHeader;
