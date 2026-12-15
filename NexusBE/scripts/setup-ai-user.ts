import { db } from '../src/config/database.js';
import { users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

const AI_USER_ID = '00000000-0000-0000-0000-000000000001';

async function setupAIUser() {
  try {
    console.log('🤖 Setting up AI system user...');

    // Check if AI user already exists
    const existingUser = await db.select().from(users).where(eq(users.id, AI_USER_ID));

    if (existingUser.length > 0) {
      console.log('✅ AI user already exists!');
      process.exit(0);
    }

    // Insert AI user
    await db.insert(users).values({
      id: AI_USER_ID,
      username: 'Nexus AI',
      email: 'ai@nexus.local',
      bio: 'AI Assistant - Available 24/7',
      isOnline: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('✅ AI user created successfully!');
    console.log(`   ID: ${AI_USER_ID}`);
    console.log('   Username: Nexus AI');
    console.log('   Email: ai@nexus.local');

    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to setup AI user:', error);
    process.exit(1);
  }
}

setupAIUser();
