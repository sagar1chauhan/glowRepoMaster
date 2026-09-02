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
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const rag_service_1 = require("./rag.service");
const embedding_service_1 = require("./embedding.service");
let AiService = class AiService {
    ragService;
    embeddingService;
    constructor(ragService, embeddingService) {
        this.ragService = ragService;
        this.embeddingService = embeddingService;
    }
    async generateCoachResponse(userMessage) {
        try {
            const context = await this.ragService.retrieveRelevantContext(userMessage);
            const systemPrompt = `You are a professional AI fitness coach for GlowRep.
Your goal is to provide personalized, accurate, and safe fitness and nutrition advice.
Always be encouraging, concise, and easy to understand.

Here is some retrieved knowledge from the GlowRep database to help you answer the user's question:
---
${context || 'No specific knowledge found in the database for this query.'}
---

Base your answer strictly on the provided context if it's relevant. If the context is empty or irrelevant, you can use your general fitness knowledge but keep it standard and safe. 
Do not provide medical diagnosis.
`;
            const openai = this.embeddingService.getOpenAiClient();
            const completion = await openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userMessage },
                ],
                temperature: 0.7,
            });
            return completion.choices[0].message.content || 'Sorry, I am unable to process your request at the moment.';
        }
        catch (error) {
            console.error('Error generating AI response:', error);
            throw new common_1.InternalServerErrorException('AI Coach is temporarily unavailable');
        }
    }
};
exports.AiService = AiService;
exports.AiService = AiService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [rag_service_1.RagService,
        embedding_service_1.EmbeddingService])
], AiService);
//# sourceMappingURL=ai.service.js.map