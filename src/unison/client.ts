import type { BotRequestBody } from "@/requests/payload"

export type TierName = "lyricist" | "elite" | "master" | "grandmaster" | "legendary"

export interface BadgeRef {
	key: string
	name: string
	tier?: number
}

export interface LeaderboardEntry {
	keyId: string
	reputation: number
	score: number
	submissionCount: number
	totalUpvotes: number
	fulfilledCount: number
	fulfilledDemand: number
	rank: number
	community: boolean
	discordLinked: boolean
	tier: TierName | null
	level: number
	xp: number
	xpForNext: number | null
	badgeCount: number
	topBadge: BadgeRef | null
	featured: BadgeRef[]
	displayName: string
}

export interface BadgeImage {
	color: string
	mono: string
}

export interface BadgeDef {
	key: string
	name: string
	description: string
	category: string
	kind: "title" | "medal" | "special"
	tiers?: Array<{ level: number; name?: string; threshold: number; image?: BadgeImage }>
	secret?: boolean
	rarity?: number
	image: BadgeImage
}

export interface BadgeCatalogue {
	badges: BadgeDef[]
	display: {
		inlineGlyphs: number
		featuredMax: number
		rarityThreshold: number
		categoryOrder: string[]
	}
}

export interface UserBadge {
	key: string
	earned: boolean
	earnedAt?: number
	tier?: number
	progress?: { current: number; next: number | null }
	featured: boolean
}

export interface UserGamification {
	keyId: string
	level: number
	xp: number
	xpForNext: number | null
	tier: TierName | null
	tierRank: number | null
	badges: UserBadge[]
	featured: string[]
	counts: { earned: number; total: number }
	topExpertise?: Array<{ scope: "artist" | "language"; name: string; rank: number }>
}

export type BotRequestResult =
	| { status: "created"; demand: number; requestCount: number }
	| { status: "already_requested"; demand: number; requestCount: number }
	| { status: "already_available" }
	| { status: "error"; code: number }

export interface MigrationCounts {
	submissions: number
	votes: number
	reports: number
	fulfillments: number
	collisions: number
}

export interface MigrationMoved {
	submissions: number
	votes: number
	reports: number
	fulfillments: number
	collisionsDropped: number
}

export type MigrationStartResult =
	| { status: "started"; sessionId: string; oldKeyId: string }
	| { status: "not_linked" }
	| { status: "blacklisted" }
	| { status: "already_active" }
	| { status: "linking_disabled" }
	| { status: "error"; code: number }

export type MigrationSessionStatus =
	| "awaiting_new_key"
	| "ready"
	| "committed"
	| "failed"
	| "expired"

export interface MigrationStatus {
	status: MigrationSessionStatus
	oldKeyId: string
	newKeyId: string | null
	oldNickname: string | null
	newNickname: string | null
	oldDisplayName: string
	newDisplayName: string
	counts: MigrationCounts | null
}

export type MigrationStatusResult =
	| { status: "ok"; data: MigrationStatus }
	| { status: "not_found" }
	| { status: "error"; code: number }

export type NicknameChoice = "old" | "new"

export type MigrationCommitResult =
	| { status: "committed"; migrationId: number; moved: MigrationMoved }
	| { status: "not_ready" }
	| { status: "not_owner" }
	| { status: "already_committed" }
	| { status: "expired" }
	| { status: "error"; code: number }

export interface QuotaBasis {
	active: boolean
	upvotedLyrics: number
	bonus: number
	monthStart: number
}

export interface QuotaRule {
	base: number
	inactive: number
	max: number
	upvotedLyricsPerSeal: number
}

export interface BoostQuota {
	quota: number
	used: number
	remaining: number
	resetsAt: number
	basis?: QuotaBasis
	rule?: QuotaRule
}

export interface LyricVariant {
	id: number
	song: string
	artist: string
	format: string
	score: number
	submitterName: string | null
}

export type LyricsVariantsResult =
	| { status: "ok"; variants: LyricVariant[] }
	| { status: "not_found" }
	| { status: "error"; code: number }

export type SealResult =
	| { status: "sealed"; quota: BoostQuota }
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "self" }
	| { status: "target_council" }
	| { status: "over_quota" }
	| { status: "already_sealed" }
	| { status: "blocked_by_rejection" }
	| { status: "error"; code: number }

export type UnsealResult =
	| { status: "unsealed" }
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "not_owner" }
	| { status: "error"; code: number }

export type QuotaResult =
	| { status: "ok"; quota: BoostQuota }
	| { status: "not_council" }
	| { status: "unknown_user" }
	| { status: "error"; code: number }

export type CouncilAddResult =
	| { status: "added" }
	| { status: "not_found" }
	| { status: "error"; code: number }

export type CouncilRemoveResult =
	| { status: "removed" }
	| { status: "not_found" }
	| { status: "error"; code: number }

export interface TtmlFlag {
	code: string
	label: string
}

export function parseTtmlFlags(row: { ttmlFlags?: unknown; ttmlSignals?: unknown }): TtmlFlag[] {
	if (Array.isArray(row.ttmlFlags)) {
		return row.ttmlFlags.filter(
			(f): f is TtmlFlag =>
				typeof f === "object" &&
				f !== null &&
				typeof (f as TtmlFlag).code === "string" &&
				typeof (f as TtmlFlag).label === "string"
		)
	}
	if (Array.isArray(row.ttmlSignals)) {
		return row.ttmlSignals
			.filter((code): code is string => typeof code === "string")
			.map((code) => ({ code, label: code }))
	}
	return []
}

export type BookmarkItemType = "seal" | "edit"

export interface CouncilBookmark {
	itemType: BookmarkItemType
	itemId: number
	holder: { displayName: string; discordId: string | null }
	expiresAt: number
}

export type CouncilBookmarksResult =
	| { status: "ok"; bookmarks: CouncilBookmark[] }
	| { status: "error"; code: number }

function parseCouncilBookmark(value: unknown): CouncilBookmark | null {
	if (!value || typeof value !== "object") return null
	const b = value as Record<string, unknown>
	const holder = b.holder as Record<string, unknown> | null | undefined
	if (b.itemType !== "seal" && b.itemType !== "edit") return null
	if (typeof b.itemId !== "number" || typeof b.expiresAt !== "number") return null
	if (!holder || typeof holder.displayName !== "string") return null
	return {
		itemType: b.itemType,
		itemId: b.itemId,
		holder: {
			displayName: holder.displayName,
			discordId: typeof holder.discordId === "string" ? holder.discordId : null,
		},
		expiresAt: b.expiresAt,
	}
}

export type CouncilListResult =
	| { status: "ok"; keyIds: string[] }
	| { status: "error"; code: number }

export type QueueSort = "top-rated" | "most-voted"

export interface QueueEntry {
	id: number
	videoId: string
	song: string
	artist: string
	format: string
	score: number
	voteCount: number
	submitterName: string | null
	ttmlFlags: TtmlFlag[]
}

export type QueueResult =
	| { status: "ok"; entries: QueueEntry[] }
	| { status: "error"; code: number }

export type RejectResult =
	| { status: "rejected"; rejectionId: number | null }
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "already_rejected" }
	| { status: "blocked_by_seal" }
	| { status: "error"; code: number }

/** A Unison rejection id: a positive safe integer, given as a number or a digit string. */
export function parseRejectionId(value: unknown): number | null {
	const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value
	return typeof id === "number" && Number.isSafeInteger(id) && id >= 1 ? id : null
}

export type UnrejectResult =
	| { status: "unrejected" }
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "error"; code: number }

export type ExamAttemptState = "in_progress" | "pending_review" | "failed" | "approved" | "rejected"

export interface ExamAttempt {
	state: ExamAttemptState
	score: number | null
	submittedAt: number | null
}

export type ExamStartResult =
	| { status: "eligible"; examUrl: string; expiresAt: number }
	| { status: "already_attempted"; attempt: ExamAttempt }
	| { status: "not_found" }
	| { status: "error"; code: number }

export interface ExamBreakdownRow {
	section: string
	score: number
	max: number
}

export interface ExamApplicant {
	applicantId: string
	discordId: string
	keyId: string
	displayName: string
	score: number
	maxScore: number
	cutoff: number
	breakdown: ExamBreakdownRow[]
	submittedAt: number
	state: ExamAttemptState
	decidedAt: number | null
	decidedByDiscordId: string | null
}

export type ExamApplicantsResult =
	| { status: "ok"; applicants: ExamApplicant[] }
	| { status: "error"; code: number }

export type ExamReportsResult =
	| { status: "ok"; reports: ExamApplicant[] }
	| { status: "error"; code: number }

export type ExamDecision = "approve" | "reject"

export type ExamDecisionResult =
	| { status: "recorded" }
	| { status: "not_found" }
	| { status: "error"; code: number }

export type PendingReason = "sealed" | "flagged" | "large_text_drift" | "large_timing_drift"

export interface PendingRevisionCard {
	lyricsId: number
	revisionId: number
	revNo: number
	liveRevNo: number
	videoId: string
	song: string
	artist: string
	format: string
	pendingReason: PendingReason | null
	jevProbability: number | null
	textDrift: number
	timingDrift: number
	author: { displayName: string } | null
	createdAt: number
	diffPreview: string
	diffFull: string
}

export type PendingRevisionsResult =
	| { status: "ok"; cards: PendingRevisionCard[] }
	| { status: "error"; code: number }

export type RevisionDecisionResult =
	| { status: "decided" }
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "already_decided" }
	| { status: "stale" }
	| { status: "error"; code: number }

export const FLAG_REASONS = ["spam", "wrong_song", "offensive"] as const

export type FlagReason = (typeof FLAG_REASONS)[number]

type FlagStatus = "open" | "removed" | "kept" | "lapsed"

interface FlagReport {
	reason: FlagReason
	details: string | null
	createdAt: number
}

export interface FlagCard {
	id: number
	lyricsId: number
	videoId: string
	song: string
	artist: string
	submitterName: string | null
	openedAt: number
	status: FlagStatus
	decidedAt: number | null
	reports: FlagReport[]
	removals: number
	keeps: number
}

export type FlagsResult =
	| { status: "ok"; needed: number; cards: FlagCard[] }
	| { status: "error"; code: number }

export interface CohortAlert {
	id: number
	kind: "cohort" | "clique"
	detectedAt: number
	undone: boolean
	note: string
}

export interface VolumeAlert {
	at: number
	votes: number
	threshold: number
}

export type CohortAlertsResult =
	| { status: "ok"; cohorts: CohortAlert[]; volume: VolumeAlert | null }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export interface FlagTally {
	removals: number
	keeps: number
	needed: number
}

export type FlagVoteResult =
	| ({ status: FlagStatus } & FlagTally)
	| { status: "not_council" }
	| { status: "not_found" }
	| { status: "already_decided" }
	| { status: "conflict" }
	| { status: "error"; code: number }

export interface DiscordProfile {
	discordId: string
	avatar: string | null
	username: string
}

export type DiscordProfilesSyncResult =
	| { status: "ok"; updated: number }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export interface DiscordNotification {
	id: number
	kind: string
	discordId: string
	refStatus: string | null
	actor: { displayName: string } | null
	song: { lyricsId: number; videoId: string; song: string; artist: string } | null
	data: {
		revNo?: number
		decidedBy?: "owner" | "council"
		note?: string | null
		revisionId: number
	}
}

export type DiscordNotificationsResult =
	| { status: "ok"; items: DiscordNotification[] }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export type NotificationAckResult =
	| { status: "ok"; acked: number }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export type NotificationDmResult =
	| { status: "ok"; linked: boolean }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export type CouncilAdminsSyncResult =
	| { status: "ok"; changed: number }
	| { status: "not_deployed" }
	| { status: "error"; code: number }

export type CreateAvatarPresetResult =
	| { status: "created"; id: string; label: string; url: string }
	| { status: "exists" }
	| { status: "invalid" }
	| { status: "cdn_unavailable" }
	| { status: "error"; code: number }

export interface CreateAvatarPresetInput {
	id: string
	label: string
	createdBy?: string
	mime: string
	bytes: Buffer
}

export interface UnisonClientOptions {
	baseUrl: string
	botSecret: string
	fetch?: typeof fetch
}

export interface UnisonClient {
	getLeaderboard(): Promise<LeaderboardEntry[]>
	getUserBadges(keyId: string): Promise<UserGamification>
	getBadgeCatalogue(): Promise<BadgeCatalogue>
	getBotLinks(): Promise<Array<{ discordId: string; keyId: string }>>
	getBotBlacklist(): Promise<Set<string>>
	submitBotRequest(body: BotRequestBody): Promise<BotRequestResult>
	startMigration(discordId: string): Promise<MigrationStartResult>
	getMigrationStatus(sessionId: string): Promise<MigrationStatusResult>
	commitMigration(
		sessionId: string,
		discordId: string,
		keepNickname: NicknameChoice
	): Promise<MigrationCommitResult>
	getLyricsVariants(videoId: string): Promise<LyricsVariantsResult>
	boostLyrics(lyricsId: string, keyId: string): Promise<SealResult>
	unboostLyrics(lyricsId: string, keyId: string): Promise<UnsealResult>
	getBoostQuota(keyId: string): Promise<QuotaResult>
	addCouncilMember(keyId: string): Promise<CouncilAddResult>
	removeCouncilMember(keyId: string): Promise<CouncilRemoveResult>
	getCouncil(): Promise<CouncilListResult>
	getCouncilBookmarks(): Promise<CouncilBookmarksResult>
	getLyricsQueue(sort?: QueueSort, limit?: number): Promise<QueueResult>
	rejectLyric(lyricsId: string, keyId: string, note?: string): Promise<RejectResult>
	unrejectLyric(
		lyricsId: string,
		keyId: string,
		rejectionId: number | null
	): Promise<UnrejectResult>
	startExam(keyId: string, discordId: string): Promise<ExamStartResult>
	getExamApplicants(includeBelowCutoff?: boolean): Promise<ExamApplicantsResult>
	getExamReports(discordId: string): Promise<ExamReportsResult>
	decideExamApplicant(
		applicantId: string,
		decision: ExamDecision,
		deciderDiscordId: string
	): Promise<ExamDecisionResult>
	getPendingRevisions(): Promise<PendingRevisionsResult>
	approveRevision(
		lyricsId: string,
		revisionId: string,
		keyId: string
	): Promise<RevisionDecisionResult>
	rejectRevision(
		lyricsId: string,
		revisionId: string,
		keyId: string,
		note?: string
	): Promise<RevisionDecisionResult>
	getFlags(): Promise<FlagsResult>
	getCohortAlerts(): Promise<CohortAlertsResult>
	voteFlag(
		caseId: number,
		keyId: string,
		remove: boolean,
		note?: string | null
	): Promise<FlagVoteResult>
	syncDiscordProfiles(profiles: DiscordProfile[]): Promise<DiscordProfilesSyncResult>
	syncCouncilAdmins(admins: { keyId: string; admin: boolean }[]): Promise<CouncilAdminsSyncResult>
	createAvatarPreset(input: CreateAvatarPresetInput): Promise<CreateAvatarPresetResult>
	fetchDiscordNotifications(): Promise<DiscordNotificationsResult>
	ackDiscordNotifications(ids: number[]): Promise<NotificationAckResult>
	setNotificationDms(discordId: string, on: boolean): Promise<NotificationDmResult>
}

interface LeaderboardResponse {
	success: boolean
	data: { curators: LeaderboardEntry[] }
}

interface UserBadgesResponse {
	success: boolean
	data: UserGamification
}

interface BadgeCatalogueResponse {
	success: boolean
	data: BadgeCatalogue
}

interface BotLinksResponse {
	success: boolean
	data: { links: Array<{ discord_id: string; key_id: string }> }
}

interface BotBlacklistResponse {
	success: boolean
	data: { keyIds: string[] }
}

interface BotRequestData {
	status: string
	demand?: number
	requestCount?: number
}

interface BotRequestResponse {
	success: boolean
	data: BotRequestData
}

interface MigrationStartData {
	sessionId?: string
	oldKeyId?: string
}

interface MigrationCommitData {
	migrationId?: number
	moved?: MigrationMoved
}

async function errorCode(res: Response): Promise<string | null> {
	try {
		const body = (await res.json()) as { code?: string }
		return body.code ?? null
	} catch {
		return null
	}
}

interface VariantRow {
	id: number
	song: string
	artist: string
	format: string
	score: number
	submitter?: { displayName?: string | null } | null
}

interface VariantsResponse {
	success: boolean
	data: VariantRow[]
}

interface QueueRow {
	id: number
	videoId: string
	song: string
	artist: string
	format: string
	score: number
	voteCount: number
	submitter?: { displayName?: string | null } | null
	ttmlSignals?: unknown
	ttmlFlags?: unknown
}

interface QueueResponse {
	success: boolean
	data: QueueRow[]
}

function parseBoostQuota(value: unknown): BoostQuota | null {
	if (!value || typeof value !== "object") return null
	const q = value as Record<string, unknown>
	if (
		typeof q.quota === "number" &&
		typeof q.used === "number" &&
		typeof q.remaining === "number" &&
		typeof q.resetsAt === "number"
	) {
		const basis = parseQuotaBasis(q.basis)
		const rule = parseQuotaRule(q.rule)
		return {
			quota: q.quota,
			used: q.used,
			remaining: q.remaining,
			resetsAt: q.resetsAt,
			...(basis && { basis }),
			...(rule && { rule }),
		}
	}
	return null
}

function parseQuotaRule(value: unknown): QuotaRule | null {
	if (!value || typeof value !== "object") return null
	const r = value as Record<string, unknown>
	if (
		typeof r.base === "number" &&
		typeof r.inactive === "number" &&
		typeof r.max === "number" &&
		typeof r.upvotedLyricsPerSeal === "number"
	) {
		return {
			base: r.base,
			inactive: r.inactive,
			max: r.max,
			upvotedLyricsPerSeal: r.upvotedLyricsPerSeal,
		}
	}
	return null
}

function parseQuotaBasis(value: unknown): QuotaBasis | null {
	if (!value || typeof value !== "object") return null
	const b = value as Record<string, unknown>
	if (
		typeof b.active === "boolean" &&
		typeof b.upvotedLyrics === "number" &&
		typeof b.bonus === "number" &&
		typeof b.monthStart === "number"
	) {
		return {
			active: b.active,
			upvotedLyrics: b.upvotedLyrics,
			bonus: b.bonus,
			monthStart: b.monthStart,
		}
	}
	return null
}

const EXAM_STATES: ExamAttemptState[] = [
	"in_progress",
	"pending_review",
	"failed",
	"approved",
	"rejected",
]

function isExamState(value: unknown): value is ExamAttemptState {
	return typeof value === "string" && (EXAM_STATES as string[]).includes(value)
}

function parseExamApplicant(value: unknown): ExamApplicant | null {
	if (!value || typeof value !== "object") return null
	const row = value as Record<string, unknown>
	const breakdown: ExamBreakdownRow[] = Array.isArray(row.breakdown)
		? row.breakdown.map((b) => {
				const r = (b ?? {}) as Record<string, unknown>
				return {
					section: String(r.section ?? ""),
					score: Number(r.score) || 0,
					max: Number(r.max) || 0,
				}
			})
		: []
	return {
		applicantId: String(row.applicantId ?? ""),
		discordId: String(row.discordId ?? ""),
		keyId: String(row.keyId ?? ""),
		displayName: String(row.displayName ?? ""),
		score: Number(row.score) || 0,
		maxScore: Number(row.maxScore) || 0,
		cutoff: Number(row.cutoff) || 0,
		breakdown,
		submittedAt: Number(row.submittedAt) || 0,
		state: isExamState(row.state) ? row.state : "pending_review",
		decidedAt: finiteOrNull(row.decidedAt),
		decidedByDiscordId: typeof row.decidedByDiscordId === "string" ? row.decidedByDiscordId : null,
	}
}

async function readExamApplicants(
	res: Response,
	field: "applicants" | "reports"
): Promise<ExamApplicant[] | null> {
	if (!res.ok) return null
	const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null
	const list = json?.data?.[field]
	if (!Array.isArray(list)) return null
	const applicants: ExamApplicant[] = []
	for (const row of list) {
		const parsed = parseExamApplicant(row)
		if (parsed) applicants.push(parsed)
	}
	return applicants
}

const PENDING_REASONS: PendingReason[] = [
	"sealed",
	"flagged",
	"large_text_drift",
	"large_timing_drift",
]

function isPendingReason(value: unknown): value is PendingReason {
	return typeof value === "string" && (PENDING_REASONS as string[]).includes(value)
}

function finiteOrNull(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null
}

function parsePendingRevision(value: unknown): PendingRevisionCard | null {
	if (!value || typeof value !== "object") return null
	const row = value as Record<string, unknown>
	if (!Number.isInteger(row.lyricsId) || !Number.isInteger(row.revisionId)) return null
	const author = row.author as { displayName?: unknown } | null | undefined
	return {
		lyricsId: row.lyricsId as number,
		revisionId: row.revisionId as number,
		revNo: finiteOrNull(row.revNo) ?? 0,
		liveRevNo: finiteOrNull(row.liveRevNo) ?? 0,
		videoId: String(row.videoId ?? ""),
		song: String(row.song ?? ""),
		artist: String(row.artist ?? ""),
		format: String(row.format ?? ""),
		pendingReason: isPendingReason(row.pendingReason) ? row.pendingReason : null,
		jevProbability: finiteOrNull(row.jevProbability),
		textDrift: finiteOrNull(row.textDrift) ?? 0,
		timingDrift: finiteOrNull(row.timingDrift) ?? 0,
		author:
			author && typeof author.displayName === "string" ? { displayName: author.displayName } : null,
		createdAt: finiteOrNull(row.createdAt) ?? 0,
		diffPreview: typeof row.diffPreview === "string" ? row.diffPreview : "",
		diffFull: typeof row.diffFull === "string" ? row.diffFull : "",
	}
}

const FLAG_STATUSES: FlagStatus[] = ["open", "removed", "kept", "lapsed"]

function isFlagReason(value: unknown): value is FlagReason {
	return typeof value === "string" && (FLAG_REASONS as readonly string[]).includes(value)
}

function isFlagStatus(value: unknown): value is FlagStatus {
	return typeof value === "string" && (FLAG_STATUSES as string[]).includes(value)
}

function parseFlagReport(value: unknown): FlagReport | null {
	if (!value || typeof value !== "object") return null
	const row = value as Record<string, unknown>
	if (!isFlagReason(row.reason)) return null
	return {
		reason: row.reason,
		details: typeof row.details === "string" ? row.details : null,
		createdAt: finiteOrNull(row.createdAt) ?? 0,
	}
}

function isCount(value: unknown): value is number {
	return Number.isInteger(value) && (value as number) >= 0
}

function parseFlagVote(value: unknown): ({ status: FlagStatus } & FlagTally) | null {
	if (!value || typeof value !== "object") return null
	const { status, removals, keeps, needed } = value as Record<string, unknown>
	if (!isFlagStatus(status) || !isCount(removals) || !isCount(keeps) || !isCount(needed)) {
		return null
	}
	return { status, removals, keeps, needed }
}

function parseFlag(value: unknown): FlagCard | null {
	if (!value || typeof value !== "object") return null
	const row = value as Record<string, unknown>
	if (!Number.isInteger(row.id) || !Number.isInteger(row.lyricsId)) return null
	if (!isFlagStatus(row.status)) return null
	const reports = Array.isArray(row.reports) ? row.reports : []
	return {
		id: row.id as number,
		lyricsId: row.lyricsId as number,
		videoId: String(row.videoId ?? ""),
		song: String(row.song ?? ""),
		artist: String(row.artist ?? ""),
		submitterName: typeof row.submitterName === "string" ? row.submitterName : null,
		openedAt: finiteOrNull(row.openedAt) ?? 0,
		status: row.status,
		decidedAt: finiteOrNull(row.decidedAt),
		reports: reports.map(parseFlagReport).filter((r): r is FlagReport => r !== null),
		removals: finiteOrNull(row.removals) ?? 0,
		keeps: finiteOrNull(row.keeps) ?? 0,
	}
}

function parseCohortAlert(value: unknown): CohortAlert | null {
	if (!value || typeof value !== "object") return null
	const row = value as Record<string, unknown>
	if (!Number.isInteger(row.id)) return null
	if (row.kind !== "cohort" && row.kind !== "clique") return null
	return {
		id: row.id as number,
		kind: row.kind,
		detectedAt: finiteOrNull(row.detectedAt) ?? 0,
		undone: row.undone === true,
		note: typeof row.note === "string" ? row.note : "",
	}
}

function parseVolumeAlert(value: unknown): VolumeAlert | null {
	if (!value || typeof value !== "object") return null
	const { at, votes, threshold } = value as Record<string, unknown>
	if (!isCount(at) || !isCount(votes) || !isCount(threshold)) return null
	return { at, votes, threshold }
}

export function createUnisonClient(options: UnisonClientOptions): UnisonClient {
	const baseUrl = options.baseUrl.replace(/\/+$/, "")
	const doFetch = options.fetch ?? fetch
	const authHeaders = { Authorization: `Bearer ${options.botSecret}` }

	async function decideRevision(
		lyricsId: string,
		revisionId: string,
		action: "approve" | "reject",
		body: { keyId: string; note?: string }
	): Promise<RevisionDecisionResult> {
		const res = await doFetch(
			`${baseUrl}/lyrics/${encodeURIComponent(lyricsId)}/revisions/${encodeURIComponent(revisionId)}/${action}/bot`,
			{
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify(body),
			}
		)
		if (res.ok) {
			return { status: "decided" }
		}
		switch (await errorCode(res)) {
			case "NOT_COMMITTEE":
				return { status: "not_council" }
			case "NOT_FOUND":
				return { status: "not_found" }
			case "ALREADY_DECIDED":
				return { status: "already_decided" }
			case "STALE":
				return { status: "stale" }
			default:
				return { status: "error", code: res.status }
		}
	}

	return {
		async getLeaderboard() {
			const res = await doFetch(`${baseUrl}/leaderboard/users/bot`, { headers: authHeaders })
			if (!res.ok) {
				throw new Error(`Unison leaderboard fetch failed: ${res.status}`)
			}
			const json = (await res.json()) as LeaderboardResponse
			return json.data.curators
		},

		async getUserBadges(keyId) {
			const res = await doFetch(`${baseUrl}/users/${keyId}/badges`)
			if (!res.ok) {
				throw new Error(`Unison user badges fetch failed: ${res.status}`)
			}
			const json = (await res.json()) as UserBadgesResponse
			return json.data
		},

		async getBadgeCatalogue() {
			const res = await doFetch(`${baseUrl}/badges`)
			if (!res.ok) {
				throw new Error(`Unison badge catalogue fetch failed: ${res.status}`)
			}
			const json = (await res.json()) as BadgeCatalogueResponse
			return json.data
		},

		async getBotLinks() {
			const res = await doFetch(`${baseUrl}/links/bot/all`, { headers: authHeaders })
			if (!res.ok) {
				throw new Error(`Unison bot links fetch failed: ${res.status}`)
			}
			const json = (await res.json()) as BotLinksResponse
			return json.data.links.map((l) => ({ discordId: l.discord_id, keyId: l.key_id }))
		},

		async getBotBlacklist() {
			const res = await doFetch(`${baseUrl}/links/bot/blacklist`, { headers: authHeaders })
			if (!res.ok) {
				throw new Error(`Unison bot blacklist fetch failed: ${res.status}`)
			}
			const json = (await res.json()) as BotBlacklistResponse
			return new Set(json.data.keyIds)
		},

		async submitBotRequest(body) {
			const res = await doFetch(`${baseUrl}/requests/bot`, {
				method: "POST",
				headers: {
					...authHeaders,
					"Content-Type": "application/json",
				},
				body: JSON.stringify(body),
			})

			if (!res.ok) {
				return { status: "error", code: res.status }
			}

			const json = (await res.json()) as BotRequestResponse
			const { status } = json.data

			if (status === "already_available") {
				return { status }
			}
			if (status === "created" || status === "already_requested") {
				return {
					status,
					demand: json.data.demand ?? 0,
					requestCount: json.data.requestCount ?? 0,
				}
			}

			return { status: "error", code: res.status }
		},

		async startMigration(discordId) {
			const res = await doFetch(`${baseUrl}/migrations/bot/start`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ discordId }),
			})
			if (res.ok) {
				const { data } = (await res.json()) as { data: MigrationStartData }
				if (data?.sessionId && data.oldKeyId) {
					return {
						status: "started",
						sessionId: data.sessionId,
						oldKeyId: data.oldKeyId,
					}
				}
				return { status: "error", code: res.status }
			}
			switch (await errorCode(res)) {
				case "NOT_LINKED":
					return { status: "not_linked" }
				case "LINK_BLACKLISTED":
					return { status: "blacklisted" }
				case "MIGRATION_ALREADY_ACTIVE":
					return { status: "already_active" }
				case "LINKING_DISABLED":
					return { status: "linking_disabled" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async getMigrationStatus(sessionId) {
			const res = await doFetch(`${baseUrl}/migrations/bot/${sessionId}`, {
				headers: authHeaders,
			})
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const { data } = (await res.json()) as { data: MigrationStatus }
			if (data?.status) {
				return { status: "ok", data }
			}
			return { status: "error", code: res.status }
		},

		async commitMigration(sessionId, discordId, keepNickname) {
			const res = await doFetch(`${baseUrl}/migrations/bot/${sessionId}/commit`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ discordId, keepNickname }),
			})
			if (res.ok) {
				const { data } = (await res.json()) as { data: MigrationCommitData }
				if (typeof data?.migrationId === "number" && data.moved) {
					return { status: "committed", migrationId: data.migrationId, moved: data.moved }
				}
				return { status: "error", code: res.status }
			}
			switch (await errorCode(res)) {
				case "MIGRATION_EXPIRED":
					return { status: "expired" }
				case "MIGRATION_ALREADY_COMMITTED":
					return { status: "already_committed" }
				case "MIGRATION_NOT_READY":
					return { status: "not_ready" }
				case "MIGRATION_NOT_OWNER":
					return { status: "not_owner" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async getLyricsVariants(videoId) {
			const res = await doFetch(`${baseUrl}/lyrics/variants/${encodeURIComponent(videoId)}`)
			if (res.status === 404) {
				return { status: "not_found" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as VariantsResponse | null
			if (!json || !Array.isArray(json.data)) {
				return { status: "error", code: res.status }
			}
			const variants = json.data.map((row) => ({
				id: row.id,
				song: row.song,
				artist: row.artist,
				format: row.format,
				score: row.score,
				submitterName: row.submitter?.displayName ?? null,
			}))
			return { status: "ok", variants }
		},

		async boostLyrics(lyricsId, keyId) {
			const res = await doFetch(`${baseUrl}/lyrics/${encodeURIComponent(lyricsId)}/boost/bot`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ keyId }),
			})
			if (res.ok) {
				const { quota } = (await res.json().catch(() => ({}))) as { quota?: unknown }
				const parsed = parseBoostQuota(quota)
				return parsed ? { status: "sealed", quota: parsed } : { status: "error", code: res.status }
			}
			switch (await errorCode(res)) {
				case "NOT_COMMITTEE":
					return { status: "not_council" }
				case "NOT_FOUND":
					return { status: "not_found" }
				case "BOOST_SELF":
					return { status: "self" }
				case "BOOST_TARGET_COMMITTEE":
					return { status: "target_council" }
				case "BOOST_QUOTA_EXCEEDED":
					return { status: "over_quota" }
				case "BOOST_ALREADY_ACTIVE":
					return { status: "already_sealed" }
				case "SEAL_BLOCKED_BY_REJECTION":
					return { status: "blocked_by_rejection" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async unboostLyrics(lyricsId, keyId) {
			const res = await doFetch(`${baseUrl}/lyrics/${encodeURIComponent(lyricsId)}/boost/bot`, {
				method: "DELETE",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ keyId }),
			})
			if (res.ok) {
				return { status: "unsealed" }
			}
			switch (await errorCode(res)) {
				case "NOT_COMMITTEE":
					return { status: "not_council" }
				case "NOT_FOUND":
					return { status: "not_found" }
				case "BOOST_NOT_OWNER":
					return { status: "not_owner" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async getBoostQuota(keyId) {
			const res = await doFetch(
				`${baseUrl}/lyrics/boost/quota/bot?keyId=${encodeURIComponent(keyId)}`,
				{ headers: authHeaders }
			)
			if (res.ok) {
				const { quota } = (await res.json().catch(() => ({}))) as { quota?: unknown }
				const parsed = parseBoostQuota(quota)
				return parsed ? { status: "ok", quota: parsed } : { status: "error", code: res.status }
			}
			const code = await errorCode(res)
			if (code === "NOT_COMMITTEE") {
				return { status: "not_council" }
			}
			if (code === "NOT_FOUND") {
				return { status: "unknown_user" }
			}
			return { status: "error", code: res.status }
		},

		async addCouncilMember(keyId) {
			const res = await doFetch(`${baseUrl}/committee/bot`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ keyId }),
			})
			if (res.ok) {
				return { status: "added" }
			}
			if ((await errorCode(res)) === "NOT_FOUND") {
				return { status: "not_found" }
			}
			return { status: "error", code: res.status }
		},

		async removeCouncilMember(keyId) {
			const res = await doFetch(`${baseUrl}/committee/bot`, {
				method: "DELETE",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ keyId }),
			})
			if (res.ok) {
				return { status: "removed" }
			}
			if ((await errorCode(res)) === "NOT_FOUND") {
				return { status: "not_found" }
			}
			return { status: "error", code: res.status }
		},

		async getCouncil() {
			const res = await doFetch(`${baseUrl}/committee/bot`, { headers: authHeaders })
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { keyIds?: unknown } } | null
			const keyIds = json?.data?.keyIds
			if (!Array.isArray(keyIds)) {
				return { status: "error", code: res.status }
			}
			return { status: "ok", keyIds: keyIds.map(String) }
		},

		async getCouncilBookmarks() {
			const res = await doFetch(`${baseUrl}/committee/bookmarks/bot`, { headers: authHeaders })
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as {
				data?: { bookmarks?: unknown }
			} | null
			const rows = json?.data?.bookmarks
			if (!Array.isArray(rows)) {
				return { status: "error", code: res.status }
			}
			const bookmarks = rows.flatMap((row) => {
				const bookmark = parseCouncilBookmark(row)
				return bookmark ? [bookmark] : []
			})
			return { status: "ok", bookmarks }
		},

		async getLyricsQueue(sort, limit) {
			const params = new URLSearchParams()
			if (sort) params.set("sort", sort)
			if (typeof limit === "number") params.set("limit", String(limit))
			const query = params.toString()
			const res = await doFetch(`${baseUrl}/lyrics/queue/bot${query ? `?${query}` : ""}`, {
				headers: authHeaders,
			})
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as QueueResponse | null
			if (!json || !Array.isArray(json.data)) {
				return { status: "error", code: res.status }
			}
			const entries = json.data.map((row) => ({
				id: row.id,
				videoId: row.videoId,
				song: row.song,
				artist: row.artist,
				format: row.format,
				score: row.score,
				voteCount: row.voteCount,
				submitterName: row.submitter?.displayName ?? null,
				ttmlFlags: parseTtmlFlags(row),
			}))
			return { status: "ok", entries }
		},

		async rejectLyric(lyricsId, keyId, note) {
			const res = await doFetch(`${baseUrl}/lyrics/${encodeURIComponent(lyricsId)}/reject/bot`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify(note ? { keyId, note } : { keyId }),
			})
			if (res.ok) {
				const json = (await res.json().catch(() => null)) as {
					data?: { rejectionId?: unknown }
				} | null
				return { status: "rejected", rejectionId: parseRejectionId(json?.data?.rejectionId) }
			}
			switch (await errorCode(res)) {
				case "NOT_COMMITTEE":
					return { status: "not_council" }
				case "NOT_FOUND":
					return { status: "not_found" }
				case "REJECT_ALREADY_ACTIVE":
					return { status: "already_rejected" }
				case "REJECT_BLOCKED_BY_SEAL":
					return { status: "blocked_by_seal" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async unrejectLyric(lyricsId, keyId, rejectionId) {
			const res = await doFetch(`${baseUrl}/lyrics/${encodeURIComponent(lyricsId)}/reject/bot`, {
				method: "DELETE",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify(rejectionId === null ? { keyId } : { keyId, rejectionId }),
			})
			if (res.ok) {
				return { status: "unrejected" }
			}
			switch (await errorCode(res)) {
				case "NOT_COMMITTEE":
					return { status: "not_council" }
				case "NOT_FOUND":
					return { status: "not_found" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async getPendingRevisions() {
			const res = await doFetch(`${baseUrl}/lyrics/revisions/pending/bot`, { headers: authHeaders })
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: unknown } | null
			if (!json || !Array.isArray(json.data)) {
				return { status: "error", code: res.status }
			}
			const cards = json.data
				.map(parsePendingRevision)
				.filter((card): card is PendingRevisionCard => card !== null)
			return { status: "ok", cards }
		},

		async approveRevision(lyricsId, revisionId, keyId) {
			return decideRevision(lyricsId, revisionId, "approve", { keyId })
		},

		async rejectRevision(lyricsId, revisionId, keyId, note) {
			return decideRevision(lyricsId, revisionId, "reject", note ? { keyId, note } : { keyId })
		},

		async getFlags() {
			const res = await doFetch(`${baseUrl}/committee/flags/bot`, { headers: authHeaders })
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as {
				data?: { needed?: unknown; cases?: unknown }
			} | null
			const data = json?.data
			if (!data || !Array.isArray(data.cases) || !isCount(data.needed)) {
				return { status: "error", code: res.status }
			}
			const cards = data.cases.map(parseFlag).filter((card): card is FlagCard => card !== null)
			return { status: "ok", needed: data.needed, cards }
		},

		async getCohortAlerts() {
			const res = await doFetch(`${baseUrl}/committee/cohorts/bot`, { headers: authHeaders })
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as {
				data?: { cohorts?: unknown; volume?: unknown }
			} | null
			const data = json?.data
			if (!data || !Array.isArray(data.cohorts)) {
				return { status: "error", code: res.status }
			}
			const cohorts = data.cohorts
				.map(parseCohortAlert)
				.filter((alert): alert is CohortAlert => alert !== null)
			return { status: "ok", cohorts, volume: parseVolumeAlert(data.volume) }
		},

		async voteFlag(caseId, keyId, remove, note) {
			const res = await doFetch(
				`${baseUrl}/committee/flags/${encodeURIComponent(caseId)}/vote/bot`,
				{
					method: "POST",
					headers: { ...authHeaders, "Content-Type": "application/json" },
					body: JSON.stringify(note ? { keyId, remove, note } : { keyId, remove }),
				}
			)
			if (res.ok) {
				const json = (await res.json().catch(() => null)) as { data?: unknown } | null
				return parseFlagVote(json?.data) ?? { status: "error", code: res.status }
			}
			switch (await errorCode(res)) {
				case "NOT_COMMITTEE":
					return { status: "not_council" }
				case "NOT_FOUND":
					return { status: "not_found" }
				case "ALREADY_DECIDED":
					return { status: "already_decided" }
				case "FLAG_CONFLICT":
					return { status: "conflict" }
				default:
					return { status: "error", code: res.status }
			}
		},

		async startExam(keyId, discordId) {
			const res = await doFetch(`${baseUrl}/exam/bot/start`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ keyId, discordId }),
			})
			if (res.ok) {
				const { data } = (await res.json().catch(() => ({}))) as {
					data?: Record<string, unknown>
				}
				if (
					data?.status === "eligible" &&
					typeof data.examUrl === "string" &&
					typeof data.expiresAt === "number"
				) {
					return { status: "eligible", examUrl: data.examUrl, expiresAt: data.expiresAt }
				}
				if (data?.status === "already_attempted") {
					const attempt = (data.attempt ?? {}) as Record<string, unknown>
					if (isExamState(attempt.state)) {
						return {
							status: "already_attempted",
							attempt: {
								state: attempt.state,
								score: typeof attempt.score === "number" ? attempt.score : null,
								submittedAt: typeof attempt.submittedAt === "number" ? attempt.submittedAt : null,
							},
						}
					}
				}
				return { status: "error", code: res.status }
			}
			if ((await errorCode(res)) === "NOT_FOUND") {
				return { status: "not_found" }
			}
			return { status: "error", code: res.status }
		},

		async getExamApplicants(includeBelowCutoff) {
			const query = includeBelowCutoff ? "?includeBelowCutoff=true" : ""
			const res = await doFetch(`${baseUrl}/exam/bot/applicants${query}`, { headers: authHeaders })
			const applicants = await readExamApplicants(res, "applicants")
			return applicants ? { status: "ok", applicants } : { status: "error", code: res.status }
		},

		async getExamReports(discordId) {
			const query = new URLSearchParams({ discordId })
			const res = await doFetch(`${baseUrl}/exam/bot/reports?${query}`, { headers: authHeaders })
			const reports = await readExamApplicants(res, "reports")
			return reports ? { status: "ok", reports } : { status: "error", code: res.status }
		},

		async decideExamApplicant(applicantId, decision, deciderDiscordId) {
			const res = await doFetch(
				`${baseUrl}/exam/bot/applicants/${encodeURIComponent(applicantId)}/decision`,
				{
					method: "POST",
					headers: { ...authHeaders, "Content-Type": "application/json" },
					body: JSON.stringify({ decision, deciderDiscordId }),
				}
			)
			if (res.ok) {
				return { status: "recorded" }
			}
			const code = await errorCode(res)
			if (code === "EXAM_SESSION_NOT_FOUND" || code === "NOT_FOUND") {
				return { status: "not_found" }
			}
			return { status: "error", code: res.status }
		},

		async syncDiscordProfiles(profiles) {
			const res = await doFetch(`${baseUrl}/links/bot/discord-profiles`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ profiles }),
			})
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { updated?: unknown } } | null
			const updated = json?.data?.updated
			if (typeof updated !== "number") {
				return { status: "error", code: res.status }
			}
			return { status: "ok", updated }
		},

		async syncCouncilAdmins(admins) {
			const res = await doFetch(`${baseUrl}/committee/bot/admins`, {
				method: "PUT",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ admins }),
			})
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { changed?: unknown } } | null
			const changed = json?.data?.changed
			if (typeof changed !== "number") {
				return { status: "error", code: res.status }
			}
			return { status: "ok", changed }
		},

		async fetchDiscordNotifications() {
			const res = await doFetch(`${baseUrl}/notifications/bot/discord`, { headers: authHeaders })
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { items?: unknown } } | null
			const items = json?.data?.items
			if (!Array.isArray(items)) {
				return { status: "error", code: res.status }
			}
			return { status: "ok", items: items as DiscordNotification[] }
		},

		async ackDiscordNotifications(ids) {
			const res = await doFetch(`${baseUrl}/notifications/bot/discord/ack`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ ids }),
			})
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { acked?: unknown } } | null
			const acked = json?.data?.acked
			if (typeof acked !== "number") {
				return { status: "error", code: res.status }
			}
			return { status: "ok", acked }
		},

		async setNotificationDms(discordId, on) {
			const res = await doFetch(`${baseUrl}/notifications/bot/discord/dm`, {
				method: "PUT",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({ discordId, on }),
			})
			if (res.status === 404) {
				return { status: "not_deployed" }
			}
			if (!res.ok) {
				return { status: "error", code: res.status }
			}
			const json = (await res.json().catch(() => null)) as { data?: { linked?: unknown } } | null
			const linked = json?.data?.linked
			if (typeof linked !== "boolean") {
				return { status: "error", code: res.status }
			}
			return { status: "ok", linked }
		},

		async createAvatarPreset(input) {
			const res = await doFetch(`${baseUrl}/avatars/presets`, {
				method: "POST",
				headers: { ...authHeaders, "Content-Type": "application/json" },
				body: JSON.stringify({
					id: input.id,
					label: input.label,
					createdBy: input.createdBy,
					mime: input.mime,
					dataBase64: input.bytes.toString("base64"),
				}),
			})
			if (res.ok) {
				const json = (await res.json().catch(() => null)) as {
					data?: { id?: string; label?: string; url?: string }
				} | null
				const data = json?.data
				if (!data?.id || !data.label || !data.url) {
					return { status: "error", code: res.status }
				}
				return { status: "created", id: data.id, label: data.label, url: data.url }
			}
			switch (await errorCode(res)) {
				case "AVATAR_PRESET_EXISTS":
					return { status: "exists" }
				case "AVATAR_IMAGE_INVALID":
					return { status: "invalid" }
				case "CDN_UNAVAILABLE":
					return { status: "cdn_unavailable" }
				default:
					return { status: "error", code: res.status }
			}
		},
	}
}
