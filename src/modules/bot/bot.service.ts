import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class BotService {
  private readonly logger = new Logger(BotService.name);

  describe(): string {
    const message = "Discord bot is managed as standalone runtime via src/bot.ts";
    this.logger.debug(message);
    return message;
  }
}
