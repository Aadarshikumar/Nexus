import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../config/database.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { config } from '../config/env.js';
import { logger } from '../utils/logger.js';

export interface AuthPayload {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

export class AuthService {
  /**
   * Register user with username and password
   */
  async registerUser(username: string, email: string, password: string) {
    logger.debug('Registering user...', { username, email });

    try {
      const existingUser = await db.query.users.findFirst({
        where: (users, { or, eq }) =>
          or(eq(users.username, username), eq(users.email, email)),
      });

      if (existingUser) {
        const message =
          existingUser.username === username
            ? 'Username already exists'
            : 'Email already registered';
        throw new Error(message);
      }

      const hashedPassword = await bcryptjs.hash(password, 10);

      const newUser = await db
        .insert(users)
        .values({
          username,
          email,
          passwordHash: hashedPassword,
        })
        .returning();

      if (!newUser[0]) throw new Error('Failed to create user');

      const token = this.generateToken(newUser[0].id, email);

      logger.info('User registered successfully', { userId: newUser[0].id });

      return {
        user: {
          id: newUser[0].id,
          username: newUser[0].username,
          email: newUser[0].email,
        },
        token,
      };
    } catch (error) {
      logger.error('Registration failed', error);
      throw error;
    }
  }

  /**
   * Login user and return JWT token
   */
  async loginUser(email: string, password: string) {
    logger.debug('Logging in user...', { email });

    try {
      const user = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (!user) throw new Error('Invalid email or password');

      if (!user.passwordHash) throw new Error('Invalid authentication method');

      const isPasswordValid = await bcryptjs.compare(password, user.passwordHash);

      if (!isPasswordValid) throw new Error('Invalid email or password');

      const token = this.generateToken(user.id, email);

      logger.info('User logged in successfully', { userId: user.id });

      return {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
        },
        token,
      };
    } catch (error) {
      logger.error('Login failed', error);
      throw error;
    }
  }

  /**
   * Login or create user via Google OAuth
   */
  async googleLogin(email: string, username: string, googleId: string) {
    logger.debug('Google login', { email, googleId });

    try {
      let user = await db.query.users.findFirst({
        where: eq(users.email, email),
      });

      if (!user) {
        const newUser = await db
          .insert(users)
          .values({
            email,
            username: username || email.split('@')[0],
            googleId,
          })
          .returning();

        user = newUser[0];
        logger.info('New user created via Google', { userId: user.id });
      }

      const token = this.generateToken(user.id, email);

      return {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
        },
        token,
      };
    } catch (error) {
      logger.error('Google login failed', error);
      throw error;
    }
  }

  /**
   * Verify JWT token and return payload
   */
  verifyToken(token: string): AuthPayload {
    try {
      const decoded = jwt.verify(token, config.jwtSecret!) as AuthPayload;
      return decoded;
    } catch (error) {
      logger.error('Token verification failed', error);
      throw new Error('Invalid or expired token');
    }
  }

  /**
   * Generate JWT token
   */
  private generateToken(userId: string, email: string): string {
    const payload: AuthPayload = {
      sub: userId,
      email,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60, // 24 hours
    };

    return jwt.sign(payload, config.jwtSecret!);
  }
}

export const authService = new AuthService();
