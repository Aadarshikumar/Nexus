export interface AuthPayload {
  sub: string; // user_id
  email: string;
  iat: number;
  exp: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

export interface ConversationWithParticipants {
  id: string;
  type: 'human' | 'ai' | 'hybrid';
  title?: string;
  createdBy: string;
  participants: User[];
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  status: 'sent' | 'delivered' | 'read';
  sentAt: Date;
  readAt?: Date;
  editedAt?: Date;
}
