import { AiService } from '../services/ai.service';
import { ChatDto } from '../dto/chat.dto';
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    chatWithCoach(chatDto: ChatDto): Promise<{
        success: boolean;
        data: {
            reply: string;
        };
    }>;
}
