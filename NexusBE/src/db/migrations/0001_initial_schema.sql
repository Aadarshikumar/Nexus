CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" varchar(255) UNIQUE NOT NULL,
	"email" varchar(255) UNIQUE NOT NULL,
	"google_id" varchar(255),
	"avatar" text,
	"bio" text,
	"is_online" boolean DEFAULT false,
	"last_seen" timestamp,
	"password_hash" varchar(255),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);

CREATE TABLE IF NOT EXISTS "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" conversation_type NOT NULL,
	"title" varchar(255),
	"created_by" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	FOREIGN KEY ("created_by") REFERENCES "users"("id")
);

CREATE TABLE IF NOT EXISTS "conversation_participants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"conversation_id" uuid NOT NULL,
	"last_read_at" timestamp,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	FOREIGN KEY ("user_id") REFERENCES "users"("id"),
	FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id"),
	UNIQUE("user_id", "conversation_id")
);

CREATE TABLE IF NOT EXISTS "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"content" text NOT NULL,
	"status" message_status DEFAULT 'sent',
	"sent_at" timestamp DEFAULT now() NOT NULL,
	"read_at" timestamp,
	"edited_at" timestamp,
	"deleted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id"),
	FOREIGN KEY ("sender_id") REFERENCES "users"("id")
);

CREATE TABLE IF NOT EXISTS "ai_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL UNIQUE,
	"personality" ai_personality NOT NULL,
	"context_summary" text,
	"message_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id")
);

CREATE TABLE IF NOT EXISTS "blocked_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"blocker_id" uuid NOT NULL,
	"blocked_id" uuid NOT NULL,
	"blocked_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	FOREIGN KEY ("blocker_id") REFERENCES "users"("id"),
	FOREIGN KEY ("blocked_id") REFERENCES "users"("id"),
	UNIQUE("blocker_id", "blocked_id")
);

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL UNIQUE,
	"auth" varchar(255) NOT NULL,
	"p256dh" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	FOREIGN KEY ("user_id") REFERENCES "users"("id")
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS "idx_conversations_created_by" ON "conversations"("created_by");
CREATE INDEX IF NOT EXISTS "idx_messages_conversation_id" ON "messages"("conversation_id");
CREATE INDEX IF NOT EXISTS "idx_messages_sender_id" ON "messages"("sender_id");
CREATE INDEX IF NOT EXISTS "idx_users_username" ON "users"("username");
CREATE INDEX IF NOT EXISTS "idx_conversation_participants_user_id" ON "conversation_participants"("user_id");
CREATE INDEX IF NOT EXISTS "idx_conversation_participants_conversation_id" ON "conversation_participants"("conversation_id");

-- Create enums
CREATE TYPE conversation_type AS ENUM ('human', 'ai', 'hybrid');
CREATE TYPE message_status AS ENUM ('sent', 'delivered', 'read');
CREATE TYPE ai_personality AS ENUM ('assistant', 'mentor', 'creative', 'analyst');
