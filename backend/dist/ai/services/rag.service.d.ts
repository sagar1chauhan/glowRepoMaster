import { DatabaseService } from '../../database/database.service';
import { EmbeddingService } from './embedding.service';
export declare class RagService {
    private readonly db;
    private readonly embeddingService;
    constructor(db: DatabaseService, embeddingService: EmbeddingService);
    retrieveRelevantContext(query: string, limit?: number): Promise<string>;
}
