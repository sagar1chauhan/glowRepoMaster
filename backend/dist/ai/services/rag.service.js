"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RagService = void 0;
const common_1 = require("@nestjs/common");
const database_service_1 = require("../../database/database.service");
const embedding_service_1 = require("./embedding.service");
const pgvector_1 = require("pgvector");
let RagService = class RagService {
    db;
    embeddingService;
    constructor(db, embeddingService) {
        this.db = db;
        this.embeddingService = embeddingService;
    }
    async retrieveRelevantContext(query, limit = 3) {
        const queryEmbedding = await this.embeddingService.generateEmbedding(query);
        const queryText = `
      SELECT content, metadata, 1 - (embedding <=> $1::vector) AS similarity
      FROM fitness_knowledge
      ORDER BY embedding <=> $1::vector
      LIMIT $2;
    `;
        const results = await this.db.query(queryText, [(0, pgvector_1.toSql)(queryEmbedding), limit]);
        if (!results || results.length === 0) {
            return '';
        }
        const contextStr = results
            .map((row, i) => `Context ${i + 1}:\n${row.content}`)
            .join('\n\n');
        return contextStr;
    }
};
exports.RagService = RagService;
exports.RagService = RagService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [database_service_1.DatabaseService,
        embedding_service_1.EmbeddingService])
], RagService);
//# sourceMappingURL=rag.service.js.map