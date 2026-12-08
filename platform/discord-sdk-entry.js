import { DiscordSDK } from "@discord/embedded-app-sdk";
window.PEN_DISCORD_SDK_FACTORY = applicationId => new DiscordSDK(applicationId);
const meta = document.querySelector('meta[name="discord-client-id"]');
const apiMeta = document.querySelector('meta[name="pen-fight-api-origin"]');
window.PEN_DISCORD_CONFIG = window.PEN_DISCORD_CONFIG || { applicationId: meta?.content || "", apiOrigin: apiMeta?.content || "" };
window.PEN_FIGHT_API_ORIGIN = window.PEN_FIGHT_API_ORIGIN || apiMeta?.content || "";
