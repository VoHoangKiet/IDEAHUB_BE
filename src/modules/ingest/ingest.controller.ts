import { Body, Controller, Headers, Post, UnauthorizedException } from "@nestjs/common";
import { IsArray, IsISO8601, IsOptional, IsString, IsUrl, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { MessageService } from "../core/message.service.js";
import { AuditService } from "../core/audit.service.js";
import { MetricsService } from "../core/metrics.service.js";

class AttachmentDto {
  @IsUrl()
  url!: string;

  @IsString()
  @IsOptional()
  name?: string;
}

class IngestMessageDto {
  @IsString()
  discordMessageId!: string;
  @IsString()
  discordChannelId!: string;
  @IsString()
  discordGuildId!: string;
  @IsString()
  authorId!: string;
  @IsString()
  authorName!: string;
  @IsString()
  content!: string;
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments!: AttachmentDto[];
  @IsISO8601()
  messageCreatedAt!: string;
}

@Controller("api/ingest")
export class IngestController {
  constructor(
    private readonly messageService: MessageService,
    private readonly audit: AuditService,
    private readonly metrics: MetricsService
  ) {}

  @Post("discord/message")
  async ingestDiscordMessage(
    @Headers("x-bot-signature") signature: string | undefined,
    @Body() body: IngestMessageDto
  ) {
    const payload = JSON.stringify(body);
    const expected = this.messageService.buildSignature(payload);
    if (!signature || signature !== expected) {
      this.metrics.inc("ingestRejected");
      throw new UnauthorizedException("Invalid signature");
    }
    const result = await this.messageService.ingest({
      ...body,
      attachments: (body.attachments ?? []).map((item) => ({ url: item.url, name: item.name ?? "" }))
    });
    this.metrics.inc("ingestAccepted");
    await this.audit.write({
      action: "discord_message_ingested",
      entityType: "message",
      entityId: body.discordMessageId,
      metadata: { messageId: result.messageId, inserted: result.inserted }
    });
    return { accepted: true, ...result };
  }
}
