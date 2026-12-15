import React from 'react';
import BlockingUI from './BlockingUI.js';

interface User {
  id: string;
  username: string;
  avatar?: string;
  email: string;
  bio?: string;
  isOnline?: boolean;
}

interface UserCardProps {
  user: User;
  onMessageClick?: () => void;
  onBlockStatusChange?: (isBlocked: boolean) => void;
}

export function UserCard({ user, onMessageClick, onBlockStatusChange }: UserCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
            {user.username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{user.username}</h3>
              {user.isOnline && (
                <span className="inline-block w-2 h-2 bg-green-500 rounded-full"></span>
              )}
            </div>
            <p className="text-sm text-gray-600">{user.email}</p>
            {user.bio && <p className="text-sm text-gray-500 mt-1">{user.bio}</p>}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <button
          onClick={onMessageClick}
          className="flex-1 px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors text-sm font-medium"
        >
          💬 Message
        </button>
        <div className="flex-1">
          <BlockingUI user={user} onBlockStatusChange={onBlockStatusChange} />
        </div>
      </div>
    </div>
  );
}

export default UserCard;
