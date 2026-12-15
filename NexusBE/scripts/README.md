# NexusBE Setup Scripts

This directory contains setup and utility scripts for Nexus Backend.

## Available Scripts

### setup-ai-user.ts
Sets up the special AI system user in the database.

**Usage:**
```bash
npm run setup:ai
# Or manually:
node -r tsx scripts/setup-ai-user.ts
```

**What it does:**
- Creates AI system user with fixed UUID: `00000000-0000-0000-0000-000000000001`
- Username: "Nexus AI"
- Email: "ai@nexus.local"
- Sets as always online
- Idempotent (safe to run multiple times)

**When to run:**
- After initial database setup (Week 5)
- Only needs to run once per database

**Output:**
```
✅ AI user created successfully!
   ID: 00000000-0000-0000-0000-000000000001
   Username: Nexus AI
   Email: ai@nexus.local
```

---

## Future Scripts
- Database migrations
- Seed data
- Cache warming
- Performance profiling
