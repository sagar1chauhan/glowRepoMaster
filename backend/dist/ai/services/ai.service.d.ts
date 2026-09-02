import { RagService } from './rag.service';
import { EmbeddingService } from './embedding.service';
export declare class AiService {
    private readonly ragService;
    private readonly embeddingService;
    constructor(ragService: RagService, embeddingService: EmbeddingService);
    generateCoachResponse(userMessage: string): Promise<string>;
}
