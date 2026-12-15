import React, { useState, useEffect } from 'react';

interface User {
  id: string;
  username: string;
  avatar?: string;
  email: string;
}

interface BlockingUIProps {
  user: User;
  onBlockStatusChange?: (isBlocked: boolean) => void;
}

export function BlockingUI({ user, onBlockStatusChange }: BlockingUIProps) {
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const token = localStorage.getItem('authToken');

  useEffect(() => {
    checkBlockStatus();
  }, [user.id]);

  const checkBlockStatus = async () => {
    try {
      const response = await fetch(`http://localhost:3000/api/block/${user.id}/check`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      const data = await response.json();
      setIsBlocked(data.isBlocked);
    } catch (error) {
      console.error('Failed to check block status:', error);
    }
  };

  const handleBlockUser = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3000/api/block/${user.id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        setIsBlocked(true);
        setShowConfirm(false);
        onBlockStatusChange?.(true);
        alert(`${user.username} has been blocked`);
      }
    } catch (error) {
      console.error('Failed to block user:', error);
      alert('Failed to block user');
    } finally {
      setLoading(false);
    }
  };

  const handleUnblockUser = async () => {
    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3000/api/block/${user.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setIsBlocked(false);
        onBlockStatusChange?.(false);
        alert(`${user.username} has been unblocked`);
      }
    } catch (error) {
      console.error('Failed to unblock user:', error);
      alert('Failed to unblock user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      {isBlocked ? (
        <button
          onClick={handleUnblockUser}
          disabled={loading}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:bg-gray-400 transition-colors text-sm font-medium"
        >
          {loading ? 'Unblocking...' : '✓ Unblock User'}
        </button>
      ) : (
        <>
          <button
            onClick={() => setShowConfirm(true)}
            disabled={loading}
            className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:bg-gray-400 transition-colors text-sm font-medium"
          >
            {loading ? 'Blocking...' : '🚫 Block User'}
          </button>

          {showConfirm && (
            <div className="absolute top-12 right-0 bg-white rounded-lg shadow-xl p-4 z-50 min-w-max border border-gray-200">
              <p className="text-sm font-semibold text-gray-900 mb-3">
                Block <span className="text-red-600">{user.username}</span>?
              </p>
              <p className="text-xs text-gray-600 mb-4">
                You won't be able to message them or see their activity.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleBlockUser}
                  disabled={loading}
                  className="flex-1 px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:bg-gray-400 text-sm font-medium transition-colors"
                >
                  Block
                </button>
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 px-3 py-2 bg-gray-300 text-gray-900 rounded hover:bg-gray-400 text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default BlockingUI;
