import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { EmbeddingService } from './embedding.service';
import { toSql } from 'pgvector';

@Injectable()
export class RagService {
  constructor(
    private readonly db: DatabaseService,
    private readonly embeddingService: EmbeddingService,
  ) {}

  async retrieveRelevantContext(query: string, limit: number = 3): Promise<string> {
    // 1. Generate embedding for the user's query
    const queryEmbedding = await this.embeddingService.generateEmbedding(query);

    // 2. Search PostgreSQL (pgvector) for similar knowledge base documents
    // Using <=> for cosine distance which is typical for OpenAI embeddings
    const queryText = `
      SELECT content, metadata, 1 - (embedding <=> $1::vector) AS similarity
      FROM fitness_knowledge
      ORDER BY embedding <=> $1::vector
      LIMIT $2;
    `;
    
    // We use the direct query method because knowledge isn't strictly tenant-isolated right now,
    // or if it is, we'd use queryWithContext. For general fitness RAG, it's global knowledge.
    const results = await this.db.query(queryText, [toSql(queryEmbedding), limit]);

    if (!results || results.length === 0) {
      return '';
    }

    // 3. Combine retrieved context into a single string
    const contextStr = results
      .map((row: any, i: number) => `Context ${i + 1}:\n${row.content}`)
      .join('\n\n');

    return contextStr;
  }
}
