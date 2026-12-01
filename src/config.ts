export interface Config {
	discordBotToken: string
	databaseUrl: string
	unison: { baseUrl: string; botSecret: string }
	linkPageUrl: string
	composerBaseUrl: string
	ytmCookie: string | null
	guildId: string
	pfpSuggestChannelId: string
	announce: { batchThreshold: number }
}

const DEFAULT_PFP_SUGGEST_CHANNEL_ID = "1553126857690456144"

const DEFAULT_UNISON_API_BASE_URL = "https://unison.boidu.dev"
const DEFAULT_LINK_PAGE_URL = "https://unison.boidu.dev/link"
const DEFAULT_COMPOSER_BASE_URL = "https://composer.betterlyrics.org"

function required(env: Record<string, string | undefined>, name: string): string {
	const value = env[name]
	if (value === undefined || value === "") {
		throw new Error(`Missing required env var: ${name}`)
	}
	return value
}

function withDefault(
	env: Record<string, string | undefined>,
	name: string,
	fallback: string
): string {
	const value = env[name]
	return value === undefined || value === "" ? fallback : value
}

function withDefaultNumber(
	env: Record<string, string | undefined>,
	name: string,
	fallback: number
): number {
	const value = env[name]
	if (value === undefined || value === "") return fallback
	const parsed = Number.parseInt(value, 10)
	return Number.isNaN(parsed) ? fallback : parsed
}

export function loadConfig(env: Record<string, string | undefined>): Config {
	const ytmCookie = env.YTM_COOKIE

	return {
		discordBotToken: required(env, "DISCORD_BOT_TOKEN"),
		databaseUrl: required(env, "DATABASE_URL"),
		unison: {
			baseUrl: withDefault(env, "UNISON_API_BASE_URL", DEFAULT_UNISON_API_BASE_URL),
			botSecret: required(env, "BUTLER_BOT_SECRET"),
		},
		linkPageUrl: withDefault(env, "LINK_PAGE_URL", DEFAULT_LINK_PAGE_URL),
		composerBaseUrl: withDefault(env, "COMPOSER_BASE_URL", DEFAULT_COMPOSER_BASE_URL),
		ytmCookie: ytmCookie === undefined || ytmCookie === "" ? null : ytmCookie,
		guildId: required(env, "GUILD_ID"),
		pfpSuggestChannelId: withDefault(env, "PFP_SUGGEST_CHANNEL_ID", DEFAULT_PFP_SUGGEST_CHANNEL_ID),
		announce: { batchThreshold: withDefaultNumber(env, "ANNOUNCE_BATCH_THRESHOLD", 5) },
	}
}

// One gateway connection per bot token: preview envs inherit the production token, so only
// production (or local dev, where the name is unset) may connect.
export function shouldConnectToDiscord(env: Record<string, string | undefined>): boolean {
	const railwayEnv = env.RAILWAY_ENVIRONMENT_NAME
	return !railwayEnv || railwayEnv === "production"
}

export const TIER_ORDER: string[] = ["lyricist", "elite", "master", "grandmaster", "legendary"]

const TIERS_HELD: Record<string, string[]> = {
	legendary: ["legendary", "elite", "lyricist"],
	grandmaster: ["grandmaster", "elite", "lyricist"],
	master: ["master", "elite", "lyricist"],
	elite: ["elite", "lyricist"],
	lyricist: ["lyricist"],
}

// Podium ranks are exclusive positions, so they stack on elite and lyricist but never on each other.
export function tiersHeldBy(tier: string): string[] {
	return TIERS_HELD[tier] ?? [tier]
}

export const SYNC_INTERVAL_MS = 60 * 60 * 1000

export const NOTIFY_INTERVAL_MS = 2 * 60 * 1000

export const COHORT_ALERT_INTERVAL_MS = 5 * 60 * 1000

export const COHORT_ALERT_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

export const REVIEW_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000

export function isReviewDue(
	lastPostedAt: number | null,
	now: number,
	intervalMs: number = REVIEW_INTERVAL_MS
): boolean {
	return now - (lastPostedAt ?? 0) >= intervalMs
}

export const MIGRATE_COOLDOWN_MS = 15 * 1000

export const AVATAR_SUGGEST_COOLDOWN_MS = 60 * 1000

export const AVATAR_SUGGESTION_RETENTION_MS = 7 * 24 * 60 * 60 * 1000

export const AVATAR_PUBLISH_CLAIM_TTL_MS = 5 * 60 * 1000

export const MODS_REFRESH_MS = 5 * 1000

// keep in sync with unison sessionTtlSeconds (900s); the start-card expiry is derived from this
export const MIGRATE_SESSION_TTL_MS = 15 * 60 * 1000

// flip the idle start card this long before the ttl, while the interaction token is still valid
export const MIGRATE_EXPIRY_EDIT_LEAD_MS = 10 * 1000

export const ALBUM_ART_SIZE = 1024

export const PALETTE = {
	betterLyricsRed: 0xf20c33,
	composerAccent: 0x818cf8,
	composerDark: 0x1a1a1c,
}

export const COUNCIL_GETTING_STARTED_URL =
	"https://discord.com/channels/1268184963266908220/1547198857111404666/1547216924193194076"

export const UNISON_SITE_URL = "https://unison.betterlyrics.org"

export const COUNCIL_DASHBOARD_URL = `${UNISON_SITE_URL}/council`

export const COUNCIL_WELCOME_GIF_URL = "https://cdn.betterlyrics.org/bb-hell-yeah.gif"
