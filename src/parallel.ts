/** Requests one task makes at a time. */
export const REQUESTS_AT_ONCE = 6;

/** `items.map(fn)` for an async `fn`, with at most `limit` calls running at once. */
export async function mapParallel<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
	const out = new Array<R>(items.length);
	let next = 0;
	const worker = async (): Promise<void> => {
		while (next < items.length) {
			const i = next++;
			out[i] = await fn(items[i]);
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return out;
}
