/**
 * How active each repository is, as the Joe's Workshop board build publishes it daily
 * (tools/throughput in realJohnDoe/joes-workshop), keyed by `owner/name`.
 */
export type Activity = Record<string, { lastMerged: string; merged30: number }>;

const URL_ = 'https://realjohndoe.github.io/joes-workshop/activity.json';

/** Empty when the file can't be read: the cards then show no activity. */
export async function loadActivity(): Promise<Activity> {
	try {
		const response = await fetch(URL_);
		return response.ok ? await response.json() : {};
	} catch {
		return {};
	}
}

/** "Last merge 3 days ago · 12 PRs merged in 30 days", counting whole UTC days. */
export function activityLine({ lastMerged, merged30 }: Activity[string]): string {
	const day = (time: number) => Math.floor(time / 864e5);
	const days = Math.max(0, day(Date.now()) - day(Date.parse(lastMerged)));
	const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
	const when =
		days < 14
			? relative.format(-days, 'day')
			: days < 60
				? relative.format(-Math.floor(days / 7), 'week')
				: relative.format(-Math.floor(days / 30), 'month');
	const count = merged30 ? ` · ${merged30} ${merged30 === 1 ? 'PR' : 'PRs'} merged in 30 days` : '';
	return `Last merge ${when}${count}`;
}
