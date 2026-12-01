import { applySchema } from "@/db/pool"
import type { CohortAlert, CohortAlertsResult } from "@/unison/client"
import type { Pool } from "pg"
import { newDb } from "pg-mem"
import { beforeEach, describe, expect, it } from "vitest"
import { type CohortAlertDeps, postCohortAlerts } from "./cohort-alerts"
import type { CardPayload } from "./components/connect-card"

async function freshPool(): Promise<Pool> {
	const db = newDb({ noAstCoverageCheck: true })
	const { Pool } = db.adapters.createPg()
	const pool = new Pool() as unknown as Pool
	await applySchema(pool)
	return pool
}

function cohort(id: number, overrides: Partial<CohortAlert> = {}): CohortAlert {
	return {
		id,
		kind: "cohort",
		detectedAt: 1_790_000_000 + id,
		undone: false,
		note: `Held ${id} keys that downvoted 4 lyrics by 2 curators within an hour.`,
		...overrides,
	}
}

function texts(payload: CardPayload): string {
	return JSON.stringify(payload.components.map((c) => c.toJSON()))
}

function harness(pool: Pool, alerts: CohortAlertsResult) {
	const posts: string[] = []
	const state = { alerts, failPosts: false }
	const deps: CohortAlertDeps = {
		pool,
		guildId: "g1",
		unison: { getCohortAlerts: async () => state.alerts },
		councilChannelId: async () => "c1",
		postToChannel: async (channelId, payload) => {
			if (state.failPosts) return null
			posts.push(texts(payload))
			return { channelId, messageId: `m-${posts.length}` }
		},
	}
	return { deps, posts, state }
}

describe("postCohortAlerts", () => {
	let pool: Pool

	beforeEach(async () => {
		pool = await freshPool()
	})

	it("posts each alert once across polls, oldest first, and skips undone cases", async () => {
		const volume = { at: 1_790_000_100, votes: 412, threshold: 300 }
		const { deps, posts, state } = harness(pool, {
			status: "ok",
			cohorts: [cohort(8), cohort(7), cohort(6, { undone: true })],
			volume,
		})

		await postCohortAlerts(deps)
		expect(posts).toHaveLength(3)
		expect(posts[0]).toContain("Held 7 keys")
		expect(posts[1]).toContain("Held 8 keys")
		expect(posts[2]).toContain("cast 412 votes")

		state.alerts = { status: "ok", cohorts: [cohort(9), cohort(8), cohort(7)], volume }
		await postCohortAlerts(deps)
		expect(posts).toHaveLength(4)
		expect(posts[3]).toContain("Held 9 keys")
	})

	it("retries an alert whose post failed on the next poll", async () => {
		const { deps, posts, state } = harness(pool, {
			status: "ok",
			cohorts: [cohort(7)],
			volume: null,
		})
		state.failPosts = true
		await postCohortAlerts(deps)
		state.failPosts = false
		await postCohortAlerts(deps)
		expect(posts).toHaveLength(1)
	})
})
