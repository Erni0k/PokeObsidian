import { normalizePath, parseYaml, TAbstractFile, TFile, Vault } from "obsidian";

const FRONTMATTER = /^---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)??---[ \t]*(?:\r?\n|$)/;

/** The properties in a note's text, which the metadata cache can lag behind; null when they can't be read. */
export function propertiesOf(content: string): Record<string, unknown> | null {
	const yaml = content.match(FRONTMATTER)?.[1];
	if (yaml === undefined) return {};
	try {
		return (parseYaml(yaml) as Record<string, unknown> | null) ?? {};
	} catch {
		return null;
	}
}

/** `content` with a property set to `value`. Changes only the line of that property. */
export function withProperty(content: string, name: string, value: string): string {
	const line = `${name}: ${value}`;
	const frontmatter = content.match(FRONTMATTER)?.[0];
	if (frontmatter === undefined) return `---\n${line}\n---\n${content}`;
	const existing = new RegExp(`^(["']?)${name}\\1[ \\t]*:.*$`, "m");
	const changed = existing.test(frontmatter)
		? frontmatter.replace(existing, line)
		: // Before the closing line.
			frontmatter.replace(/---[ \t]*(\r?\n|$)$/, (end, eol: string) => `${line}${eol || "\n"}${end}`);
	return changed + content.slice(frontmatter.length);
}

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

/** The note at `path`; created with a title and a `block` of `lines` when there is none. */
export async function blockNote(vault: Vault, path: string, title: string, block: string, lines: string[]): Promise<TFile> {
	const content = `# ${title}\n\n\`\`\`${block}\n${lines.join("\n")}\n\`\`\`\n`;
	return findNote(vault, path) ?? (await createNote(vault, path, content));
}

/** Create a note, and its folders when missing. */
export async function createNote(vault: Vault, path: string, content: string): Promise<TFile> {
	const parts = normalizePath(path).split("/");
	const name = parts.pop() ?? "";
	const folder = await ensureFolder(vault, parts.join("/"));
	return vault.create(folder ? `${folder}/${name}` : name, content);
}
