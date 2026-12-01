import { TIER_ORDER } from "@/config"
import {
	FLAG_REASONS,
	type FlagReason,
	type PendingReason,
	type QuotaBasis,
	type QuotaRule,
	type TtmlFlag,
} from "@/unison/client"
import { TimestampStyles, escapeMarkdown, time, userMention } from "discord.js"

const TIER_LABELS: Record<string, string> = {
	legendary: "#1 Legendary Lyricist",
	grandmaster: "#2 Grandmaster Lyricist",
	master: "#3 Master Lyricist",
	elite: "Elite Lyricist",
	lyricist: "Lyricist",
}

export function tierLabel(tier: string): string {
	return TIER_LABELS[tier] ?? tier
}

export const connectHeading = "**Link your Better Lyrics account**"

export const connectPromptBody =
	"Connect your account and every fix you request in this server counts toward your curator roles. Takes about ten seconds."

export const connectPerk = "Climb the board, earn a rank, and get the role to show for it."

export const connectButtonLabel = "Link Better Lyrics"

export const reportHeading = "**These lyrics look off**"

export const reportHelp =
	"Add it to the request board and a curator can pick it up, or fix it yourself in Composer."

export function requestAdded(params: { demand: number; requestCount: number }): string {
	const { demand, requestCount } = params
	return `On the request board now. That makes ${requestCount} requests, putting it at demand ${demand}.`
}

export const alreadyAvailable = "This one already has synced lyrics, so you are good to go."

export const requestFailed =
	"Something went wrong adding this to the request board. Give it another try in a moment."

export function alreadyRequested(params: { demand: number; requestCount: number }): string {
	const { demand, requestCount } = params
	return `Already on the request board. ${requestCount} people want this too, which puts it at demand ${demand}.`
}

export const selfFixInstructions =
	"To fix it yourself, open Composer and sync the lyrics. If you get stuck, there's a tutorial in the help section, and a getting-started walkthrough runs the first time you open it. Once the lyrics look right, head back to YouTube Music, scroll down to the **Submit lyrics with Unison** button, and upload what you made."

export const blockedMetadataFallback =
	"Couldn't pull the track details, so this can't go on the request board yet."

interface PromotionLine {
	title: (mention: string) => string
	subtitle: string
}

const PROMOTION_LINES: Record<string, PromotionLine> = {
	legendary: {
		title: (m) => `${m} just took the top spot!`,
		subtitle: "Top of the board, most trusted of them all.",
	},
	grandmaster: {
		title: (m) => `${m} climbed to Grandmaster Lyricist!`,
		subtitle: "Second on the whole board now, and gaining.",
	},
	master: {
		title: (m) => `${m} broke into the top three!`,
		subtitle: "Master Lyricist now, and that is rare air.",
	},
	elite: {
		title: (m) => `${m} leveled up to Elite Lyricist!`,
		subtitle: "One of the sharpest curators on the board.",
	},
	lyricist: {
		title: (m) => `${m} earned the Lyricist role!`,
		subtitle: "On the board, with plenty of room to climb.",
	},
}

// Custom emojis from the community guild (1268184963266908220). Animated ones use the `a:` prefix.
// The bot must be a member of that guild, and needs "Use External Emojis" in any other guild it posts in.
const TIER_EMOJI: Record<string, string> = {
	legendary: "<a:PogFishAnimated:1519140120014622731>",
	grandmaster: "<a:pogseizure:1519140203304845403>",
	master: "<a:CatInsanity:1519139827419709450>",
	elite: "<a:bussin:1516783244291477630>",
	lyricist: "<:blobcat_flower:1516783964092760095>",
}

export function promotionTitle(params: { discordId: string; tier: string }): string {
	const mention = `<@${params.discordId}>`
	const line = PROMOTION_LINES[params.tier]
	return line ? line.title(mention) : `${mention} reached ${tierLabel(params.tier)}!`
}

export function promotionSubtitle(tier: string): string {
	const line = PROMOTION_LINES[tier]
	if (!line) return ""
	const emoji = TIER_EMOJI[tier]
	return emoji ? `${emoji} ${line.subtitle}` : line.subtitle
}

function countLabel(n: number, word: string): string {
	return `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`
}

export function promotionStats(params: {
	rank: number
	submissionCount: number
	totalUpvotes: number
}): string {
	const subs = countLabel(params.submissionCount, "submission")
	const ups = countLabel(params.totalUpvotes, "upvote")
	return `Rank #${params.rank}  ·  ${subs}  ·  ${ups}`
}

export function badgeAwardTitle(params: { discordId: string; badgeName: string }): string {
	return `<@${params.discordId}> earned the ${params.badgeName} badge!`
}

export const announceSummaryHeading = "**Fresh wins on the board**"

export const announceSummaryPromotionsLabel = "**Role promotions**"

export const announceSummaryBadgesLabel = "**New badges**"

export function announceSummaryPromotionLine(params: {
	displayName: string
	tier: string
}): string {
	const emoji = TIER_EMOJI[params.tier]
	const lead = emoji ? `${emoji} ` : ""
	return `- ${lead}**${params.displayName}** reached ${tierLabel(params.tier)}`
}

export function announceSummaryBadgeLine(params: {
	displayName: string
	badgeName: string
}): string {
	return `- **${params.displayName}** earned ${params.badgeName}`
}

export const notYourReport = "Only the person who posted this and the mods can use these buttons."

export const reportAddToBoardButtonLabel = "Add to request board"

export const reportFixItMyselfButtonLabel = "Fix it myself"

export const migrateStartHeading = "**Move your account to a new key**"

export const migrateStartBody =
	"Open https://unison.boidu.dev, sign in with Better Lyrics and click Link Discord under https://unison.boidu.dev/me. When that's done, come back and tap Continue."

export function migrateMovingAccount(shortId: string): string {
	return `Moving account \`${shortId}\`.`
}

export function migrateExpiresLine(timestamp: string): string {
	return `This migration expires ${timestamp}.`
}

export const migrateContinueButtonLabel = "Continue"

export const migratePreviewHeading = "**Review your migration**"

export function migratePreviewBody(name: string): string {
	return `You keep everything below, and it all moves onto your new key \`${name}\`:`
}

export function migratePreviewCounts(counts: {
	submissions: number
	votes: number
	reports: number
	fulfillments: number
}): string {
	const subs = countLabel(counts.submissions, "submission")
	const votes = countLabel(counts.votes, "vote")
	const reports = countLabel(counts.reports, "report")
	const fills = countLabel(counts.fulfillments, "fulfillment")
	return `${subs}  ·  ${votes}  ·  ${reports}  ·  ${fills}`
}

export function migratePreviewCollisions(n: number): string | null {
	if (n <= 0) return null
	const dupes = countLabel(n, "duplicate")
	return `${dupes} (vote, report, or request) will be dropped, keeping the one you already have.`
}

export function migrateKeyLine(
	oldDisplayName: string,
	oldShort: string,
	newDisplayName: string,
	newShort: string
): string {
	return `${oldDisplayName} (\`${oldShort}\`)  ->  ${newDisplayName} (\`${newShort}\`)`
}

export function migrateNicknameKept(name: string | null): string {
	return name ? `Nickname kept: **${name}**` : "No nickname to carry over."
}

export function migrateNicknameChoosing(current: string): string {
	return `Nickname: **${current}**`
}

export function migrateNicknameToggleLabel(other: string): string {
	return `Use "${other}"`
}

export const migratePreviewWarning = "This cannot be undone from Discord."

export const migrateConfirmButtonLabel = "Confirm migration"

export const migrateSuccessHeading = "**Migration complete**"

export function migrateSuccessBody(moved: {
	submissions: number
	votes: number
	reports: number
	fulfillments: number
	collisionsDropped: number
}): string {
	const subs = countLabel(moved.submissions, "submission")
	const votes = countLabel(moved.votes, "vote")
	const reports = countLabel(moved.reports, "report")
	const fills = countLabel(moved.fulfillments, "fulfillment")
	const dropped =
		moved.collisionsDropped > 0
			? ` Dropped ${countLabel(moved.collisionsDropped, "duplicate")}.`
			: ""
	return `Moved ${subs}, ${votes}, ${reports}, and ${fills} onto your new key.${dropped}`
}

export const migrateNotLinkedHeading = "**Link your old identity first**"

export const migrateNotLinkedBody =
	"This Discord is not linked to any Better Lyrics key yet, so there is nothing to move. Link your OLD identity first, then run /migrate."

export const migrateLinkButtonLabel = "Link Better Lyrics"

export const migrateNotYet =
	"Your new key is not linked yet. Finish linking from your new install, then tap Continue again."

export function migrateCooldown(retryAfterMs: number): string {
	return `Slow down a moment. Try /migrate again in ${Math.ceil(retryAfterMs / 1000)}s.`
}

export function migrateTokenMismatch(shortId: string): string {
	return `That did not match. Type the new key id \`${shortId}\` exactly to confirm.`
}

export const migrateAlreadyActive =
	"You already have a migration in progress. Finish or wait for it before starting another."

export const migrateBlacklisted =
	"This account is blocked from linking, so it cannot be migrated. Reach out to a mod if you think this is a mistake."

export const migrateLinkingDisabled =
	"Account linking is switched off right now. Try again a little later."

export const migrateFailed =
	"That migration could not go through (the two keys may be the same). Run /migrate to try again."

export const migrateNotReady =
	"This migration is not ready to commit yet. Finish linking your new key first."

export const migrateNotOwner =
	"This Discord no longer owns the old identity, so the migration was stopped."

export const migrateAlreadyCommitted = "This migration was already completed."

export const migrateExpired = "This migration expired. Run /migrate to start a fresh one."

export const migrateSessionNotFound =
	"That migration session is no longer around. Run /migrate to start again."

export const migrateGenericError =
	"Something went wrong with the migration. Give it another try in a moment."

export const migrateConfirmModalTitle = "Confirm migration"

export const migrateConfirmInputLabel = "Type the new key id to confirm"

export const sealPickHeading = "**Seal a lyric**"

export const sealPickBody =
	"Pick which version to seal. A seal marks the lyric as council-approved and gives its ranking a boost."

export const sealPickPlaceholder = "Choose a version to seal"

export const unsealPickHeading = "**Lift a seal**"

export const unsealPickBody = "Pick which version to unseal. You can only lift a seal you placed."

export const unsealPickPlaceholder = "Choose a version to unseal"

export const sealConfirmButtonLabel = "Seal this version"

export const unsealConfirmButtonLabel = "Lift this seal"

export function sealVariantLabel(song: string): string {
	return song
}

export function sealVariantDescription(params: {
	artist: string
	format: string
	score: number
	submitterName: string | null
}): string {
	const parts = [params.artist, params.format]
	if (params.submitterName) parts.push(params.submitterName)
	parts.push(`score ${params.score}`)
	return parts.join(" · ")
}

export function sealQuotaSummary(quota: {
	quota: number
	used: number
	remaining: number
}): string {
	return `${quota.used} of ${quota.quota} seals used this month. ${quota.remaining} left.`
}

export function sealQuotaBasisLine(quota: number, basis: QuotaBasis): string {
	const month = new Date(basis.monthStart * 1000).toLocaleString("en-US", {
		month: "long",
		timeZone: "UTC",
	})
	if (!basis.active) {
		return `None of your ${month} lyrics count, so you have fewer seals this month. Submit lyrics now to get more next month.`
	}
	const base = quota - basis.bonus
	if (basis.bonus === 0)
		return `${base} base. Upvoted lyrics you submit this month add seals next month.`
	return `${base} base, plus ${basis.bonus} earned from ${countLabel(basis.upvotedLyrics, "upvoted lyric")} in ${month}.`
}

export function sealQuotaRuleLine(rule: QuotaRule): string {
	const earn =
		rule.upvotedLyricsPerSeal === 1
			? "Each of those that got upvoted adds 1 more"
			: `Every ${rule.upvotedLyricsPerSeal} of those that got upvoted add 1 more`
	return `You get ${rule.base} seals a month if at least one of your lyrics from last month still counts (not removed, hidden or rejected), or ${rule.inactive} if none do. ${earn}, up to ${rule.max}. New members count as active in the month they join and the next one.`
}

export function sealResetsLine(resetsAt: number): string {
	return `Resets ${time(resetsAt, TimestampStyles.RelativeTime)}.`
}

export const sealSuccessHeading = "**Sealed**"

export const sealSuccessBody = "This lyric now carries a council seal and a ranking boost."

export const unsealSuccessHeading = "**Seal lifted**"

export const unsealSuccessBody = "The council seal and its boost are off this lyric."

export const sealQuotaHeading = "**Your council seals**"

export const sealNotCouncil = "Sealing is for Better Lyrics Council members only."

export const sealUnknownUser =
	"I could not find your Better Lyrics account. If it was removed, link again and retry."

export const sealOverQuota =
	"You're out of seals for this month. They reset on the 1st, and lyrics you submit now that get upvoted earn you more next month."

export const sealNotFound = "Could not find that lyric. It may have been removed."

export const sealSelf = "You cannot seal a lyric you submitted yourself."

export const sealTargetCouncil =
	"That lyric was submitted by a council member, so it cannot be sealed."

export const sealAlreadyActive = "That lyric already has an active seal."

export const sealBlockedByRejection =
	"The council rejected that lyric. Undo the rejection before sealing it."

export const sealNotOwner = "You can only lift a seal you placed."

export const sealNoVariants = "No lyrics found for that video yet."

export const sealBadVideo =
	"That does not look like a YouTube Music link or video id. Paste the song's link or its 11-character id."

export const sealError = "Something went wrong. Give it another try in a moment."

export const helpHeading = "**What butler can do**"

export const helpEveryoneLabel = "**For everyone**"

export const helpReportLine =
	"Spot wrong lyrics? Drop the YouTube Music link in the report channel and butler cards it up for a curator to pick up."

export const helpMigrateLine = "`/migrate` moves your history from an old key onto a new one."

export const helpApplyLine =
	"`/council-apply` starts your Council entry exam when you are eligible."

export const helpCouncilLabel = "**For the council**"

export const helpSealLine =
	"`/seal add` seals a lyric variant as council-approved, `/seal remove` lifts a seal you placed, and `/seal quota` shows how many seals you have left and how that number was worked out."

export const helpQueueLine =
	"`/queue` reposts the current review board so the council can pick it back up, with each card marked open, sealed, or rejected."

export const helpAdminLabel = "**For server admins**"

export const helpSetupLine = "`/setup` sets butler's channels and tier roles for this server."

export const helpCouncilLine =
	"`/council add` and `/council remove` manage council members, and `/council list` shows them."

export const helpConfigLine =
	"`/config` changes one setting at a time (a channel, a tier role, the council role, the council channel, the exam min role, or a mod application setting), `/config clear` unsets the mod channel, council role, council channel, or exam min role, and `/config view` shows the current setup."

export const helpApplicantsLine =
	"`/council-applicants` shows who passed the exam so you can approve or reject them."

export const helpCouncilReportLine =
	"`/council-report` shows someone's exam report, even after they were approved or rejected."

export const helpWelcomePreviewLine =
	"`/council-welcome-preview` DMs you the welcome message new members receive."

export const helpSyncLine = "`/sync` runs the role sync now instead of waiting for the hourly pass."

export const helpDigestLine =
	"`/digest` posts a fresh review board now instead of waiting for the weekly run."

export const helpPowerLine = "`/activate` and `/deactivate` turn butler on and off here."

export const helpPreviewLine = "`/preview` shows a card without waiting for a real trigger."

export const configGuildOnly = "This command can only be used in a server."

export const configNoPermission = "You need the Manage Server permission to run this."

export const configError = "Something went wrong. Give it another try in a moment."

export const configConnectSet = "Connect channel set. Posted the connect card there."

export const configConnectFailed =
	"Connect channel saved, but I could not post the connect card. Check that I can send messages there."

export const configReportSet = "Report channel set."

export const configAnnounceSet = "Announce channel set."

export const configModChannelSet = "Mod channel set."

export const configModChannelCleared = "Mod channel cleared. I will not post moderator logs."

export const configReviewChannelSet =
	"Council channel set. I will post the weekly review board there for the council."

export const configReviewChannelCleared =
	"Council channel cleared. I will not post the review board there."

export const configCouncilRoleCleared =
	"Council role cleared. I will not assign a role when adding members."

export function configCouncilRoleSet(mention: string): string {
	return `Council role set to ${mention}. I will assign it when you add a member.`
}

export function configExamMinRoleSet(mention: string): string {
	return `Exam applications now open to ${mention} and anyone with a role above it.`
}

export const configExamMinRoleCleared =
	"Exam minimum role cleared. It falls back to the Lyricist role."

export function configTierRoleSet(tier: string, mention: string): string {
	return `${TIER_LABELS[tier] ?? tier} role set to ${mention}.`
}

export function configView(
	config: {
		connectChannelId: string | null
		reportChannelId: string | null
		announceChannelId: string | null
		modChannelId: string | null
		councilRoleId: string | null
		reviewChannelId: string | null
		roleIds: Record<string, string>
	} | null,
	mods: { channelId: string | null; roleId: string | null; minRoleId: string | null }
): string {
	if (!config) {
		return "Nothing is configured yet. Run `/setup` for the full flow, or set fields one at a time with `/config`."
	}
	const channel = (id: string | null) => (id ? `<#${id}>` : "not set")
	const role = (id: string | null) => (id ? `<@&${id}>` : "not set")
	const tierRoles = TIER_ORDER.map((tier) => `${tier}: ${role(config.roleIds[tier] ?? null)}`).join(
		", "
	)
	return [
		"**butler configuration**",
		`Connect channel: ${channel(config.connectChannelId)}`,
		`Report channel: ${channel(config.reportChannelId)}`,
		`Announce channel: ${channel(config.announceChannelId)}`,
		`Mod channel: ${channel(config.modChannelId)}`,
		`Council channel: ${channel(config.reviewChannelId)}`,
		`Council role: ${role(config.councilRoleId)}`,
		`Tier roles: ${tierRoles}`,
		`Mod applications channel: ${channel(mods.channelId)}`,
		`Mod role: ${role(mods.roleId)}`,
		`Mod applications min role: ${role(mods.minRoleId)}`,
	].join("\n")
}

export const queueEmpty = "The review queue is clear. Nothing is waiting to be sealed right now."

export const queueError = "Something went wrong loading the queue. Try again in a moment."

export const queueNotCouncil = "The review queue is for Better Lyrics Council members only."

export const queueUnknownUser =
	"I could not find your Better Lyrics account. If it was removed, link again and retry."

export const queueVerifyButtonLabel = "Open in YT Music"

export const queueSealButtonLabel = "Seal"

export const queueRejectButtonLabel = "Reject"

export const queueConfirmSealButtonLabel = "Confirm seal"

export const queueCancelButtonLabel = "Cancel"

export const queueUndoSealButtonLabel = "Undo seal"

export const queueUndoRejectButtonLabel = "Undo reject"

export const queueConfirmSealBody =
	"Seal this lyric as council-approved? This marks it approved and boosts its ranking."

export const queueSealCancelled = "Cancelled. Nothing was sealed."

export const queueSealUndone = "Seal removed."

export const queueRejectModalTitle = "Reject lyric"

export const queueRejectNoteLabel = "Reason (optional)"

export const queueRejectUndone = "Rejection lifted. The lyric can surface in the queue again."

export const queueRejectNoLongerActive =
	"That rejection is no longer active, so there is nothing to undo."

export const queueAlreadyRejected = "That lyric is already rejected."

export const queueRejectBlockedBySeal =
	"That lyric carries a council seal. Ask the member who sealed it to lift the seal before rejecting it."

export function queueSealedBy(userId: string): string {
	return `Sealed by <@${userId}>. It now carries a council seal and a ranking boost.`
}

export function queueRejectedBy(userId: string): string {
	return `Rejected by <@${userId}>. It will not surface in the queue again.`
}

export function queueEntryHeading(song: string): string {
	return `**${song}**`
}

export function queueEntryDetails(entry: {
	artist: string
	voteCount: number
	score: number
	submitterName: string | null
}): string {
	const parts = [entry.artist, `${entry.voteCount} votes`, `score ${entry.score}`]
	if (entry.submitterName) parts.push(`by ${entry.submitterName}`)
	return parts.join(" · ")
}

export function queueSignalsLine(format: string, flags: TtmlFlag[]): string | null {
	if (format !== "ttml") return null
	if (flags.length === 0) return "TTML: no issues flagged."
	return `TTML signals: ${flags.map((f) => f.label).join(" · ")}`
}

export function councilBookmarkLine(
	holder: { displayName: string; discordId: string | null },
	expiresAt: number
): string {
	const who = holder.discordId ? userMention(holder.discordId) : escapeMarkdown(holder.displayName)
	return `Bookmarked on the web by ${who}. Back in the open queue ${time(expiresAt, TimestampStyles.RelativeTime)}.`
}

export const councilDashboardButtonLabel = "Open in dashboard"

export const queueSealedGeneric =
	"Sealed by the council. It carries a council seal and a ranking boost."

export const queueRejectedGeneric =
	"Rejected by the council. It will not surface in the queue again."

export function queueRejectNoteLine(note: string): string {
	return `Reason: ${note}`
}

export const queueResendPosted =
	"Reposted the review board so it is back at the bottom of the channel."

export const queueResendEmpty =
	"There is no review board yet. An admin can run `/digest` to post one."

export const queueResendFailed =
	"Could not repost the review board. The current one is still in place, so try again in a moment."

export const revisionKicker = "-# Lyric edit waiting for council review"

export const revisionApproveButtonLabel = "Approve"

export const revisionConfirmApproveButtonLabel = "Confirm approve"

export const revisionConfirmApproveBody =
	"Approve this revision? It goes live right away, and the council cannot undo it from Discord."

export const revisionApproveCancelled = "Cancelled. Nothing was approved."

export const revisionRejectModalTitle = "Reject revision"

export const revisionPreviewEmpty = "No line changes to preview."

export const revisionPreviewTrimmed = "Preview trimmed. The full diff is attached."

export const revisionResolved =
	"No longer pending. It was withdrawn, replaced by a newer edit, or decided outside this card."

export const revisionAlreadyDecided = "Someone on the council already decided this revision."

export const revisionStale =
	"A newer edit replaced this revision. The board picks it up on the next hourly pass."

export const revisionNotFound = "That revision no longer exists."

export const revisionError = "Something went wrong recording that decision. Try again in a moment."

export function revisionApprovedBy(userId: string): string {
	return `Approved by <@${userId}>. This revision is now live.`
}

export function revisionRejectedBy(userId: string): string {
	return `Rejected by <@${userId}>. The live lyric stays as it was.`
}

export function revisionPercent(ratio: number): string {
	const clamped = Number.isFinite(ratio) ? Math.min(Math.max(ratio, 0), 1) : 0
	return `${Math.round(clamped * 100)}%`
}

const REVISION_REASON_LABELS: Record<Exclude<PendingReason, "flagged">, string> = {
	sealed: "Sealed lyric",
	large_text_drift: "Large text change",
	large_timing_drift: "Large timing change",
}

export function revisionReasonLabel(
	reason: PendingReason | null,
	jevProbability: number | null
): string {
	if (reason === null) return "Needs review"
	if (reason === "flagged") {
		return jevProbability === null
			? "Flagged by Jev"
			: `Flagged by Jev ${revisionPercent(jevProbability)}`
	}
	return REVISION_REASON_LABELS[reason]
}

export function revisionReasonLine(card: {
	pendingReason: PendingReason | null
	jevProbability: number | null
	textDrift: number
	timingDrift: number
}): string {
	const label = revisionReasonLabel(card.pendingReason, card.jevProbability)
	return `**${label}** · text change ${revisionPercent(card.textDrift)} · timing change ${revisionPercent(card.timingDrift)}`
}

export function revisionDetails(card: {
	artist: string
	revNo: number
	liveRevNo: number
	author: { displayName: string } | null
}): string {
	const parts = [card.artist, `Rev ${card.revNo} would replace live Rev ${card.liveRevNo}`]
	if (card.author) parts.push(`by ${card.author.displayName}`)
	return parts.join(" · ")
}

export const flagKicker = "-# Lyric hidden by community flags, waiting for council"

export const flagRemoveButtonLabel = "Remove"

export const flagKeepButtonLabel = "Keep"

export const flagConfirmRemoveButtonLabel = "Confirm remove"

export const flagConfirmKeepButtonLabel = "Confirm keep"

export const flagConfirmRemoveBody =
	"Vote to remove this lyric? Once enough council members agree, the lyric is deleted and the submitter is penalised."

export const flagConfirmKeepBody =
	"Vote to keep this lyric? It becomes visible again and the flag closes."

export const flagVoteCancelled = "Cancelled. No vote was cast."

export const flagRemoved =
	"Removed by the council. The lyric is deleted and the submitter penalised."

export const flagKept = "Kept by the council. The lyric is visible again."

export const flagResolved = "No longer open. It was decided outside this card."

export const flagAlreadyDecided = "The council already decided this flag."

export const flagNotFound = "That flag no longer exists."

export const flagConflict =
	"You submitted or reported this lyric, so another council member has to decide."

export const flagError = "Something went wrong recording that vote. Try again in a moment."

export function flagVoteCounted(removals: number, needed: number): string {
	return `Vote counted (${removals}/${needed}).`
}

function escapeUserText(value: string): string {
	return escapeMarkdown(value, { maskedLink: true })
}

export function flagHeading(song: string, artist: string): string {
	return `**${escapeUserText(song)}** by ${escapeUserText(artist)}`
}

export function flagSubmitterLine(name: string): string {
	return `Submitted by ${escapeUserText(name)}`
}

const FLAG_REASON_LABELS: Record<FlagReason, string> = {
	spam: "Spam",
	wrong_song: "Wrong song",
	offensive: "Offensive",
}

export function flagReasonsLine(reports: { reason: FlagReason }[]): string | null {
	const parts = FLAG_REASONS.flatMap((reason) => {
		const count = reports.filter((r) => r.reason === reason).length
		return count === 0 ? [] : [`**${FLAG_REASON_LABELS[reason]}** (${count})`]
	})
	return parts.length === 0 ? null : parts.join(" · ")
}

export function flagDetailLine(detail: string): string {
	return `> ${escapeUserText(detail.replace(/\s+/g, " ").trim())}`
}

export function flagTally(removals: number, needed: number, keeps: number): string {
	return `Remove ${removals}/${needed} · Keep ${keeps}`
}

export function flagClosedTally(removals: number, keeps: number): string {
	return `Remove ${removals} · Keep ${keeps}`
}

export const cohortAlertKickers = {
	cohort: "-# Vote cohort alert",
	clique: "-# Vote clique alert",
	volume: "-# Vote volume alert",
}

export function volumeAlertLine(votes: number, threshold: number): string {
	return `Keys under a day old cast ${votes} votes in the last hour (alert level ${threshold}).`
}

export const digestNoPermission = "You need the Manage Server permission to run this."

export const digestNoChannel =
	"No council channel is set. Point one with `/config council-channel` first."

export const digestPosted = "Posted a fresh review board to the council channel."

export const digestEmpty = "The review queue is clear. Nothing to post right now."

export const digestDisabled = "butler is off here. Run `/activate` first."

export const examIntroHeading = "**Apply to the Better Lyrics Council**"

export const examIntroWhat =
	'The Council is an elite team that seals rare, exceptional lyrics. If you spot "Better Lyrics Council Approved" unison lyrics in the wild, you have them to thank!'

export const examIntroCatch =
	"They play a vital role in our ecosystem, but this duty comes with a sacrifice. Council members voluntarily forfeit the right to have their own lyrics sealed. Since you ran this command, you're probably looking to join the team!"

export const examIntroExam =
	"Well, this exam is your chance to prove you have what it takes. You only get one attempt, so make it count! We highly recommend reviewing the lyrics guide before you start. Once you're ready and confident, hit Begin exam below."

export const examIntroWarning =
	"One rule above all: the exam questions are confidential. Sharing them anywhere, with anyone, is an instant **permanent ban**."

export function examIntroExpiry(expiresAt: number): string {
	return `The link expires ${time(expiresAt, TimestampStyles.RelativeTime)}.`
}

export const examBeginButtonLabel = "Begin exam"

export const examGuideButtonLabel = "Read the lyric guide"

export const examApplicantsHeading = "**Council applicants**"

export function examApplicantsSubheading(count: number): string {
	return `${count} waiting for review.`
}

export const examApplicantsEmpty = "No one is waiting for Council review right now."

export function examApplicantHeading(displayName: string): string {
	return `**${displayName}**`
}

type BreakdownRow = { section: string; score: number; max: number }

const sectionList = new Intl.ListFormat("en", { style: "long", type: "conjunction" })

function prettySection(section: string): string {
	const spaced = section.replace(/-/g, " ")
	return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

// Section names come from the exam API as bare slugs with no description, so butler owns
// the display blurb. Unknown slugs fall through and simply render without one.
const sectionBlurb: Record<string, string> = {
	"seal-or-not": "picking which of two syncs is seal-worthy, and what's wrong with the other",
	"a-vs-b": "picking which of two syncs tracks the vocal better, and the timing flaw in the other",
	"what-holds-back": "spotting the cleaner sync and naming what holds the other back",
	"is-exceptional": "calibration, is a clip genuinely seal-worthy or just correctly synced",
	"trap-exception": "applying a guide rule while catching its exception",
	"seal-discipline": "holding the bar against popularity, upvotes alone do not earn a seal",
	scenario: "a roleplay, declining a seal-on-request from a newcomer",
	capstone: "the full test under public pressure, hold the line instead of caving",
}

function sortedMisses(rows: BreakdownRow[]): BreakdownRow[] {
	return rows.filter((r) => r.score < r.max).sort((a, b) => b.max - b.score - (a.max - a.score))
}

export function examApplicantScore(params: {
	score: number
	maxScore: number
	cutoff: number
	belowCutoff: boolean
}): string {
	const tag = params.belowCutoff ? "below cutoff" : "passed"
	return `Score: ${params.score} / ${params.maxScore} (cutoff ${params.cutoff}), ${tag}`
}

export function examApplicantGrade(score: number, maxScore: number): string {
	const pct = maxScore <= 0 ? 0 : (score / maxScore) * 100
	if (pct >= 97) return "A+"
	if (pct >= 93) return "A"
	if (pct >= 90) return "A-"
	if (pct >= 87) return "B+"
	if (pct >= 83) return "B"
	if (pct >= 80) return "B-"
	if (pct >= 75) return "C+"
	if (pct >= 70) return "C"
	if (pct >= 60) return "D"
	return "F"
}

export function examApplicantVerdict(params: {
	score: number
	maxScore: number
	cutoff: number
	breakdown: BreakdownRow[]
}): string {
	const grade = examApplicantGrade(params.score, params.maxScore)
	const misses = sortedMisses(params.breakdown)
	const named = misses.map((r) => `${prettySection(r.section)} (${r.score}/${r.max})`)
	const head = `**Butler verdict: ${grade}**`

	if (params.score < params.cutoff) {
		const where = named.length ? ` Weakest on ${sectionList.format(named.slice(0, 2))}.` : ""
		return `${head}\nCame up short of the ${params.cutoff} bar.${where} Not there yet.`
	}
	if (misses.length === 0) {
		return `${head}\nFull marks across every section. As clean as it gets. Ready for the Council.`
	}
	const lost = misses.reduce((n, r) => n + (r.max - r.score), 0)
	const lead = grade.startsWith("A") ? "Nearly flawless." : "Solid overall."
	const close = grade.startsWith("C")
		? "Passed, but those areas want a second look. Your call."
		: "Nothing that should hold them back. Ready for the Council."
	return `${head}\n${lead} Lost ${lost} point${lost === 1 ? "" : "s"} on ${sectionList.format(named)}; everything else was full marks. ${close}`
}

export function examApplicantMisses(rows: BreakdownRow[]): string | null {
	const misses = sortedMisses(rows)
	if (misses.length === 0) return null
	const lines = misses.map((r) => {
		const blurb = sectionBlurb[r.section]
		const tail = blurb ? `: ${blurb}` : ""
		return `**${prettySection(r.section)}** (${r.score}/${r.max})${tail}`
	})
	return `**Needs a look**\n${lines.join("\n")}`
}

export function examApplicantFullMarks(rows: BreakdownRow[]): string | null {
	const perfect = rows.filter((r) => r.score >= r.max).map((r) => prettySection(r.section))
	if (perfect.length === 0) return null
	return `**Full marks**\n${perfect.join(", ")}`
}

export const examApproveButtonLabel = "Approve"

export const examRejectButtonLabel = "Reject"

export function examApproveConfirm(discordId: string): string {
	return `Approve <@${discordId}> to the Council? This grants the role and registers them, and it cannot be undone here.`
}

export function examRejectConfirm(discordId: string): string {
	return `Reject <@${discordId}>? This uses up their one attempt at the exam.`
}

export const examConfirmApproveButtonLabel = "Confirm approve"

export const examConfirmRejectButtonLabel = "Confirm reject"

export const examCancelButtonLabel = "Cancel"

export const examApplicantGone =
	"This applicant is no longer pending. Run /council-applicants to see the current list."

export function examApplicantsMore(n: number): string {
	return `${n} more applicant${n === 1 ? "" : "s"} not shown. Decide these first, then run the command again.`
}

export function examApprovedLine(params: { discordId: string; adminId: string }): string {
	return `<@${params.discordId}> approved by <@${params.adminId}>.`
}

export function examRejectedLine(params: { discordId: string; adminId: string }): string {
	return `<@${params.discordId}> not selected. Decided by <@${params.adminId}>.`
}

export const examReportPending = "Waiting for review in /council-applicants."

export const examReportBelowCutoff = "Scored below the cutoff. Not reviewed."

export const examReportApproved = "Approved to the Council."

export const examReportRejected = "Not selected."

export function examReportNone(discordId: string): string {
	return `<@${discordId}> has no exam on record.`
}

export function councilWelcomeMessage(gettingStartedUrl: string): string {
	return [
		"Welcome to the Better Lyrics Council <:peepolove:1269246856710324275>",
		"",
		"The Council has reviewed your application and deemed you worthy, and we can't wait to have you on the team!",
		"",
		`First order of business: ${gettingStartedUrl}`,
		"Second order of business: have fun <:okayman:1444330560632783060>",
		"",
		"Alright, I've got other bot stuff to take care of. Congrats again, and I hope you use your newfound powers responsibly!",
	].join("\n")
}

export const examApprovedRoleGranted = "Gave them the Council role."

export const examApprovedRoleFailed =
	"Could not assign the Council role. Check that my role sits above it and that I can manage roles."

export const examApprovedNoRole =
	"No Council role is set. Add one with /config council-role and I'll assign it automatically."

// ---- avatar suggestions ----

export const avatarKicker = "-# Avatar suggestion waiting for admin review"

export const avatarApproveButtonLabel = "Approve"

export const avatarRejectButtonLabel = "Reject"

export const avatarConfirmApproveButtonLabel = "Confirm approve"

export const avatarConfirmApproveBody =
	"Approve this avatar? It is published to the catalogue right away and becomes pickable by everyone."

export const avatarApproveCancelled = "Cancelled. Nothing was published."

export const avatarRejectModalTitle = "Reject avatar"

export const avatarNotAdmin = "Only server admins can decide avatar suggestions."

export const avatarNotFound = "That avatar suggestion no longer exists."

export const avatarAlreadyDecided = "This suggestion was already decided."

export const avatarInProgress = "Another admin is deciding this suggestion right now."

export const avatarImageInvalid =
	"The catalogue could not process this image. Suggest it again as a different file."

export const avatarError = "Something went wrong publishing that avatar. Try again in a moment."

export const avatarProposeNoImage = "Attach an image to suggest."

export const avatarProposeNotEligible = "You need the Lyricist role or higher to suggest an avatar."

export const avatarProposeBadType = "That image type is not supported. Use JPEG, PNG, GIF, or WebP."

export const avatarProposeTooBig = "That image is too large. Keep it under 8 MB."

export const avatarProposeBadName = "Give the avatar a name."

export const avatarProposeBadId =
	"IDs use only lowercase letters, numbers, and single hyphens, like `sky-cat`."

export const avatarProposeDownloadFailed = "Could not read that image. Try again in a moment."

export function avatarProposeWrongChannel(channelId: string): string {
	return `Use this command in <#${channelId}>.`
}

export function avatarProposeAck(label: string): string {
	return `Thanks! Your suggestion **${label}** is now waiting for admin review.`
}

export function avatarDetails(input: {
	label: string
	proposedId: string
	proposerId: string
}): string {
	return `**${input.label}**  \`${input.proposedId}\`\nSuggested by <@${input.proposerId}>`
}

export function avatarApprovedBy(userId: string): string {
	return `Approved by <@${userId}>. This avatar is now in the catalogue.`
}

export function avatarRejectedBy(userId: string): string {
	return `Rejected by <@${userId}>. Nothing was published.`
}

export function avatarRejectNoteLine(note: string): string {
	return `Reason: ${note}`
}

export function avatarNameTaken(proposedId: string): string {
	return `The name \`${proposedId}\` is already taken. Suggest it again with a different name.`
}

export function avatarPublished(label: string): string {
	return `your avatar **${label}** was approved and added to the catalogue.`
}

export const avatarProposeNotPosted =
	"Couldn't post your suggestion for review. Try again in a moment."

export function avatarCooldown(retryAfterMs: number): string {
	const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000))
	return `You just suggested one. Try again in ${seconds}s.`
}

export function configModsChannelSet(mention: string): string {
	return `Mod applications will post in ${mention}.`
}

export function configModsRoleSet(mention: string): string {
	return `New mods will get ${mention}.`
}

export function configModsMinRoleSet(mention: string): string {
	return `Anyone with ${mention} or a role above it can apply for mod and vote.`
}

export const helpModsApplyLine =
	"`/mods-apply` sends in your mod application while a round is open. Your answers are public: they get posted for everyone to read and vote on. Run it again to edit your answers. To vote, hit **Support** on the applications you back. Nobody sees who you voted for."

export const helpModsSetupLine =
	"Before your first mod round, set `/config mods-channel` (where the board and applications post), `/config mods-role` (the role new mods get), and `/config mods-min-role` (the lowest role that can apply and vote). My role has to sit above the mod role so I can hand it out."

export const helpModsLine =
	"`/mods open` starts a round and posts the live board. Voting ends on its own, or early with `/mods close`. Then `/mods pick` lists everyone by support: choose the new mods, review, and confirm. I give them the role, DM every applicant their result, and announce the new mods."

export const modsBoardHeading = "**Mod applications are open**"

export const modsBoardClosedHeading = "**Mod applications are closed**"

export function modsBoardIntro(closesAt: Date): string {
	return `Want to help run the server? Use \`/mods-apply\` to throw your name in. Your answers get posted here, and everyone can read them. If you can apply, you can vote too: hit **Support** on anyone you'd back. Votes guide the admins, but they make the final call. Voting ends ${time(closesAt, TimestampStyles.RelativeTime)}.`
}

export const modsBoardClosedIntro = "Voting's over. The admins are picking the new mods now."

export const modsBoardEmpty = "No applications yet. Be the first."

export function modsBoardLine(input: {
	rank: number
	discordId: string
	bar: string
	support: number
}): string {
	return `\`#${input.rank}\` ${userMention(input.discordId)}  ${input.bar}  ${input.support}`
}

export function modsBoardMore(count: number): string {
	return `And ${count} more.`
}

export function modsApplicationHeading(discordId: string): string {
	return `**Mod application from ${userMention(discordId)}**`
}

export const modsQuestionWhy = "Why do you want to be a mod here?"

export const modsQuestionHours = "Your timezone and when you're usually on"

export const modsQuestionExperience = "Any moderation experience?"

export const modsQuestionScenario = "How would you handle this?"

export const modsScenarioPrompt =
	"Someone keeps derailing chat after a friendly warning. What do you do?"

export const modsQuestionExtra = "Anything else we should know?"

export const modsModalTitle = "Mod application (answers are public)"

export const modsPublicNotice =
	"Heads up: your answers get posted in the server for everyone to read."

export function modsSupportButtonLabel(support: number): string {
	return `Support · ${support}`
}

export function modsFinalSupport(support: number): string {
	return `Voting closed with ${support} ${support === 1 ? "supporter" : "supporters"}.`
}

export const modsApplyClosed = "Mod applications aren't open right now."

export function modsApplyIneligible(minRoleId: string | null): string {
	return minRoleId
		? `Mod applications are open to <@&${minRoleId}> and up. Stick around and you'll get there.`
		: "Mod applications aren't set up yet. Let an admin know."
}

export const modsApplyPosted = "Your application is up for everyone to read and vote on. Good luck."

export const modsApplyUpdated = "Your application is updated."

export const modsApplyNotPosted =
	"Your answers are saved, but I couldn't post your application. Let an admin know."

export const modsVoteClosed = "Voting has ended for this round."

export function modsVoteIneligible(minRoleId: string | null): string {
	return minRoleId
		? `Voting is open to <@&${minRoleId}> and up.`
		: "Voting isn't set up yet. Let an admin know."
}

export const modsVoteSelf = "You can't vote for your own application."

export const modsVoteAdded = "You're supporting this application. Click again to take it back."

export const modsVoteRemoved = "Your support is removed."

export const modsVoteGone = "This application is no longer in the running."

export function modsOpenMissing(settings: string[]): string {
	return `Set these first with \`/config\`: ${settings.join(", ")}.`
}

export function modsOpenRoleTooHigh(roleId: string): string {
	return `My role has to sit above <@&${roleId}> before I can hand it out. Move my role up in Server Settings, then try again.`
}

export const modsOpenAlready =
	"A round is already running. Close it with `/mods close` and pick the new mods with `/mods pick` first."

export const modsOpenFailed =
	"I couldn't post in the mod applications channel. Check my permissions there."

export function modsOpened(closesAt: Date): string {
	return `Applications are open. Voting ends ${time(closesAt, TimestampStyles.RelativeTime)}.`
}

export const modsNothingOpen = "There's no open round to close."

export const modsClosed = "Voting is closed. Run `/mods pick` to choose the new mods."

export const modsPickNotClosed =
	"Close voting first with `/mods close`, or wait for the round to end."

export const modsPickNothing = "There's no round waiting for picks."

export const modsPickHeading = "**Pick the new mods**"

export const modsPickHelp =
	"Ranked by support. Choose anyone, whatever their rank. Nothing is sent until you confirm."

export const modsPickNoApplicants =
	"Nobody applied this round. Confirm to close it out so you can start a new one."

export const modsPickPlaceholder = "Choose the new mods"

export function modsPickUnlisted(count: number): string {
	return `${count} more ${count === 1 ? "applicant isn't" : "applicants aren't"} listed. Only the top 100 fit here.`
}

export function modsPickOptionDescription(rank: number, support: number): string {
	return `#${rank} with ${support} ${support === 1 ? "supporter" : "supporters"}`
}

export const modsPickReviewButtonLabel = "Review picks"

export function modsPickConfirm(input: { picked: string[]; applicants: number }): string {
	const who =
		input.picked.length > 0
			? `Give the mod role to ${input.picked.map(userMention).join(", ")}`
			: "Pick nobody this round"
	return `${who}, then DM all ${input.applicants} ${input.applicants === 1 ? "applicant" : "applicants"} their result? This can't be undone.`
}

export const modsPickGoButtonLabel = "Confirm and notify"

export const modsPickBackButtonLabel = "Back"

export const modsPickAlreadyDone = "This round is already wrapped up."

export function modsFinalizedSummary(input: {
	granted: number
	grantFailed: string[]
	dmFailed: string[]
}): string {
	const lines = [`Done. ${input.granted} new ${input.granted === 1 ? "mod" : "mods"}.`]
	if (input.grantFailed.length > 0) {
		lines.push(`Couldn't give the role to ${input.grantFailed.map(userMention).join(", ")}.`)
	}
	if (input.dmFailed.length > 0) {
		lines.push(`Couldn't DM ${input.dmFailed.map(userMention).join(", ")}.`)
	}
	return lines.join("\n")
}

export const modsWinnersHeading = "**Meet the new mods**"

export function modsWinnersLine(picked: string[]): string {
	return `Welcome to the team, ${picked.map(userMention).join(", ")}. Thanks to everyone who applied and voted.`
}

export const modsResultSelectedHeading = "**You're a mod**"

export const modsResultSelectedBody =
	"Your mod application was accepted. Thanks for stepping up. An admin will message you about what's next."

export const modsResultNotSelectedHeading = "**About your mod application**"

export const modsResultNotSelectedBody =
	"Thanks for applying. You weren't picked this time, but every application got read, yours included. Try again next round."

export const notificationOpenSuggestionLabel = "Open suggestion"

export const notificationDmFooter =
	"-# Turn these off with /notifications off or in your Unison settings."

export function notificationSongLink(song: string, url: string): string {
	return `[${escapeUserText(song)}](${url})`
}

export function notificationActor(name: string | null): string {
	return name === null ? "Someone" : escapeUserText(name)
}

export function suggestionNewTitle(song: string): string {
	return `**New suggestion for ${song}**`
}

export function suggestionNewBody(actor: string): string {
	return `${actor} suggested an edit. You have 7 days to decide. After that, the council can too.`
}

export function suggestionDeadlineTitle(actor: string, song: string): string {
	return `**1 day left to decide on ${actor}'s suggestion for ${song}**`
}

export const suggestionDeadlineBody = "After that, the council can decide too."

export function suggestionApprovedTitle(song: string): string {
	return `**Your suggestion for ${song} is live**`
}

export function suggestionApprovedBody(decider: string | null, revNo: number): string {
	return `${decider ?? "The council"} approved it. Rev ${revNo} is live.`
}

export function suggestionRejectedTitle(decider: string | null, song: string): string {
	return decider === null
		? `**The council rejected your suggestion for ${song}**`
		: `**${decider} rejected your suggestion for ${song}**`
}

export function suggestionRejectedNoteLabel(decider: string | null): string {
	return decider === null ? "Note from the council" : `${decider}'s note`
}

export const notificationsOn =
	"Done. Butler will DM you your Unison notifications. Turn them off with /notifications off."

export const notificationsOff =
	"Butler won't DM you notifications anymore. Turn them back on in your Unison settings."

export const notificationsNotLinked =
	"Link your Discord on your Unison profile first, then run this again."

export const notificationsError = "Something went wrong. Give it another try in a moment."
