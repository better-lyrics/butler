import { COHORT_ALERT_RETENTION_MS } from "@/config"
import {
	listPostedCohortAlerts,
	pruneCohortAlertPosts,
	recordCohortAlertPost,
} from "@/db/cohort-alerts"
import type { UnisonClient } from "@/unison/client"
import type { Pool } from "pg"
import { type CohortAlertItem, buildCohortAlertCard } from "./components/cohort-alert-card"
import type { CardPayload } from "./components/connect-card"

export interface CohortAlertDeps {
	pool: Pool
	guildId: string
	unison: Pick<UnisonClient, "getCohortAlerts">
	councilChannelId(): Promise<string | null>
	postToChannel(
		channelId: string,
		payload: CardPayload
	): Promise<{ channelId: string; messageId: string } | null>
}

function alertKey(item: CohortAlertItem): string {
	return item.kind === "volume" ? `volume:${item.alert.at}` : `cohort:${item.alert.id}`
}

export async function postCohortAlerts(deps: CohortAlertDeps): Promise<void> {
	const { pool, guildId } = deps
	const channelId = await deps.councilChannelId()
	if (!channelId) return
	const result = await deps.unison.getCohortAlerts()
	if (result.status === "error") console.error("cohort alert fetch failed", result.code)
	if (result.status !== "ok") return

	await pruneCohortAlertPosts(pool, COHORT_ALERT_RETENTION_MS)
	const posted = await listPostedCohortAlerts(pool, guildId)
	const items: CohortAlertItem[] = result.cohorts
		.filter((alert) => !alert.undone)
		.sort((a, b) => a.detectedAt - b.detectedAt || a.id - b.id)
		.map((alert) => ({ kind: "cohort", alert }))
	if (result.volume) items.push({ kind: "volume", alert: result.volume })

	for (const item of items) {
		const key = alertKey(item)
		if (posted.has(key)) continue
		if (!(await deps.postToChannel(channelId, buildCohortAlertCard(item)))) continue
		await recordCohortAlertPost(pool, guildId, key)
		posted.add(key)
	}
}
