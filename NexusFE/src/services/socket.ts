import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config.js';

let socket: Socket | null = null;

/**
 * Initialize Socket.IO connection with authentication
 */
export function initSocket(): Socket {
  if (socket?.connected) {
    return socket;
  }

  const token = localStorage.getItem('authToken');

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  socket.on('connect', () => {
    console.log('Connected to server:', socket?.id);
  });

  socket.on('disconnect', () => {
    console.log('Disconnected from server');
  });

  socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
}

/**
 * Get existing socket connection
 */
export function getSocket(): Socket | null {
  return socket;
}

/**
 * Send message event
 */
export function sendMessage(conversationId: string, content: string) {
  if (!socket) return;
  socket.emit('send_message', { conversationId, content });
}

/**
 * Join conversation room
 */
export function joinConversation(conversationId: string) {
  if (!socket) return;
  socket.emit('join_conversation', { conversationId });
}

/**
 * Leave conversation room
 */
export function leaveConversation(conversationId: string) {
  if (!socket) return;
  socket.emit('leave_conversation', { conversationId });
}

/**
 * Typing indicator events
 */
export function startTyping(conversationId: string) {
  if (!socket) return;
  socket.emit('typing_start', { conversationId });
}

export function stopTyping(conversationId: string) {
  if (!socket) return;
  socket.emit('typing_end', { conversationId });
}

/**
 * Mark message as read
 */
export function markAsRead(messageId: string) {
  if (!socket) return;
  socket.emit('mark_read', { messageId });
}

/**
 * Update user status
 */
export function updateUserStatus(isOnline: boolean) {
  if (!socket) return;
  socket.emit('user_status', { isOnline });
}

/**
 * Listen to events
 */
export function onNewMessage(callback: (message: any) => void) {
  if (!socket) return;
  socket.on('new_message', callback);
}

export function onUserTyping(callback: (data: any) => void) {
  if (!socket) return;
  socket.on('user_typing', callback);
}

export function onMessageRead(callback: (data: any) => void) {
  if (!socket) return;
  socket.on('message_read', callback);
}

export function onAIResponse(callback: (response: any) => void) {
  if (!socket) return;
  socket.on('ai_response', callback);
}

export function onUserOnline(callback: (data: any) => void) {
  if (!socket) return;
  socket.on('user_online', callback);
}

export function onUserOffline(callback: (data: any) => void) {
  if (!socket) return;
  socket.on('user_offline', callback);
}

/**
 * Disconnect socket
 */
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
