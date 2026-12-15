import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { useMessageStore } from './stores/useMessageStore.js';
import { useConversationStore } from './stores/useConversationStore.js';
import { useOnlineStore } from './stores/useOnlineStore.js';
import {
  initSocket,
  onNewMessage,
  onUserTyping,
  onMessageRead,
  onUserOnline,
  onUserOffline,
  updateUserStatus,
} from './services/socket.js';
import InstallPrompt from './components/Common/InstallPrompt.js';
import './index.css';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function App() {
  const { restoreSession, isAuthenticated } = useAuth();
  const { addMessage, updateMessageStatus } = useMessageStore();
  const { updateConversation } = useConversationStore();
  const { setUserTyping, updateUserStatus: updateOnlineStatus } = useOnlineStore();
  const isDevEnvironment = window.location.hostname === 'localhost' || window.location.port === '5173' || window.location.port === '5174';

  useEffect(() => {
    // Restore session on app load
    restoreSession();

    // In development, remove stale service workers so the browser uses the current bundle.
    if (isDevEnvironment && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((registration) => registration.unregister());
      });
      return;
    }

    // Register service worker in production only
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js')
        .then((reg) => console.log('Service Worker registered:', reg))
        .catch((err) => console.error('Service Worker registration failed:', err));
    }
  }, [restoreSession]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Initialize Socket.IO
    initSocket();

    // Listen for new messages
    onNewMessage((message) => {
      const currentUserId = localStorage.getItem('userId');
      if (message.senderId === currentUserId) {
        return;
      }
      addMessage(message);
      updateConversation(message.conversationId, {
        lastMessage: {
          content: message.content,
          sentAt: message.sentAt,
          senderId: message.senderId,
        },
      });
    });

    // Listen for typing indicators
    onUserTyping((data) => {
      setUserTyping(data.conversationId, data.userId, data.isTyping);
    });

    // Listen for read receipts
    onMessageRead((data) => {
      updateMessageStatus(data.messageId, data.status);
    });

    // Listen for user online status
    onUserOnline((data) => {
      updateOnlineStatus(data.userId, true);
    });

    // Listen for user offline status
    onUserOffline((data) => {
      updateOnlineStatus(data.userId, false);
    });

    // Handle page visibility for online status
    const handleVisibilityChange = () => {
      updateUserStatus(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Update status on mount
    updateUserStatus(true);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      updateUserStatus(false);
    };
  }, [isAuthenticated, addMessage, updateMessageStatus, updateConversation, setUserTyping, updateOnlineStatus]);

  return (
    <Router>
      <InstallPrompt />
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Routes */}
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Default & Catch-all */}
        <Route path="/" element={<Navigate to="/chat" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
}

export default App;
