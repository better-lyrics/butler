import { randomUUID } from "node:crypto"
import { fetchImageBytes, imageFileName } from "@/avatars/download"
import {
	ALBUM_ART_SIZE,
	AVATAR_SUGGESTION_RETENTION_MS,
	AVATAR_SUGGEST_COOLDOWN_MS,
	COHORT_ALERT_INTERVAL_MS,
	COUNCIL_GETTING_STARTED_URL,
	COUNCIL_WELCOME_GIF_URL,
	MIGRATE_COOLDOWN_MS,
	MODS_REFRESH_MS,
	NOTIFY_INTERVAL_MS,
	SYNC_INTERVAL_MS,
	TIER_ORDER,
	isReviewDue,
	loadConfig,
	shouldConnectToDiscord,
} from "@/config"
import { avatarNotAdmin, avatarPublished, queueEmpty } from "@/copy/strings"
import {
	type AvatarSuggestion,
	claimSuggestion,
	createSuggestion,
	deleteSuggestion,
	getSuggestion,
	markSuggestionDecided,
	pruneDecidedSuggestions,
	releaseSuggestion,
	setSuggestionCard,
} from "@/db/avatar-suggestions"
import { getBadgeHoldings, isSeeded, markSeeded, setBadgeHolding } from "@/db/badge-holdings"
import {
	hasCouncilWelcome,
	listCouncilRoleMembers,
	recordCouncilWelcome,
	replaceCouncilRoleMembers,
} from "@/db/council-roles"
import { getPostedApplicantIds, planApplicantPosts, recordApplicantPost } from "@/db/exam-board"
import {
	type GuildConfig,
	getExamMinRoleId,
	getGuildConfig,
	getModsConfig,
	getReviewLastPostedAt,
	listGuildConfigs,
	markReviewPosted,
	setGuildField,
	setTierRole,
} from "@/db/guild-config"
import { deleteHolding, getAllHoldings, setHolding } from "@/db/holdings"
import { applySchema, createPool } from "@/db/pool"
import {
	getBoard,
	getBoardCard,
	replaceBoard,
	setBoardBookmark,
	updateBoardCard,
} from "@/db/review-board"
import {
	type RevisionDecisionRecord,
	forgetRevisionRow,
	getRevisionBoardRow,
	listRevisionBoard,
	markRevisionDecided,
	recordRevisionPost,
	setRevisionBookmark,
} from "@/db/revision-board"
import { type PlannedCard, carryForwardStates, syncBoard } from "@/discord/board-sync"
import { applyBookmarkEdits, bookmarkLookup, planBookmarkEdits } from "@/discord/bookmark-sync"
import { createDiscordClient } from "@/discord/client"
import { postCohortAlerts } from "@/discord/cohort-alerts"
import {
	avatarCommand,
	handleAvatarApprove,
	handleAvatarApproveCancel,
	handleAvatarApproveConfirm,
	handleAvatarPropose,
	handleAvatarReject,
	handleAvatarRejectSubmit,
} from "@/discord/commands/avatar"
import { configCommand, handleConfig } from "@/discord/commands/config"
import { type CouncilRoleOutcome, councilCommand, handleCouncil } from "@/discord/commands/council"
import {
	councilApplicantsCommand,
	handleCouncilApplicantApprove,
	handleCouncilApplicantApprovePrompt,
	handleCouncilApplicantCancel,
	handleCouncilApplicantReject,
	handleCouncilApplicantRejectPrompt,
	handleCouncilApplicants,
} from "@/discord/commands/council-applicants"
import { councilApplyCommand, handleCouncilApply } from "@/discord/commands/council-apply"
import { councilReportCommand, handleCouncilReport } from "@/discord/commands/council-report"
import {
	councilWelcomePreviewCommand,
	handleCouncilWelcomePreview,
} from "@/discord/commands/council-welcome-preview"
import { type DigestResult, digestCommand, handleDigest } from "@/discord/commands/digest"
import {
	handleFlagVote,
	handleFlagVoteCancel,
	handleFlagVoteConfirm,
} from "@/discord/commands/flag"
import { handleHelp, helpCommand } from "@/discord/commands/help"
import { handleMigrate, migrateCommand } from "@/discord/commands/migrate"
import {
	handleMods,
	handleModsPickBack,
	handleModsPickGo,
	handleModsPickReview,
	handleModsPickSelect,
	modsCommand,
} from "@/discord/commands/mods"
import {
	handleModsApply,
	handleModsApplySubmit,
	handleModsSupport,
	modsApplyCommand,
} from "@/discord/commands/mods-apply"
import { handleNotifications, notificationsCommand } from "@/discord/commands/notifications"
import {
	activateCommand,
	deactivateCommand,
	handleActivate,
	handleDeactivate,
} from "@/discord/commands/power"
import { handlePreview, previewCommand } from "@/discord/commands/preview"
import {
	QUEUE_LIMIT,
	handleQueue,
	handleQueueReject,
	handleQueueRejectSubmit,
	handleQueueRejectUndo,
	handleQueueSeal,
	handleQueueSealCancel,
	handleQueueSealConfirm,
	handleQueueSealUndo,
	queueCommand,
} from "@/discord/commands/queue"
import {
	handleRevisionApprove,
	handleRevisionApproveCancel,
	handleRevisionApproveConfirm,
	handleRevisionReject,
	handleRevisionRejectSubmit,
} from "@/discord/commands/revision"
import { handleSeal, handleSealPick, handleSealUnpick, sealCommand } from "@/discord/commands/seal"
import { handleSetup, setupCommand } from "@/discord/commands/setup"
import { type SyncTrigger, handleSync, syncCommand } from "@/discord/commands/sync"
import { buildAnnounceSummaryCards } from "@/discord/components/announce-summary-card"
import {
	type AvatarOutcome,
	avatarCardEdit,
	buildAvatarCard,
} from "@/discord/components/avatar-card"
import { buildBadgeAwardCard } from "@/discord/components/badge-award-card"
import { type CardPayload, buildConnectCard } from "@/discord/components/connect-card"
import { buildApplicantCard, buildCouncilWelcomeCard } from "@/discord/components/exam-card"
import { buildPromotionCard } from "@/discord/components/promotion-card"
import {
	buildBoardCard,
	buildQueueCard,
	buildQueueSealedCard,
} from "@/discord/components/queue-card"
import { buildRevisionCard, revisionCardEdit } from "@/discord/components/revision-card"
import { meetsMinRole } from "@/discord/eligibility"
import { createFlagBoardRunner } from "@/discord/flag-board-runner"
import { handleAddToBoard, handleReportMessage } from "@/discord/flows/report"
import { isGoneFromGuild, unlessGoneFromGuild } from "@/discord/gone-from-guild"
import { routeInteraction } from "@/discord/interactions/router"
import { handleMigrateCommit, handleMigrateConfirm } from "@/discord/migrate/confirm"
import { handleMigrateContinue } from "@/discord/migrate/continue"
import { createCooldown } from "@/discord/migrate/cooldown"
import { type ModLogEvent, formatModLogEvent } from "@/discord/mod-log"
import { createCoalescer } from "@/discord/mods/coalesce"
import { type ModsDeps, closeExpiredRounds, renderBoard, renderCard } from "@/discord/mods/round"
import { deliverNotifications } from "@/discord/notification-delivery"
import { planRevisionBoard, revisionOutcomeOf } from "@/discord/revision-board-sync"
import { assertRoleHierarchy, createRoleApplier } from "@/roles/apply"
import { planCouncilAdmins, readManageAccess } from "@/roles/council-admins"
import { type CouncilRoleMember, planCouncilRoles } from "@/roles/council-roles"
import { type SyncResult, runSync } from "@/roles/sync"
import {
	type DiscordProfile,
	type PendingRevisionCard,
	type QueueEntry,
	createUnisonClient,
} from "@/unison/client"
import { pushDiscordProfiles, toDiscordProfile } from "@/unison/discord-profiles"
import { createYoutubeiSource, fetchTrackMeta } from "@/ytm/metadata"
import {
	type ButtonInteraction,
	DiscordAPIError,
	Events,
	type Guild,
	type Interaction,
	type Message,
	MessageFlags,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
} from "discord.js"

const config = loadConfig(process.env)

const pool = createPool(config.databaseUrl)
await applySchema(pool)

const unison = createUnisonClient({
	baseUrl: config.unison.baseUrl,
	botSecret: config.unison.botSecret,
})

async function councilChannelId(): Promise<string | null> {
	const gc = await getGuildConfig(pool, config.guildId)
	return gc?.enabled && gc.reviewChannelId ? gc.reviewChannelId : null
}

async function postToChannel(
	channelId: string,
	payload: CardPayload,
	what: string
): Promise<{ channelId: string; messageId: string } | null> {
	const channel = await discord.channels.fetch(channelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return null
	const message = await channel.send(payload).catch((err) => {
		console.error(`${what} post failed`, err)
		return null
	})
	return message ? { channelId: channel.id, messageId: message.id } : null
}

const flagBoard = createFlagBoardRunner({
	pool,
	guildId: config.guildId,
	unison,
	councilChannelId,
	editBoardMessage: (channelId, messageId, payload) =>
		editBoardMessage(channelId, messageId, payload),
	postToChannel: (channelId, payload) => postToChannel(channelId, payload, "flag board"),
})

const migrateCooldown = createCooldown({ windowMs: MIGRATE_COOLDOWN_MS, now: () => Date.now() })

const avatarSuggestCooldown = createCooldown({
	windowMs: AVATAR_SUGGEST_COOLDOWN_MS,
	now: () => Date.now(),
})

async function resolveKeyId(discordId: string): Promise<string | null> {
	const links = await unison.getBotLinks()
	return links.find((l) => l.discordId === discordId)?.keyId ?? null
}

async function setCouncilRole(discordId: string, on: boolean): Promise<CouncilRoleOutcome> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.councilRoleId) return "not_configured"
	try {
		const guild = await discord.guilds.fetch(config.guildId)
		const member = await guild.members.fetch(discordId).catch(() => null)
		if (!member) return "failed"
		if (on) await member.roles.add(gc.councilRoleId)
		else await member.roles.remove(gc.councilRoleId)
		return "done"
	} catch (err) {
		console.error("council role change failed", err)
		return "failed"
	}
}

// Best-effort welcome DM on approval; a closed DM just logs and never fails the approval. Returns
// whether the DM landed, which the /council-welcome-preview command surfaces to the admin.
async function sendCouncilWelcome(discordId: string): Promise<boolean> {
	try {
		const user = await discord.users.fetch(discordId)
		await user.send(
			buildCouncilWelcomeCard({
				gettingStartedUrl: COUNCIL_GETTING_STARTED_URL,
				gifUrl: COUNCIL_WELCOME_GIF_URL,
			})
		)
		return true
	} catch (err) {
		console.error("council welcome dm failed", err)
		return false
	}
}

async function holdsRoleAtOrAbove(discordId: string, anchorId: string): Promise<boolean> {
	const guild = await discord.guilds.fetch(config.guildId)
	const anchor =
		guild.roles.cache.get(anchorId) ?? (await guild.roles.fetch(anchorId).catch(() => null))
	if (!anchor) return false
	const member = await guild.members.fetch(discordId).catch(() => null)
	if (!member) return false
	return meetsMinRole(
		member.roles.cache.map((role) => role.position),
		anchor.position
	)
}

// Position-based exam gate. The anchor is /config exam-min-role if set, else the Lyricist tier
// role, so "Lyricist and above" holds by default while an admin can point it anywhere.
async function isExamEligible(discordId: string): Promise<boolean> {
	const gc = await getGuildConfig(pool, config.guildId)
	const anchorId = (await getExamMinRoleId(pool, config.guildId)) ?? gc?.roleIds.lyricist ?? null
	return anchorId ? holdsRoleAtOrAbove(discordId, anchorId) : false
}

async function isCouncilMember(discordId: string): Promise<boolean> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.councilRoleId) return false
	const guild = await discord.guilds.fetch(config.guildId)
	const member = await guild.members.fetch(discordId).catch(() => null)
	if (!member) return false
	return member.roles.cache.has(gc.councilRoleId)
}

// Gate on the Lyricist role directly so tuning the Council exam threshold never moves it.
async function isLyricistOrAbove(discordId: string): Promise<boolean> {
	const gc = await getGuildConfig(pool, config.guildId)
	const anchorId = gc?.roleIds.lyricist ?? null
	return anchorId ? holdsRoleAtOrAbove(discordId, anchorId) : false
}

async function postConnectCard(channelId: string): Promise<boolean> {
	const channel = await discord.channels.fetch(channelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return false
	return channel
		.send(buildConnectCard({ linkPageUrl: config.linkPageUrl }))
		.then(() => true)
		.catch(() => false)
}

const ytmSource = createYoutubeiSource(config.ytmCookie)
const fetchMeta = (videoId: string) => fetchTrackMeta(ytmSource, videoId, ALBUM_ART_SIZE)

const discord = createDiscordClient()

async function sendModLog(modChannelId: string | null, event: ModLogEvent): Promise<void> {
	if (!modChannelId) return
	const channel = await discord.channels.fetch(modChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return
	await channel.send(formatModLogEvent(event))
}

function modLog(modChannelId: string | null, event: ModLogEvent): void {
	sendModLog(modChannelId, event).catch((err) => console.error("mod log failed", err))
}

function isGuildMod(interaction: {
	memberPermissions: ButtonInteraction["memberPermissions"]
}): boolean {
	return interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false
}

const scheduleAfter = (run: () => void, delayMs: number) => {
	setTimeout(run, delayMs)
}

const refreshModsBoard = createCoalescer(
	MODS_REFRESH_MS,
	(sessionId) => renderBoard(modsDeps, sessionId),
	scheduleAfter
)

const refreshModsCard = createCoalescer(
	MODS_REFRESH_MS,
	(key) => {
		const [sessionId = "", applicantId = ""] = key.split(":")
		return renderCard(modsDeps, sessionId, applicantId)
	},
	scheduleAfter
)

const modsDeps: ModsDeps = {
	pool,
	guildId: config.guildId,
	now: () => Date.now(),
	newId: () => randomUUID(),
	discord: {
		postCard: async (channelId, card) => {
			const channel = await discord.channels.fetch(channelId).catch(() => null)
			if (!channel?.isTextBased() || !channel.isSendable()) return null
			const message = await channel.send(card).catch((err) => {
				console.error("mods card post failed", err)
				return null
			})
			return message?.id ?? null
		},
		editCard: (channelId, messageId, card) => editBoardMessage(channelId, messageId, card),
		meetsMinRole: (discordId, minRoleId) => holdsRoleAtOrAbove(discordId, minRoleId),
		canAssignRole: async (roleId) => {
			try {
				const guild = await discord.guilds.fetch(config.guildId)
				if (!guild.members.me) await guild.members.fetchMe()
				const role = guild.roles.cache.get(roleId) ?? (await guild.roles.fetch(roleId))
				return role?.editable ?? false
			} catch (err) {
				console.error("mod role check failed", err)
				return false
			}
		},
		grantRole: async (discordId, roleId) => {
			const guild = await discord.guilds.fetch(config.guildId)
			const member = await unlessGoneFromGuild(guild.members.fetch(discordId))
			if (!member) return false
			return member.roles.add(roleId).then(
				() => true,
				(err) => {
					console.error("mod role grant failed", err)
					return false
				}
			)
		},
		sendDm: async (discordId, card) => {
			try {
				const user = await discord.users.fetch(discordId)
				await user.send(card)
				return true
			} catch (err) {
				console.error("mods result dm failed", err)
				return false
			}
		},
	},
	refresh: {
		board: (sessionId) => refreshModsBoard(sessionId),
		card: (sessionId, applicantId) => refreshModsCard(`${sessionId}:${applicantId}`),
	},
	modLog: (event) => {
		getGuildConfig(pool, config.guildId)
			.then((gc) => modLog(gc?.modChannelId ?? null, event))
			.catch((err) => console.error("mods mod log failed", err))
	},
}

async function handleReportButton(interaction: ButtonInteraction): Promise<void> {
	const gc = interaction.guildId ? await getGuildConfig(pool, interaction.guildId) : null

	const outcome = await handleAddToBoard(interaction, {
		isMod: () => isGuildMod(interaction),
		fetchMeta,
		submitRequest: async (body) => {
			const r = await unison.submitBotRequest(body)
			if (r.status === "error") console.error("request submit failed", r.code)
			return r
		},
	})

	if (outcome && gc?.modChannelId) {
		modLog(gc.modChannelId, {
			kind: "request_result",
			discordId: outcome.posterId,
			title: outcome.title,
			artist: outcome.artist,
			result: outcome.result,
		})
	}
}

async function handleButton(interaction: ButtonInteraction): Promise<void> {
	const route = routeInteraction(interaction.customId)
	if (!route) return
	switch (route.handler) {
		case "report.add":
			await handleReportButton(interaction)
			return
		case "migrate.continue":
		case "migrate.nick":
			await handleMigrateContinue(interaction, {
				getMigrationStatus: (sessionId) => unison.getMigrationStatus(sessionId),
			})
			return
		case "migrate.confirm":
			await handleMigrateConfirm(interaction)
			return
		case "seal.pick":
			await handleSealPick(interaction, route.args[0] ?? "", {
				resolveKeyId,
				boostLyrics: (lyricsId, keyId) => unison.boostLyrics(lyricsId, keyId),
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "seal.unpick":
			await handleSealUnpick(interaction, route.args[0] ?? "", {
				resolveKeyId,
				unboostLyrics: (lyricsId, keyId) => unison.unboostLyrics(lyricsId, keyId),
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "queue.seal":
			await handleQueueSeal(interaction, route.args[0] ?? "")
			return
		case "queue.seal.confirm":
			await handleQueueSealConfirm(interaction, route.args[0] ?? "", {
				resolveKeyId,
				boostLyrics: (lyricsId, keyId) => unison.boostLyrics(lyricsId, keyId),
				sealBoardCard,
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "queue.seal.cancel":
			await handleQueueSealCancel(interaction)
			return
		case "queue.seal.undo":
			await handleQueueSealUndo(interaction, route.args[0] ?? "", {
				resolveKeyId,
				unboostLyrics: (lyricsId, keyId) => unison.unboostLyrics(lyricsId, keyId),
				getEntry: boardEntry,
				markPending: markBoardPending,
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "queue.reject":
			await handleQueueReject(interaction, route.args[0] ?? "")
			return
		case "queue.reject.undo":
			await handleQueueRejectUndo(interaction, route.args[0] ?? "", route.args[1] ?? "", {
				resolveKeyId,
				unrejectLyric: (lyricsId, keyId, rejectionId) =>
					unison.unrejectLyric(lyricsId, keyId, rejectionId),
				getEntry: boardEntry,
				markPending: markBoardPending,
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "revision.approve":
			await handleRevisionApprove(interaction, route.args[0] ?? "", route.args[1] ?? "")
			return
		case "revision.approve.confirm":
			await handleRevisionApproveConfirm(interaction, route.args[0] ?? "", route.args[1] ?? "", {
				resolveKeyId,
				approveRevision: (lyricsId, revisionId, keyId) =>
					unison.approveRevision(lyricsId, revisionId, keyId),
				approveBoardCard: approveRevisionBoardCard,
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "revision.approve.cancel":
			await handleRevisionApproveCancel(interaction)
			return
		case "revision.reject":
			await handleRevisionReject(interaction, route.args[0] ?? "", route.args[1] ?? "")
			return
		case "flag.remove":
			await handleFlagVote(interaction, route.args[0] ?? "", true)
			return
		case "flag.keep":
			await handleFlagVote(interaction, route.args[0] ?? "", false)
			return
		case "flag.vote.confirm":
			await handleFlagVoteConfirm(interaction, route.args[0] ?? "", route.args[1] ?? "", {
				resolveKeyId,
				voteFlag: (caseId, keyId, remove) => unison.voteFlag(caseId, keyId, remove),
				refreshBoardCard: flagBoard.refresh,
				resolveBoardCard: flagBoard.resolve,
				linkPageUrl: config.linkPageUrl,
			})
			return
		case "flag.vote.cancel":
			await handleFlagVoteCancel(interaction)
			return
		case "exam.approve":
			await handleCouncilApplicantApprovePrompt(interaction, {
				applicantId: route.args[0] ?? "",
				discordId: route.args[1] ?? "",
			})
			return
		case "exam.reject":
			await handleCouncilApplicantRejectPrompt(interaction, {
				applicantId: route.args[0] ?? "",
				discordId: route.args[1] ?? "",
			})
			return
		case "exam.approve.go":
			await handleCouncilApplicantApprove(
				interaction,
				{ applicantId: route.args[0] ?? "", discordId: route.args[1] ?? "" },
				{
					resolveKeyId,
					addCouncilMember: (keyId) => unison.addCouncilMember(keyId),
					grantCouncilRole: (id) => setCouncilRole(id, true),
					decideExamApplicant: (applicantId, decision, decider) =>
						unison.decideExamApplicant(applicantId, decision, decider),
					welcomeMember: async (id) => {
						await welcomeOnce(id)
					},
					getExamReports: (id) => unison.getExamReports(id),
				}
			)
			return
		case "exam.reject.go":
			await handleCouncilApplicantReject(
				interaction,
				{ applicantId: route.args[0] ?? "", discordId: route.args[1] ?? "" },
				{
					decideExamApplicant: (applicantId, decision, decider) =>
						unison.decideExamApplicant(applicantId, decision, decider),
					getExamReports: (id) => unison.getExamReports(id),
				}
			)
			return
		case "exam.cancel":
			await handleCouncilApplicantCancel(
				interaction,
				{ applicantId: route.args[0] ?? "" },
				{ getExamApplicants: (include) => unison.getExamApplicants(include) }
			)
			return
		case "avatar.approve":
			if (!isGuildMod(interaction)) {
				await interaction.reply({ content: avatarNotAdmin, flags: MessageFlags.Ephemeral })
				return
			}
			await handleAvatarApprove(interaction, route.args[0] ?? "")
			return
		case "avatar.approve.confirm":
			if (!isGuildMod(interaction)) {
				await interaction.reply({ content: avatarNotAdmin, flags: MessageFlags.Ephemeral })
				return
			}
			await handleAvatarApproveConfirm(interaction, route.args[0] ?? "", {
				claim: (id, actorId) => claimSuggestion(pool, id, actorId),
				release: (id) => releaseSuggestion(pool, id),
				getSuggestion: (id) => getSuggestion(pool, id),
				createAvatarPreset: (input) => unison.createAvatarPreset(input),
				markDecided: (decision) => markSuggestionDecided(pool, decision),
				editCard: (row, outcome) => editAvatarCard(row, outcome),
				notifyProposer: (row) => notifyAvatarProposer(row),
			})
			return
		case "avatar.approve.cancel":
			await handleAvatarApproveCancel(interaction)
			return
		case "avatar.reject":
			if (!isGuildMod(interaction)) {
				await interaction.reply({ content: avatarNotAdmin, flags: MessageFlags.Ephemeral })
				return
			}
			await handleAvatarReject(interaction, route.args[0] ?? "")
			return
		case "mods.support":
			await handleModsSupport(interaction, route.args[0] ?? "", route.args[1] ?? "", modsDeps)
			return
		case "mods.pick.review":
			await handleModsPickReview(interaction, route.args[0] ?? "", modsDeps)
			return
		case "mods.pick.back":
			await handleModsPickBack(interaction, route.args[0] ?? "", modsDeps)
			return
		case "mods.pick.go":
			await handleModsPickGo(interaction, route.args[0] ?? "", modsDeps)
			return
	}
}

async function handleMessage(message: Message): Promise<void> {
	if (message.author.bot) return
	if (message.guildId !== config.guildId) return
	const gc = message.guildId ? await getGuildConfig(pool, message.guildId) : null
	if (!gc?.reportChannelId || gc.reportChannelId !== message.channelId) return
	if (!gc.enabled) return

	const outcome = await handleReportMessage(message, {
		reportChannelId: gc.reportChannelId,
		fetchMeta,
		composerBaseUrl: config.composerBaseUrl,
	})

	if (outcome && gc.modChannelId) {
		modLog(gc.modChannelId, {
			kind: "report_posted",
			discordId: outcome.posterId,
			title: outcome.meta?.title ?? outcome.videoId,
			artist: outcome.meta?.artist ?? "unknown artist",
		})
	}
}

async function runSyncForGuild(
	gc: GuildConfig,
	trigger: SyncTrigger = { kind: "scheduled" }
): Promise<SyncResult | null> {
	if (trigger.kind === "manual") {
		modLog(gc.modChannelId, { kind: "sync_triggered", discordId: trigger.byDiscordId })
	}
	try {
		const guild = await discord.guilds.fetch(gc.guildId)
		const botHighest = guild.members.me?.roles.highest.position ?? 0
		const managedPositions: number[] = []
		for (const roleId of Object.values(gc.roleIds)) {
			const role = guild.roles.cache.get(roleId)
			if (role) managedPositions.push(role.position)
		}

		try {
			assertRoleHierarchy(botHighest, managedPositions)
		} catch (err) {
			console.error(`sync skipped for guild ${gc.guildId}: hierarchy guard failed`, err)
			modLog(gc.modChannelId, {
				kind: "sync_failed",
				reason: "my role must sit above the tier roles",
			})
			return null
		}

		const applier = createRoleApplier(guild, gc.roleIds)

		const links = await unison.getBotLinks()
		const keyToDiscord = new Map(links.map((l) => [l.keyId, l.discordId]))
		const profiles: DiscordProfile[] = []

		const result = await runSync({
			getLeaderboard: () => unison.getLeaderboard(),
			resolveMember: async (keyId) => {
				const discordId = keyToDiscord.get(keyId)
				if (!discordId) return null
				const member = await unlessGoneFromGuild(
					guild.members.fetch({ user: discordId, force: true })
				)
				if (!member) return null
				profiles.push(toDiscordProfile(member.user))
				return { discordId }
			},
			getHoldings: () => getAllHoldings(pool, gc.guildId),
			applyMemberRoles: (id, tier) => applier.applyMemberRoles(id, tier),
			persistHolding: (id, tier) =>
				tier
					? setHolding(pool, id, gc.guildId, tier, Date.now())
					: deleteHolding(pool, id, gc.guildId),
			announcePromotion: async (promo) => {
				if (!gc.announceChannelId) return
				const channel = await discord.channels.fetch(gc.announceChannelId).catch(() => null)
				if (!channel?.isTextBased() || !channel.isSendable()) return
				const member = await guild.members.fetch(promo.discordId).catch(() => null)
				const card = buildPromotionCard({
					discordId: promo.discordId,
					avatarUrl: member?.displayAvatarURL() ?? "",
					tier: promo.tier,
					rank: promo.entry.rank,
					submissionCount: promo.entry.submissionCount,
					totalUpvotes: promo.entry.totalUpvotes,
				})
				await channel.send(card)
			},
			getUserBadges: (keyId) => unison.getUserBadges(keyId).catch(() => null),
			getBadgeCatalogue: () => unison.getBadgeCatalogue().catch(() => null),
			getBadgeHoldings: (discordId) => getBadgeHoldings(pool, discordId, gc.guildId),
			recordBadge: (discordId, badge) =>
				setBadgeHolding(pool, {
					discordId,
					guildId: gc.guildId,
					badgeKey: badge.badgeKey,
					tier: badge.tier,
					awardedAt: badge.awardedAt,
				}),
			isSeeded: (discordId) => isSeeded(pool, discordId, gc.guildId),
			markSeeded: (discordId, seededAt) => markSeeded(pool, discordId, gc.guildId, seededAt),
			announceBadge: async (input) => {
				if (!gc.announceChannelId) return true
				const channel = await discord.channels.fetch(gc.announceChannelId).catch(() => null)
				if (!channel?.isTextBased() || !channel.isSendable()) return true
				const member = await guild.members.fetch(input.discordId).catch(() => null)
				const card = buildBadgeAwardCard({
					discordId: input.discordId,
					avatarUrl: member?.displayAvatarURL() ?? null,
					badgeName: input.badgeName,
					badgeDescription: input.badgeDescription,
				})
				return channel
					.send(card)
					.then(() => true)
					.catch(() => false)
			},
			announceSummary: async (input) => {
				const total = input.promotions.length + input.badges.length
				if (!gc.announceChannelId) return total
				const channel = await discord.channels.fetch(gc.announceChannelId).catch(() => null)
				if (!channel?.isTextBased() || !channel.isSendable()) return total
				let delivered = 0
				for (const message of buildAnnounceSummaryCards(input)) {
					const sent = await channel
						.send(message.card)
						.then(() => true)
						.catch(() => false)
					if (!sent) break
					delivered += message.entries
				}
				return delivered
			},
			now: () => Date.now(),
			tierOrder: TIER_ORDER,
			batchThreshold: config.announce.batchThreshold,
		})
		void syncDiscordProfiles(gc.guildId, profiles)

		if (result.skipped) {
			console.warn(`sync skipped for guild ${gc.guildId}: empty desired set`)
			modLog(gc.modChannelId, { kind: "sync_skipped" })
		} else {
			console.log(
				`sync done for guild ${gc.guildId}: granted=${result.granted} removed=${result.removed} announced=${result.announced}`
			)
			for (const t of result.transitions) {
				if (t.from === null && t.to !== null) {
					modLog(gc.modChannelId, { kind: "role_granted", discordId: t.discordId, tier: t.to })
				} else if (t.to === null && t.from !== null) {
					modLog(gc.modChannelId, { kind: "role_removed", discordId: t.discordId, tier: t.from })
				} else if (t.from !== null && t.to !== null) {
					modLog(gc.modChannelId, {
						kind: "role_moved",
						discordId: t.discordId,
						from: t.from,
						to: t.to,
					})
				}
			}
			// Skip the heartbeat line for a scheduled run that changed nothing; manual runs and
			// any run with changes still report a summary so the channel reflects real activity.
			const noop = result.granted === 0 && result.removed === 0 && result.announced === 0
			if (!(trigger.kind === "scheduled" && noop)) {
				modLog(gc.modChannelId, {
					kind: "sync_summary",
					trigger: trigger.kind,
					granted: result.granted,
					removed: result.removed,
					announced: result.announced,
				})
			}
		}
		return result
	} catch (err) {
		console.error(`sync failed for guild ${gc.guildId}`, err)
		modLog(gc.modChannelId, { kind: "sync_failed", reason: String(err) })
		return null
	}
}

async function syncDiscordProfiles(guildId: string, profiles: DiscordProfile[]): Promise<void> {
	const outcome = await pushDiscordProfiles(unison, profiles)
	if (outcome.notDeployed) {
		console.warn(`discord profile sync skipped for guild ${guildId}: Unison route not deployed`)
	}
	if (outcome.failures.length > 0) {
		console.error(
			`discord profile sync failed for guild ${guildId}: ${outcome.failures.join("; ")}`
		)
	}
}

let syncHandle: ReturnType<typeof setInterval> | null = null
let reviewHandle: ReturnType<typeof setInterval> | null = null
let avatarPruneHandle: ReturnType<typeof setInterval> | null = null
let notifyHandle: ReturnType<typeof setInterval> | null = null
let cohortAlertHandle: ReturnType<typeof setInterval> | null = null
let notifying = false
let postingCohortAlerts = false

async function postCohortAlertsOnce(): Promise<void> {
	if (postingCohortAlerts) return
	postingCohortAlerts = true
	try {
		await postCohortAlerts({
			pool,
			guildId: config.guildId,
			unison,
			councilChannelId,
			postToChannel: (channelId, payload) => postToChannel(channelId, payload, "cohort alert"),
		})
	} finally {
		postingCohortAlerts = false
	}
}

async function deliverNotificationsOnce(): Promise<void> {
	if (notifying) return
	notifying = true
	try {
		await deliverNotifications({
			unison,
			send: async (discordId, message) => {
				const user = await discord.users.fetch(discordId)
				await user.send(message)
			},
		})
	} finally {
		notifying = false
	}
}

async function runAll(): Promise<void> {
	for (const gc of await listGuildConfigs(pool)) {
		if (gc.guildId !== config.guildId) continue
		if (!gc.enabled) continue
		await runSyncForGuild(gc)
	}
	await syncApplicantBoard().catch((err) => console.error("applicant board sync failed", err))
	await syncRevisionBoard().catch((err) => console.error("revision board sync failed", err))
	await flagBoard.sync().catch((err) => console.error("flag board sync failed", err))
	await syncCouncilBookmarks().catch((err) => console.error("council bookmark sync failed", err))
	await reconcileCouncilRoles().catch((err) => console.error("council role sync failed", err))
	await closeExpiredRounds(modsDeps).catch((err) => console.error("mods round close failed", err))
}

async function welcomeOnce(discordId: string): Promise<void> {
	if (await hasCouncilWelcome(pool, config.guildId, discordId)) return
	if (await sendCouncilWelcome(discordId)) {
		await recordCouncilWelcome(pool, config.guildId, discordId, Date.now())
	}
}

// Only accounts butler recorded as members are ever revoked; failed revokes stay recorded to retry.
async function reconcileCouncilRoles(): Promise<void> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.councilRoleId || !gc.enabled) return
	const roleId = gc.councilRoleId
	const council = await unison.getCouncil()
	if (council.status !== "ok") return
	const links = await unison.getBotLinks()
	const plan = planCouncilRoles({
		previous: await listCouncilRoleMembers(pool, config.guildId),
		councilKeyIds: council.keyIds,
		links: new Map(links.map((l) => [l.keyId, l.discordId])),
	})
	if (!plan) return
	const guild = await discord.guilds.fetch(config.guildId)
	for (const discordId of plan.grant) {
		const member = await unlessGoneFromGuild(guild.members.fetch(discordId))
		if (!member || member.roles.cache.has(roleId)) continue
		const added = await member.roles.add(roleId).then(
			() => true,
			(err) => {
				console.error("council role grant failed", err)
				return false
			}
		)
		if (added) await welcomeOnce(discordId)
	}
	const pendingRevokes: CouncilRoleMember[] = []
	for (const target of plan.revoke) {
		const member = await unlessGoneFromGuild(guild.members.fetch(target.discordId))
		if (!member?.roles.cache.has(roleId)) continue
		const removed = await member.roles.remove(roleId).then(
			() => true,
			(err) => {
				console.error("council role revoke failed", err)
				return false
			}
		)
		if (!removed) pendingRevokes.push(target)
	}
	await replaceCouncilRoleMembers(pool, config.guildId, [...plan.members, ...pendingRevokes])
	await syncCouncilAdminFlags(guild, council.keyIds, plan.members)
}

// Discord's Manage Server permission is the one source of council admin; Unison mirrors it.
async function syncCouncilAdminFlags(
	guild: Guild,
	councilKeyIds: string[],
	members: CouncilRoleMember[]
): Promise<void> {
	const access = await readManageAccess(
		guild,
		members.map((m) => m.discordId),
		isGoneFromGuild
	)
	const admins = planCouncilAdmins(councilKeyIds, members, access)
	if (admins.length === 0) return
	const result = await unison.syncCouncilAdmins(admins)
	if (result.status === "error") console.error(`council admin sync failed: HTTP ${result.code}`)
	else if (result.status === "not_deployed")
		console.warn("council admin sync skipped: Unison route not deployed")
	else if (result.changed > 0) console.log(`council admin sync changed ${result.changed}`)
}

// Cards show time left as a Discord relative timestamp, so only a changed bookmark needs an edit.
async function syncCouncilBookmarks(): Promise<void> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId || !gc.enabled) return
	const result = await unison.getCouncilBookmarks()
	if (result.status !== "ok") return
	const find = bookmarkLookup(result.bookmarks)
	const guildId = config.guildId
	await applyBookmarkEdits(
		planBookmarkEdits(await getBoard(pool, guildId), (card) => find("seal", Number(card.lyricId))),
		{
			current: (card) => getBoardCard(pool, guildId, card.lyricId),
			edit: (card, bookmark) =>
				editBoardMessage(card.channelId, card.messageId, buildQueueCard(card.entry, bookmark)),
			redraw: async (card) => {
				await editBoardMessage(card.channelId, card.messageId, buildBoardCard(card))
			},
			store: (card, bookmark) =>
				setBoardBookmark(pool, guildId, card.lyricId, card.messageId, bookmark),
		}
	)
	await applyBookmarkEdits(
		planBookmarkEdits(await listRevisionBoard(pool, guildId), (row) =>
			find("edit", Number(row.revisionId))
		),
		{
			current: (row) => getRevisionBoardRow(pool, guildId, row.revisionId),
			edit: (row, bookmark) =>
				editBoardMessage(
					row.channelId,
					row.messageId,
					revisionCardEdit(buildRevisionCard(row.card, null, bookmark))
				),
			redraw: async (row) => {
				const outcome = revisionOutcomeOf(row)
				if (!outcome) return
				await editBoardMessage(
					row.channelId,
					row.messageId,
					revisionCardEdit(buildRevisionCard(row.card, outcome))
				)
			},
			store: (row, bookmark) =>
				setRevisionBookmark(pool, guildId, row.revisionId, row.messageId, bookmark),
		}
	)
}

// Post newly-passed exam applicants to the council channel for admins to decide. Butler has no
// inbound HTTP, so this pulls from Unison on the same cadence as the role sync; already-posted
// applicants are skipped so a re-run never duplicates a card.
async function syncApplicantBoard(): Promise<void> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId || !gc.enabled) return
	const result = await unison.getExamApplicants(false)
	if (result.status !== "ok") return
	const posted = await getPostedApplicantIds(pool, config.guildId)
	const toPost = planApplicantPosts(result.applicants, posted)
	if (toPost.length === 0) return
	const channel = await discord.channels.fetch(gc.reviewChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return
	for (const applicant of toPost) {
		const message = await channel.send(buildApplicantCard(applicant)).catch((err) => {
			console.error("applicant board post failed", err)
			return null
		})
		if (!message) continue
		await recordApplicantPost(pool, config.guildId, {
			applicantId: applicant.applicantId,
			messageId: message.id,
			channelId: channel.id,
			postedAt: Date.now(),
		})
	}
}

async function syncRevisionBoard(): Promise<void> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId || !gc.enabled) return
	const result = await unison.getPendingRevisions()
	if (result.status !== "ok") return
	const plan = planRevisionBoard(await listRevisionBoard(pool, config.guildId), result.cards)
	for (const row of plan.toResolve) {
		await editBoardMessage(
			row.channelId,
			row.messageId,
			revisionCardEdit(buildRevisionCard(row.card, { kind: "resolved" }))
		)
	}
	for (const row of plan.toForget) {
		await forgetRevisionRow(pool, config.guildId, row.revisionId)
	}
	if (plan.toPost.length === 0) return
	const channel = await discord.channels.fetch(gc.reviewChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return
	for (const card of plan.toPost) {
		const message = await channel.send(buildRevisionCard(card)).catch((err) => {
			console.error("revision board post failed", err)
			return null
		})
		if (!message) continue
		await recordRevisionPost(pool, config.guildId, {
			revisionId: String(card.revisionId),
			messageId: message.id,
			channelId: channel.id,
			card,
		})
	}
}

async function deleteBoardMessages(
	refs: { channelId: string; messageId: string }[]
): Promise<void> {
	const byChannel = new Map<string, string[]>()
	for (const ref of refs) {
		byChannel.set(ref.channelId, [...(byChannel.get(ref.channelId) ?? []), ref.messageId])
	}
	for (const [channelId, ids] of byChannel) {
		const channel = await discord.channels.fetch(channelId).catch(() => null)
		if (!channel?.isTextBased()) continue
		for (const id of ids) {
			await channel.messages
				.delete(id)
				.catch((err) => console.error("board message delete failed", err))
		}
	}
}

// True once the message shows the payload, or is gone for good so a retry is pointless.
async function editBoardMessage(
	channelId: string,
	messageId: string,
	payload: ReturnType<typeof buildQueueCard>
): Promise<boolean> {
	const channel = await discord.channels.fetch(channelId).catch(() => null)
	if (!channel?.isTextBased()) return false
	return channel.messages.edit(messageId, payload).then(
		() => true,
		(err) => {
			if (err instanceof DiscordAPIError && err.code === RESTJSONErrorCodes.UnknownMessage)
				return true
			console.error("board card edit failed", err)
			return false
		}
	)
}

async function sealBoardCard(lyricsId: string, actorId: string): Promise<void> {
	const card = await getBoardCard(pool, config.guildId, lyricsId)
	if (!card) return
	await updateBoardCard(pool, config.guildId, lyricsId, { state: "sealed", actorId })
	await editBoardMessage(card.channelId, card.messageId, buildQueueSealedCard(card.entry, actorId))
}

async function boardEntry(lyricsId: string): Promise<QueueEntry | null> {
	return (await getBoardCard(pool, config.guildId, lyricsId))?.entry ?? null
}

async function markBoardPending(lyricsId: string): Promise<void> {
	await updateBoardCard(pool, config.guildId, lyricsId, {
		state: "pending",
		actorId: null,
		note: null,
	})
}

async function markBoardRejected(
	lyricsId: string,
	actorId: string,
	note: string | null,
	rejectionId: number | null
): Promise<void> {
	await updateBoardCard(pool, config.guildId, lyricsId, {
		state: "rejected",
		actorId,
		note,
		rejectionId,
	})
}

async function approveRevisionBoardCard(revisionId: string, actorId: string): Promise<void> {
	const row = await getRevisionBoardRow(pool, config.guildId, revisionId)
	if (!row) return
	await markRevisionDecided(pool, config.guildId, revisionId, {
		state: "approved",
		actorId,
		note: null,
	})
	await editBoardMessage(
		row.channelId,
		row.messageId,
		revisionCardEdit(buildRevisionCard(row.card, { kind: "approved", actorId }))
	)
}

function avatarCardInput(row: AvatarSuggestion) {
	return {
		suggestionId: row.id,
		proposedId: row.proposedId,
		label: row.label,
		proposerId: row.proposerDiscordId,
		imageName: imageFileName(row.proposedId, row.mime),
	}
}

async function postAvatarCard(
	card: ReturnType<typeof buildAvatarCard>
): Promise<{ channelId: string; messageId: string } | null> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId) return null
	const channel = await discord.channels.fetch(gc.reviewChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return null
	const message = await channel.send(card).catch((err) => {
		console.error("avatar card post failed", err)
		return null
	})
	return message ? { channelId: channel.id, messageId: message.id } : null
}

async function editAvatarCard(row: AvatarSuggestion, outcome: AvatarOutcome): Promise<void> {
	if (!row.cardChannelId || !row.cardMessageId) return
	const channel = await discord.channels.fetch(row.cardChannelId).catch(() => null)
	if (!channel?.isTextBased()) return
	await channel.messages
		.edit(row.cardMessageId, avatarCardEdit(buildAvatarCard(avatarCardInput(row), null, outcome)))
		.catch((err) => console.error("avatar card edit failed", err))
}

async function notifyAvatarProposer(row: AvatarSuggestion): Promise<void> {
	const channel = await discord.channels.fetch(config.pfpSuggestChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return
	await channel
		.send({
			content: `<@${row.proposerDiscordId}> ${avatarPublished(row.label)}`,
			allowedMentions: { users: [row.proposerDiscordId] },
		})
		.catch((err) => console.error("avatar proposer notify failed", err))
}

async function revisionBoardCard(revisionId: string): Promise<PendingRevisionCard | null> {
	return (await getRevisionBoardRow(pool, config.guildId, revisionId))?.card ?? null
}

async function markRevisionBoardDecided(
	revisionId: string,
	decision: RevisionDecisionRecord
): Promise<void> {
	await markRevisionDecided(pool, config.guildId, revisionId, decision)
}

async function advanceBoard(opts: { force: boolean; now?: number }): Promise<DigestResult> {
	const now = opts.now ?? Date.now()
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId) return "no_channel"
	if (!gc.enabled) return "disabled"
	if (!opts.force && !isReviewDue(await getReviewLastPostedAt(pool, config.guildId), now)) {
		return "skipped"
	}
	const channel = await discord.channels.fetch(gc.reviewChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return "no_channel"
	const result = await unison.getLyricsQueue("top-rated", QUEUE_LIMIT)
	if (result.status !== "ok") return "skipped"

	const previous = await getBoard(pool, config.guildId)

	if (result.entries.length === 0) {
		await deleteBoardMessages(previous)
		await replaceBoard(pool, config.guildId, [])
		if (previous.length > 0) {
			await channel.send(queueEmpty).catch((err) => console.error("review board post failed", err))
		}
		await markReviewPosted(pool, config.guildId, now)
		return "empty"
	}

	const planned: PlannedCard[] = carryForwardStates(previous, result.entries).map((card) => ({
		send: async () => {
			const message = await channel.send(buildBoardCard(card)).catch((err) => {
				console.error("review board post failed", err)
				return null
			})
			return message?.id ?? null
		},
		build: (messageId) => ({
			lyricId: String(card.entry.id),
			messageId,
			channelId: channel.id,
			state: card.state,
			actorId: card.actorId,
			note: card.note,
			rejectionId: card.rejectionId,
			entry: card.entry,
			bookmark: null,
		}),
	}))
	const synced = await syncBoard(previous, planned, {
		deleteMessages: deleteBoardMessages,
		persist: (cards) => replaceBoard(pool, config.guildId, cards),
	})
	if (synced === "failed") return "skipped"
	await markReviewPosted(pool, config.guildId, now)
	return "posted"
}

async function resendBoard(): Promise<"posted" | "empty" | "failed"> {
	const gc = await getGuildConfig(pool, config.guildId)
	if (!gc?.reviewChannelId) return "empty"
	const rows = await getBoard(pool, config.guildId)
	if (rows.length === 0) return "empty"
	const channel = await discord.channels.fetch(gc.reviewChannelId).catch(() => null)
	if (!channel?.isTextBased() || !channel.isSendable()) return "empty"

	const planned: PlannedCard[] = rows.map((row) => ({
		send: async () => {
			const message = await channel.send(buildBoardCard(row)).catch((err) => {
				console.error("review board resend failed", err)
				return null
			})
			return message?.id ?? null
		},
		build: (messageId) => ({ ...row, messageId, channelId: channel.id }),
	}))
	return syncBoard(rows, planned, {
		deleteMessages: deleteBoardMessages,
		persist: (cards) => replaceBoard(pool, config.guildId, cards),
	})
}

discord.once(Events.ClientReady, async (client) => {
	console.log(`logged in as ${client.user.tag}`)
	try {
		// butler serves exactly one guild. Register guild-scoped (instant, never shows elsewhere)
		// and wipe any global commands left over from earlier deploys.
		const commands = [
			setupCommand.toJSON(),
			syncCommand.toJSON(),
			previewCommand.toJSON(),
			activateCommand.toJSON(),
			deactivateCommand.toJSON(),
			migrateCommand.toJSON(),
			sealCommand.toJSON(),
			councilCommand.toJSON(),
			councilApplyCommand.toJSON(),
			councilApplicantsCommand.toJSON(),
			councilReportCommand.toJSON(),
			councilWelcomePreviewCommand.toJSON(),
			configCommand.toJSON(),
			queueCommand.toJSON(),
			digestCommand.toJSON(),
			helpCommand.toJSON(),
			avatarCommand.toJSON(),
			modsCommand.toJSON(),
			modsApplyCommand.toJSON(),
		]
		await client.application.commands.set(commands, config.guildId)
		await client.application.commands.set([notificationsCommand.toJSON()])
	} catch (err) {
		console.error("failed to register slash commands", err)
	}
	await runAll()
	await advanceBoard({ force: false }).catch((err) =>
		console.error("startup review board failed", err)
	)
	syncHandle = setInterval(() => {
		runAll().catch((err) => console.error("scheduled sync failed", err))
	}, SYNC_INTERVAL_MS)
	reviewHandle = setInterval(() => {
		advanceBoard({ force: false }).catch((err) =>
			console.error("scheduled review board failed", err)
		)
	}, SYNC_INTERVAL_MS)
	avatarPruneHandle = setInterval(() => {
		pruneDecidedSuggestions(pool, AVATAR_SUGGESTION_RETENTION_MS).catch((err) =>
			console.error("avatar suggestion prune failed", err)
		)
	}, SYNC_INTERVAL_MS)
	notifyHandle = setInterval(() => {
		deliverNotificationsOnce().catch((err) => console.error("notification delivery failed", err))
	}, NOTIFY_INTERVAL_MS)
	await postCohortAlertsOnce().catch((err) => console.error("cohort alert post failed", err))
	cohortAlertHandle = setInterval(() => {
		postCohortAlertsOnce().catch((err) => console.error("cohort alert post failed", err))
	}, COHORT_ALERT_INTERVAL_MS)
})

discord.on(Events.MessageCreate, (message) => {
	handleMessage(message).catch((err) => console.error("message handler failed", err))
})

discord.on(Events.InteractionCreate, (interaction: Interaction) => {
	if (interaction.isChatInputCommand() && interaction.commandName === "notifications") {
		handleNotifications(interaction, {
			setNotificationDms: (discordId, on) => unison.setNotificationDms(discordId, on),
		}).catch((err) => console.error("notifications handler failed", err))
		return
	}
	// butler only acts in its one guild; ignore anything from anywhere else.
	if (interaction.guildId !== config.guildId) return
	if (interaction.isChatInputCommand() && interaction.commandName === "setup") {
		handleSetup(interaction, { pool, linkPageUrl: config.linkPageUrl })
			.then((saved) => {
				if (saved?.modChannelId) {
					modLog(saved.modChannelId, { kind: "setup_updated", discordId: interaction.user.id })
				}
			})
			.catch((err) => console.error("setup handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "sync") {
		handleSync(interaction, { pool, runSyncForGuild }).catch((err) =>
			console.error("sync handler failed", err)
		)
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "activate") {
		handleActivate(interaction, { pool, runSyncForGuild })
			.then((out) => {
				if (out.changed) {
					modLog(out.modChannelId, {
						kind: "power_toggled",
						discordId: interaction.user.id,
						on: true,
					})
				}
			})
			.catch((err) => console.error("activate handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "deactivate") {
		handleDeactivate(interaction, { pool, runSyncForGuild })
			.then((out) => {
				if (out.changed) {
					modLog(out.modChannelId, {
						kind: "power_toggled",
						discordId: interaction.user.id,
						on: false,
					})
				}
			})
			.catch((err) => console.error("deactivate handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "preview") {
		handlePreview(interaction, {
			linkPageUrl: config.linkPageUrl,
			composerBaseUrl: config.composerBaseUrl,
			fetchMeta,
		}).catch((err) => console.error("preview handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "migrate") {
		handleMigrate(interaction, {
			startMigration: (discordId) => unison.startMigration(discordId),
			getMigrationStatus: (sessionId) => unison.getMigrationStatus(sessionId),
			cooldown: migrateCooldown,
			linkPageUrl: config.linkPageUrl,
			now: () => Date.now(),
			schedule: (callback, delayMs) => {
				setTimeout(callback, delayMs)
			},
		}).catch((err) => console.error("migrate handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "seal") {
		handleSeal(interaction, {
			resolveKeyId,
			getBoostQuota: (keyId) => unison.getBoostQuota(keyId),
			getVariants: (videoId) => unison.getLyricsVariants(videoId),
			linkPageUrl: config.linkPageUrl,
		}).catch((err) => console.error("seal handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "help") {
		handleHelp(interaction).catch((err) => console.error("help handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "council") {
		handleCouncil(interaction, {
			resolveKeyId,
			listLinks: () => unison.getBotLinks(),
			addCouncilMember: (keyId) => unison.addCouncilMember(keyId),
			removeCouncilMember: (keyId) => unison.removeCouncilMember(keyId),
			getCouncil: () => unison.getCouncil(),
			grantCouncilRole: (id) => setCouncilRole(id, true),
			revokeCouncilRole: (id) => setCouncilRole(id, false),
		}).catch((err) => console.error("council handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "council-apply") {
		handleCouncilApply(interaction, {
			isEligible: (id) => isExamEligible(id),
			isCouncilMember: (id) => isCouncilMember(id),
			resolveKeyId,
			startExam: (keyId, discordId) => unison.startExam(keyId, discordId),
			linkPageUrl: config.linkPageUrl,
			guideUrl: `${config.composerBaseUrl}/guides/lyric-best-practices`,
		}).catch((err) => console.error("council-apply handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "council-applicants") {
		handleCouncilApplicants(interaction, {
			getExamApplicants: (include) => unison.getExamApplicants(include),
		}).catch((err) => console.error("council-applicants handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "council-report") {
		handleCouncilReport(interaction, {
			getExamReports: (id) => unison.getExamReports(id),
		}).catch((err) => console.error("council-report handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "council-welcome-preview") {
		handleCouncilWelcomePreview(interaction, {
			welcomeMember: (id) => sendCouncilWelcome(id),
		}).catch((err) => console.error("council welcome preview handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "queue") {
		handleQueue(interaction, {
			resolveKeyId,
			getBoostQuota: (keyId) => unison.getBoostQuota(keyId),
			resendBoard,
			linkPageUrl: config.linkPageUrl,
		}).catch((err) => console.error("queue handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "digest") {
		handleDigest(interaction, {
			runDigest: async () => {
				const result = await advanceBoard({ force: true })
				if (result === "posted" || result === "empty") {
					const gc = await getGuildConfig(pool, config.guildId)
					modLog(gc?.modChannelId ?? null, {
						kind: "digest_triggered",
						discordId: interaction.user.id,
					})
				}
				return result
			},
		}).catch((err) => console.error("digest handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "config") {
		handleConfig(interaction, {
			setField: (field, value) => setGuildField(pool, config.guildId, field, value),
			setTierRole: (tier, roleId) => setTierRole(pool, config.guildId, tier, roleId),
			getConfig: () => getGuildConfig(pool, config.guildId),
			getModsConfig: () => getModsConfig(pool, config.guildId),
			postConnectCard,
		}).catch((err) => console.error("config handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "avatar") {
		handleAvatarPropose(interaction, {
			guildId: config.guildId,
			suggestChannelId: config.pfpSuggestChannelId,
			cooldown: avatarSuggestCooldown,
			isEligible: (id) => isLyricistOrAbove(id),
			resolveKeyId,
			fetchBytes: (url) => fetchImageBytes(url),
			newId: () => randomUUID(),
			createSuggestion: (input) => createSuggestion(pool, input),
			deleteSuggestion: (id) => deleteSuggestion(pool, id),
			postCard: (card) => postAvatarCard(card),
			setCard: (id, channelId, messageId) => setSuggestionCard(pool, id, channelId, messageId),
		}).catch((err) => console.error("avatar propose handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "mods") {
		handleMods(interaction, modsDeps).catch((err) => console.error("mods handler failed", err))
		return
	}
	if (interaction.isChatInputCommand() && interaction.commandName === "mods-apply") {
		handleModsApply(interaction, modsDeps).catch((err) =>
			console.error("mods-apply handler failed", err)
		)
		return
	}
	if (interaction.isButton()) {
		handleButton(interaction).catch((err) => console.error("button handler failed", err))
		return
	}
	if (interaction.isStringSelectMenu()) {
		const route = routeInteraction(interaction.customId)
		const lyricsId = interaction.values[0] ?? ""
		if (route?.handler === "seal.pick") {
			handleSealPick(interaction, lyricsId, {
				resolveKeyId,
				boostLyrics: (id, keyId) => unison.boostLyrics(id, keyId),
				linkPageUrl: config.linkPageUrl,
			}).catch((err) => console.error("seal pick handler failed", err))
		} else if (route?.handler === "mods.pick.select") {
			handleModsPickSelect(
				interaction,
				route.args[0] ?? "",
				Number(route.args[1] ?? 0),
				modsDeps
			).catch((err) => console.error("mods pick select handler failed", err))
		} else if (route?.handler === "seal.unpick") {
			handleSealUnpick(interaction, lyricsId, {
				resolveKeyId,
				unboostLyrics: (id, keyId) => unison.unboostLyrics(id, keyId),
				linkPageUrl: config.linkPageUrl,
			}).catch((err) => console.error("seal unpick handler failed", err))
		}
		return
	}
	if (interaction.isModalSubmit()) {
		const modalRoute = routeInteraction(interaction.customId)
		if (modalRoute?.handler === "migrate.commit") {
			handleMigrateCommit(interaction, {
				getMigrationStatus: (sessionId) => unison.getMigrationStatus(sessionId),
				commitMigration: (sessionId, discordId, keepNickname) =>
					unison.commitMigration(sessionId, discordId, keepNickname),
			}).catch((err) => console.error("migrate commit handler failed", err))
		} else if (modalRoute?.handler === "mods.apply.submit") {
			handleModsApplySubmit(interaction, modalRoute.args[0] ?? "", modsDeps).catch((err) =>
				console.error("mods apply submit handler failed", err)
			)
		} else if (modalRoute?.handler === "queue.reject.submit" && interaction.isFromMessage()) {
			handleQueueRejectSubmit(interaction, modalRoute.args[0] ?? "", {
				resolveKeyId,
				rejectLyric: (id, keyId, note) => unison.rejectLyric(id, keyId, note),
				getEntry: boardEntry,
				markRejected: markBoardRejected,
				linkPageUrl: config.linkPageUrl,
			}).catch((err) => console.error("queue reject submit handler failed", err))
		} else if (modalRoute?.handler === "revision.reject.submit" && interaction.isFromMessage()) {
			handleRevisionRejectSubmit(interaction, modalRoute.args[0] ?? "", modalRoute.args[1] ?? "", {
				resolveKeyId,
				rejectRevision: (lyricsId, revisionId, keyId, note) =>
					unison.rejectRevision(lyricsId, revisionId, keyId, note),
				getCard: revisionBoardCard,
				markDecided: markRevisionBoardDecided,
				linkPageUrl: config.linkPageUrl,
			}).catch((err) => console.error("revision reject submit handler failed", err))
		} else if (modalRoute?.handler === "avatar.reject.submit" && interaction.isFromMessage()) {
			if (!isGuildMod(interaction)) {
				interaction
					.reply({ content: avatarNotAdmin, flags: MessageFlags.Ephemeral })
					.catch((err) => console.error("avatar reject submit reply failed", err))
				return
			}
			handleAvatarRejectSubmit(interaction, modalRoute.args[0] ?? "", {
				getSuggestion: (id) => getSuggestion(pool, id),
				markDecided: (decision) => markSuggestionDecided(pool, decision),
			}).catch((err) => console.error("avatar reject submit handler failed", err))
		}
	}
})

for (const sig of ["SIGINT", "SIGTERM"] as const) {
	process.on(sig, async () => {
		if (syncHandle) clearInterval(syncHandle)
		if (reviewHandle) clearInterval(reviewHandle)
		if (avatarPruneHandle) clearInterval(avatarPruneHandle)
		if (notifyHandle) clearInterval(notifyHandle)
		if (cohortAlertHandle) clearInterval(cohortAlertHandle)
		await discord.destroy()
		await pool.end()
		process.exit(0)
	})
}

if (shouldConnectToDiscord(process.env)) {
	await discord.login(config.discordBotToken)
} else {
	console.log(
		`Butler stays offline in ${process.env.RAILWAY_ENVIRONMENT_NAME}; only production connects to Discord.`
	)
	// Keep alive without a gateway; a never-resolving top-level await exits with code 13 here.
	setInterval(() => {}, 1 << 30)
}
