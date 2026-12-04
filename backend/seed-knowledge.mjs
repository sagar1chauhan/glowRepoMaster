import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import { toSql } from 'pgvector';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgrespassword@localhost:5433/glowrep',
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const sampleKnowledge = [
  {
    content: "GlowRep 4-Day Muscle Building Split: Day 1 - Upper Body (Bench Press 4x8, Barbell Rows 4x8, Overhead Press 3x10). Day 2 - Lower Body (Barbell Squats 4x8, Romanian Deadlifts 3x10, Leg Press 3x12). Day 3 - Rest/Active Recovery. Day 4 - Push/Chest & Triceps focus. Day 5 - Pull/Back & Biceps focus. Rest 48 hours between training the same muscle group.",
    category: "workout_plan"
  },
  {
    content: "GlowRep Nutrition & Hypertrophy Guidelines: For optimal muscle hypertrophy, consume 1.6 to 2.2 grams of protein per kilogram of bodyweight daily. Maintain a caloric surplus of 250-400 calories for clean bulking. Stay hydrated with at least 3-4 liters of water on intense training days.",
    category: "nutrition"
  },
  {
    content: "Bench Press Form Guide: Keep feet flat on the ground, maintain a slight arch in the lower back, retract shoulder blades together, grip the bar slightly wider than shoulder width. Lower bar with control to mid-chest/sternum level, pause for 0.5s, then drive explosively through your palms while exhaling.",
    category: "exercise_technique"
  },
  {
    content: "Recovery and Sleep Protocol: GlowRep emphasizes 7-9 hours of restorative sleep for muscle repair and central nervous system recovery. Take creatine monohydrate (3-5g daily) consistently to enhance muscular power and cellular hydration.",
    category: "recovery"
  }
];

async function seedKnowledge() {
  const client = await pool.connect();
  try {
    console.log('Generating embeddings and inserting knowledge chunks into fitness_knowledge...');

    for (const item of sampleKnowledge) {
      const embRes = await openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: item.content,
      });
      const embedding = embRes.data[0].embedding;

      await client.query(
        `INSERT INTO fitness_knowledge (content, metadata, embedding) VALUES ($1, $2, $3::vector)`,
        [item.content, JSON.stringify({ category: item.category }), toSql(embedding)]
      );
      console.log(`✓ Inserted [${item.category}]`);
    }

    console.log('Successfully seeded fitness_knowledge with vector embeddings!');
  } catch (error) {
    console.error('Error seeding knowledge:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

seedKnowledge();
