import React, { useState, useEffect } from 'react';
import BlockingUI from './BlockingUI.js';

interface BlockedUser {
  id: string;
  username: string;
  avatar?: string;
  email: string;
  blockedAt: string;
}

export function BlockedUsersList() {
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    fetchBlockedUsers();
  }, []);

  const fetchBlockedUsers = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:3000/api/block/list', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setBlockedUsers(data.data || []);
    } catch (error) {
      console.error('Failed to fetch blocked users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBlockStatusChange = () => {
    fetchBlockedUsers();
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Blocked Users</h2>
        <p className="text-gray-600">Manage your blocked users list</p>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Loading blocked users...</p>
        </div>
      ) : blockedUsers.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-500">You haven't blocked any users yet</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {blockedUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{user.username}</h3>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Blocked on {new Date(user.blockedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="ml-4">
                <BlockingUI user={user} onBlockStatusChange={handleBlockStatusChange} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default BlockedUsersList;
