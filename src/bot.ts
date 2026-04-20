import crypto from "node:crypto";
import { Client, GatewayIntentBits, Events } from "discord.js";
import { env } from "./common/config/env.js";

function signature(payload: string): string {
  return crypto.createHmac("sha256", env.BOT_INGEST_SHARED_SECRET).update(payload).digest("hex");
}

async function sendIngest(event: Record<string, unknown>): Promise<void> {
  if (!env.DISCORD_INGEST_URL) {
    throw new Error("DISCORD_INGEST_URL is not configured");
  }
  const body = JSON.stringify(event);
  const res = await fetch(env.DISCORD_INGEST_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-bot-signature": signature(body)
    },
    body
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ingest failed (${res.status}): ${text}`);
  }
}

if (!env.DISCORD_BOT_TOKEN) {
  throw new Error("DISCORD_BOT_TOKEN is required to run bot");
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

client.on(Events.ClientReady, (readyClient) => {
  console.log(`Discord bot logged in as ${readyClient.user.tag}`);
});

client.on(Events.MessageCreate, async (message) => {
  if (!message.guildId || message.author.bot) return;
  try {
    await sendIngest({
      discordMessageId: message.id,
      discordChannelId: message.channelId,
      discordGuildId: message.guildId,
      authorId: message.author.id,
      authorName: message.author.username,
      content: message.content ?? "",
      attachments: [...message.attachments.values()].map((item) => ({
        url: item.url,
        name: item.name ?? ""
      })),
      messageCreatedAt: message.createdAt.toISOString()
    });
  } catch (error) {
    console.error("Failed to forward message to ingest API", error);
  }
});

client.login(env.DISCORD_BOT_TOKEN).catch((error) => {
  console.error("Failed to login Discord bot", error);
  process.exit(1);
});
