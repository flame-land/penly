import { DiscordSDK } from "@discord/embedded-app-sdk";
window.PEN_DISCORD_SDK_FACTORY = applicationId => new DiscordSDK(applicationId);
const meta = document.querySelector('meta[name="discord-client-id"]');
window.PEN_DISCORD_CONFIG = window.PEN_DISCORD_CONFIG || { applicationId: meta?.content || "" };
