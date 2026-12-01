import { PALETTE } from "@/config"
import { cohortAlertKickers, volumeAlertLine } from "@/copy/strings"
import type { CohortAlert, VolumeAlert } from "@/unison/client"
import {
	ContainerBuilder,
	MessageFlags,
	type MessageMentionOptions,
	TextDisplayBuilder,
} from "discord.js"
import type { CardPayload } from "./connect-card"
import { MAX_MESSAGE_TEXT } from "./limits"
import { truncate } from "./truncate"

const NO_MENTIONS: MessageMentionOptions = { parse: [] }

export type CohortAlertItem =
	| { kind: "cohort"; alert: CohortAlert }
	| { kind: "volume"; alert: VolumeAlert }

export function buildCohortAlertCard(item: CohortAlertItem): CardPayload {
	const kicker =
		item.kind === "volume" ? cohortAlertKickers.volume : cohortAlertKickers[item.alert.kind]
	const body =
		item.kind === "volume"
			? volumeAlertLine(item.alert.votes, item.alert.threshold)
			: truncate(item.alert.note, MAX_MESSAGE_TEXT - kicker.length - 1)
	const container = new ContainerBuilder()
		.setAccentColor(PALETTE.betterLyricsRed)
		.addTextDisplayComponents(
			new TextDisplayBuilder().setContent(body ? `${kicker}\n${body}` : kicker)
		)
	return {
		components: [container],
		flags: MessageFlags.IsComponentsV2,
		allowedMentions: NO_MENTIONS,
	}
}
