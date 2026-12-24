import { normalizePath, TAbstractFile, TFile, Vault } from "obsidian";

/** A note or folder name without the characters Obsidian and file systems reject. */
export function safeNoteName(name: string): string {
	return name
		.replace(/[\\/:*?"<>|#^[\]]/g, " ")
		.replace(/\s+/g, " ")
		.replace(/^[\s.]+|[\s.]+$/g, "");
}

/**
 * What is at `path`, ignoring case if there is no exact match: Windows and
 * macOS can't hold "common.md" next to "Common.md".
 */
function findIgnoringCase(vault: Vault, path: string): TAbstractFile | undefined {
	return (
		vault.getAbstractFileByPath(path) ??
		vault.getAllLoadedFiles().find((f) => f.path.toLowerCase() === path.toLowerCase())
	);
}

/** Create `folder` and its missing parents; returns its path as it is in the vault. */
export async function ensureFolder(vault: Vault, folder: string): Promise<string> {
	let path = "";
	for (const part of folder.split("/").filter(Boolean)) {
		path = path ? `${path}/${part}` : part;
		const existing = findIgnoringCase(vault, path);
		if (existing) {
			path = existing.path;
			continue;
		}
		try {
			await vault.createFolder(path);
		} catch {
			/* may already exist */
		}
	}
	return path;
}

/** The existing note at `path`, if any. */
export function findNote(vault: Vault, path: string): TFile | null {
	const found = findIgnoringCase(vault, normalizePath(path));
	return found instanceof TFile ? found : null;
}

/** Create a note, and its folders when missing. */
export async function createNote(vault: Vault, path: string, content: string): Promise<TFile> {
	const parts = normalizePath(path).split("/");
	const name = parts.pop() ?? "";
	const folder = await ensureFolder(vault, parts.join("/"));
	return vault.create(folder ? `${folder}/${name}` : name, content);
}
