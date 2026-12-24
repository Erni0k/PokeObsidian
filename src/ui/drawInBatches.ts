/** How many items are drawn at a time. */
export const BATCH = 60;

/**
 * Draws items with `drawItem`: the first `atOnce` right away, then a batch
 * whenever the end of `list` comes near. Returns a function that stops it.
 */
export function drawInBatches(list: HTMLElement, count: number, atOnce: number, drawItem: (index: number) => void): () => void {
	let drawn = 0;
	const drawUpTo = (end: number): void => {
		for (; drawn < Math.min(end, count); drawn++) drawItem(drawn);
	};
	drawUpTo(atOnce);
	if (drawn >= count) return () => undefined;

	// Reaches up from the end of the list, so the next batch is there before the end is seen.
	const endEl = list.createDiv({ cls: "pokemon-collect-end" });
	const observer = new IntersectionObserver((entries) => {
		if (!entries.some((e) => e.isIntersecting)) return;
		drawUpTo(drawn + BATCH);
		observer.unobserve(endEl);
		// Observed anew, or it would not report again while it stays in view.
		if (drawn < count) observer.observe(endEl);
		else endEl.remove();
	});
	observer.observe(endEl);
	return () => observer.disconnect();
}
