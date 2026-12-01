import type { Pool } from "pg"

export async function listPostedCohortAlerts(pool: Pool, guildId: string): Promise<Set<string>> {
	const result = await pool.query<{ alert_key: string }>(
		"SELECT alert_key FROM cohort_alert_post WHERE guild_id = $1",
		[guildId]
	)
	return new Set(result.rows.map((row) => row.alert_key))
}

export async function recordCohortAlertPost(
	pool: Pool,
	guildId: string,
	alertKey: string,
	now: number = Date.now()
): Promise<void> {
	await pool.query(
		`INSERT INTO cohort_alert_post (guild_id, alert_key, posted_at) VALUES ($1, $2, $3)
		 ON CONFLICT (guild_id, alert_key) DO NOTHING`,
		[guildId, alertKey, now]
	)
}

export async function pruneCohortAlertPosts(
	pool: Pool,
	olderThanMs: number,
	now: number = Date.now()
): Promise<number> {
	const result = await pool.query("DELETE FROM cohort_alert_post WHERE posted_at < $1", [
		now - olderThanMs,
	])
	return result.rowCount ?? 0
}
