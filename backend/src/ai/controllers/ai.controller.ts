import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { AiService } from '../services/ai.service';
import { ChatDto } from '../dto/chat.dto';

@Controller('api/ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('coach')
  @HttpCode(HttpStatus.OK)
  async chatWithCoach(@Body() chatDto: ChatDto) {
    const response = await this.aiService.generateCoachResponse(chatDto.message);
    return {
      success: true,
      data: {
        reply: response,
      },
    };
  }
}
