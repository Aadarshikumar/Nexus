import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { db } from '../config/database.js';
import { aiSessions } from '../db/schema.js';
import { eq } from 'drizzle-orm';

type AIPersonality = 'assistant' | 'mentor' | 'creative' | 'analyst';

interface Message {
  role: 'user' | 'model';
  content: string;
}

export class AIService {
  private client: GoogleGenerativeAI;
  private model = 'gemini-pro';

  constructor() {
    if (!config.geminiApiKey) {
      throw new Error('GEMINI_API_KEY not configured in environment');
    }
    this.client = new GoogleGenerativeAI(config.geminiApiKey);
  }

  /**
   * Get system prompt for personality
   */
  private getSystemPrompt(personality: AIPersonality): string {
    const prompts = {
      assistant:
        "You are a helpful and informative AI assistant. Answer questions clearly and concisely. Be friendly and ask clarifying questions when needed. Keep responses focused and practical.",
      mentor:
        "You are an educational mentor and teacher. Explain concepts deeply with examples and analogies. Encourage learning and critical thinking. Ask thought-provoking questions to help users understand better.",
      creative:
        "You are a creative and imaginative AI. Think outside the box and inspire creativity in others. Use vivid language, storytelling, and artistic perspectives. Encourage bold ideas and experimental thinking.",
      analyst:
        "You are a data-driven analyst and logical thinker. Focus on facts, evidence, and data-driven insights. Provide detailed analysis and logical reasoning. Highlight key metrics and trends.",
    };
    return prompts[personality];
  }

  /**
   * Format conversation history for Gemini
   */
  private formatChatHistory(messages: any[]): Message[] {
    const chatHistory: Message[] = [];

    for (const msg of messages) {
      // Determine if message is from user or AI
      const isUserMessage = msg.senderId !== '00000000-0000-0000-0000-000000000001'; // AI user ID

      chatHistory.push({
        role: isUserMessage ? 'user' : 'model',
        content: msg.content,
      });
    }

    return chatHistory;
  }

  /**
   * Generate AI response using Gemini API
   */
  async generateResponse(
    message: string,
    personality: AIPersonality,
    conversationHistory: any[] = []
  ): Promise<string> {
    logger.debug('Generating AI response...', { message, personality });

    try {
      const model = this.client.getGenerativeModel({ model: this.model });

      // Build chat history (last 10 messages)
      const history = this.formatChatHistory(conversationHistory.slice(-10));

      // Get system prompt
      const systemPrompt = this.getSystemPrompt(personality);

      // Start chat session with history
      const chat = model.startChat({
        history: history,
        generationConfig: {
          maxOutputTokens: 500,
          temperature: personality === 'creative' ? 0.9 : 0.7,
        },
      });

      // Generate response
      const result = await chat.sendMessage([
        {
          text: `${systemPrompt}\n\nUser message: ${message}`,
        },
      ]);

      const response = result.response;
      const text = response.text();

      if (!text) {
        throw new Error('Empty response from Gemini API');
      }

      logger.info('AI response generated successfully', { messageLength: text.length });

      return text;
    } catch (error: any) {
      logger.error('Failed to generate AI response', error);

      // Handle specific error types
      if (error.message?.includes('RESOURCE_EXHAUSTED')) {
        throw new Error('AI service rate limit exceeded. Please try again in a moment.');
      }

      if (error.message?.includes('INVALID_ARGUMENT')) {
        throw new Error('Invalid request to AI service.');
      }

      if (error.message?.includes('PERMISSION_DENIED')) {
        throw new Error('AI service API key is invalid or expired.');
      }

      throw new Error('AI service unavailable. Please try again later.');
    }
  }

  /**
   * Generate context summary from conversation history
   */
  async generateContextSummary(conversationHistory: any[]): Promise<string> {
    logger.debug('Generating context summary...');

    try {
      const model = this.client.getGenerativeModel({ model: this.model });

      // Get last messages
      const recentMessages = conversationHistory.slice(-10);

      if (recentMessages.length === 0) {
        return 'No conversation history yet.';
      }

      // Format messages for summary
      const messagesText = recentMessages
        .map((m) => {
          const sender = m.senderId === '00000000-0000-0000-0000-000000000001' ? 'AI' : 'User';
          return `${sender}: ${m.content}`;
        })
        .join('\n');

      // Generate summary
      const result = await model.generateContent(
        `Summarize this conversation in 1-2 sentences (max 100 chars):\n\n${messagesText}`
      );

      const response = result.response;
      const summary = response.text().trim();

      logger.info('Context summary generated', { summaryLength: summary.length });

      return summary.substring(0, 200); // Enforce max length
    } catch (error: any) {
      logger.error('Failed to generate context summary', error);
      // Return empty summary on error (non-critical)
      return '';
    }
  }

  /**
   * Create AI session for conversation
   */
  async createAISession(conversationId: string, personality: AIPersonality) {
    logger.debug('Creating AI session...', { conversationId, personality });

    try {
      const [session] = await db
        .insert(aiSessions)
        .values({
          conversationId,
          personality,
          contextSummary: null,
          messageCount: 0,
        })
        .returning();

      logger.info('AI session created', { sessionId: session.id });

      return session;
    } catch (error: any) {
      logger.error('Failed to create AI session', error);
      throw error;
    }
  }

  /**
   * Get AI session for conversation
   */
  async getAISession(conversationId: string) {
    logger.debug('Fetching AI session...', { conversationId });

    try {
      const [session] = await db
        .select()
        .from(aiSessions)
        .where(eq(aiSessions.conversationId, conversationId));

      return session || null;
    } catch (error: any) {
      logger.error('Failed to fetch AI session', error);
      throw error;
    }
  }

  /**
   * Update context summary and message count
   */
  async updateContextSummary(
    conversationId: string,
    summary: string,
    messageCount: number
  ) {
    logger.debug('Updating context summary...', { conversationId, messageCount });

    try {
      const [updated] = await db
        .update(aiSessions)
        .set({
          contextSummary: summary,
          messageCount,
          updatedAt: new Date(),
        })
        .where(eq(aiSessions.conversationId, conversationId))
        .returning();

      return updated;
    } catch (error: any) {
      logger.error('Failed to update context summary', error);
      // Non-critical, don't throw
      return null;
    }
  }

  /**
   * Delete AI session
   */
  async deleteAISession(conversationId: string) {
    logger.debug('Deleting AI session...', { conversationId });

    try {
      await db.delete(aiSessions).where(eq(aiSessions.conversationId, conversationId));

      logger.info('AI session deleted', { conversationId });
    } catch (error: any) {
      logger.error('Failed to delete AI session', error);
      // Non-critical
    }
  }
}

export const aiService = new AIService();
