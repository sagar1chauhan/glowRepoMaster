import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { RagService } from './rag.service';
import { EmbeddingService } from './embedding.service';

@Injectable()
export class AiService {
  constructor(
    private readonly ragService: RagService,
    private readonly embeddingService: EmbeddingService,
  ) {}

  async generateCoachResponse(userMessage: string): Promise<string> {
    try {
      // 1. Retrieve relevant fitness context from vector DB
      const context = await this.ragService.retrieveRelevantContext(userMessage);

      // 2. Prepare the prompt for the LLM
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

      // 3. Call OpenAI Chat API
      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini', // Changed from gpt-3.5-turbo to a modern valid model
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.7,
      });

      return completion.choices[0].message.content || 'Sorry, I am unable to process your request at the moment.';
    } catch (error) {
      console.error('Error generating AI response:', error);
      throw new InternalServerErrorException('AI Coach is temporarily unavailable');
    }
  }
}
