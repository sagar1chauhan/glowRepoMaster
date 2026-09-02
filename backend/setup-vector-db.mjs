import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgrespassword@localhost:5433/glowrep',
});

async function setupVectorDb() {
  const client = await pool.connect();
  try {
    console.log('Enabling pgvector extension...');
    await client.query('CREATE EXTENSION IF NOT EXISTS vector;');
    
    console.log('Creating fitness_knowledge table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS fitness_knowledge (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        metadata JSONB,
        embedding vector(1536) -- OpenAI text-embedding-3-small uses 1536 dimensions
      );
    `);
    
    // We can skip HNSW index for now or create it
    console.log('Creating HNSW index on fitness_knowledge table for faster search...');
    await client.query(`
      CREATE INDEX IF NOT EXISTS fitness_knowledge_embedding_idx 
      ON fitness_knowledge USING hnsw (embedding vector_cosine_ops);
    `);
    
    console.log('Vector database setup complete!');
  } catch (error) {
    console.error('Error setting up vector database:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

setupVectorDb();
