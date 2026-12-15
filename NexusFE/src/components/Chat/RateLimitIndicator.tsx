import React, { useEffect, useState } from 'react';
import { getSocket } from '../../services/socket.js';
import { logger } from '../../utils/logger.js';

interface RateLimitStatus {
  remaining: number;
  limit: number;
  resetAt: Date | null;
  isLimited: boolean;
}

export function RateLimitIndicator() {
  const [status, setStatus] = useState<RateLimitStatus>({
    remaining: 60,
    limit: 60,
    resetAt: null,
    isLimited: false,
  });
  const [countdownText, setCountdownText] = useState('');

  useEffect(() => {
    const socket = getSocket();

    // Listen for rate limit updates from server
    socket?.on('ai_rate_limit', (data: any) => {
      setStatus({
        remaining: data.remaining,
        limit: 60,
        resetAt: data.resetAt ? new Date(data.resetAt) : null,
        isLimited: data.remaining === 0,
      });
    });

    return () => {
      socket?.off('ai_rate_limit');
    };
  }, []);

  // Update countdown timer
  useEffect(() => {
    if (!status.isLimited || !status.resetAt) return;

    const updateCountdown = () => {
      const now = new Date();
      const diff = Math.max(0, Math.floor((status.resetAt!.getTime() - now.getTime()) / 1000));

      if (diff > 0) {
        setCountdownText(`Resets in ${diff}s`);
      } else {
        setCountdownText('Resetting...');
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [status.isLimited, status.resetAt]);

  const percentage = (status.remaining / status.limit) * 100;
  let colorClass = 'bg-green-500'; // Green
  let textColorClass = 'text-green-700';

  if (percentage <= 10) {
    colorClass = 'bg-red-500'; // Red
    textColorClass = 'text-red-700';
  } else if (percentage <= 30) {
    colorClass = 'bg-yellow-500'; // Yellow
    textColorClass = 'text-yellow-700';
  }

  return (
    <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
      <div className="flex items-center gap-3">
        <span className={`text-sm font-medium ${textColorClass}`}>
          🤖 AI Requests: {status.remaining}/{status.limit}
        </span>

        <div className="flex-1 max-w-xs">
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full ${colorClass} transition-all duration-300`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {status.isLimited && (
          <span className="text-xs font-semibold text-red-600">
            {countdownText}
          </span>
        )}

        {percentage <= 30 && !status.isLimited && (
          <span className="text-xs text-yellow-600">⚠️ Low quota</span>
        )}
      </div>
    </div>
  );
}

export default RateLimitIndicator;
