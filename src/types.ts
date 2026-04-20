export type RoleCode = "owner" | "admin" | "viewer";

export interface JwtPayload {
  userId: string;
  email: string;
  roles: RoleCode[];
}

export interface NormalizedMessageEvent {
  discordMessageId: string;
  discordChannelId: string;
  discordGuildId: string;
  authorId: string;
  authorName: string;
  content: string;
  attachments: Array<{ url: string; name: string }>;
  messageCreatedAt: string;
}
