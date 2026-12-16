import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * What bots can be given, in the setup's folder:
 *
 * ```
 * .botdesk/mcp.json             ← { "mcpServers": { "<name>": { "description": "…", …its .mcp.json entry } } }
 * .botdesk/skills/<name>/SKILL.md
 * ```
 */
export const LIBRARY = ".botdesk";

type Server = Record<string, unknown> & { description?: unknown };

export interface Library {
  servers: Record<string, Server>;
  /** The folder of each skill, by its name. */
  skills: Record<string, { folder: string; description?: string }>;
}

/** What a bot's form has ticked. */
export interface Choices {
  servers?: readonly string[];
  skills?: readonly string[];
}

const missing = (error: unknown) =>
  (error as NodeJS.ErrnoException).code === "ENOENT";

async function readJson(file: string): Promise<unknown> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    if (missing(error)) {
      return undefined;
    }
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${file} is not valid JSON: ${(error as Error).message}`);
  }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function serversIn(file: string, json: unknown): Record<string, Server> {
  if (json === undefined) {
    return {};
  }
  const servers = isObject(json) ? json.mcpServers : undefined;
  if (servers === undefined) {
    return {};
  }
  if (!isObject(servers) || !Object.values(servers).every(isObject)) {
    throw new Error(`${file}: mcpServers must be an object of servers.`);
  }
  return servers as Record<string, Server>;
}

/** The `description:` of a SKILL.md's front matter. */
function descriptionOf(skill: string): string | undefined {
  const front = /^---\r?\n([\s\S]*?)\r?\n---/.exec(skill)?.[1];
  const line = front
    ?.split(/\r?\n/)
    .find((each) => each.startsWith("description:"));
  const value = line
    ?.slice("description:".length)
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2");
  return value === "" ? undefined : value;
}

async function readSkills(folder: string): Promise<Library["skills"]> {
  let entries;
  try {
    entries = await readdir(folder, { withFileTypes: true });
  } catch (error) {
    if (missing(error)) {
      return {};
    }
    throw error;
  }
  const skills: Library["skills"] = {};
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) {
      continue;
    }
    const skill = join(folder, entry.name);
    const text = await readFile(join(skill, "SKILL.md"), "utf8").catch(
      (error: unknown) => {
        if (missing(error)) {
          return undefined;
        }
        throw error;
      },
    );
    if (text === undefined) {
      continue;
    }
    const description = descriptionOf(text);
    skills[entry.name] = {
      folder: skill,
      ...(description === undefined ? {} : { description }),
    };
  }
  return skills;
}

/** The library of the setup's folder `root`; empty when it has none. */
export async function readLibrary(root: string): Promise<Library> {
  const file = join(root, LIBRARY, "mcp.json");
  return {
    servers: serversIn(file, await readJson(file)),
    skills: await readSkills(join(root, LIBRARY, "skills")),
  };
}

/**
 * Puts `server` in the library of the setup's folder `root` under `name`, unless the library has
 * a server of that name, which is left as it is. The rest of the file stays.
 */
export async function addServer(
  root: string,
  name: string,
  server: Server,
): Promise<void> {
  const file = join(root, LIBRARY, "mcp.json");
  const json = await readJson(file);
  const servers = serversIn(file, json);
  if (servers[name] !== undefined) {
    return;
  }
  await mkdir(join(root, LIBRARY), { recursive: true });
  await writeFile(
    file,
    `${JSON.stringify(
      { ...(isObject(json) ? json : {}), mcpServers: { ...servers, [name]: server } },
      null,
      2,
    )}\n`,
  );
}

const byName = (one: { value: string }, other: { value: string }) =>
  one.value.localeCompare(other.value);

/** The library's servers, as rows of the bot form's checklist. */
export const serverOptions = ({ servers }: Library) =>
  Object.entries(servers)
    .map(([name, { description }]) => ({
      value: name,
      label: name,
      ...(typeof description === "string" ? { description } : {}),
    }))
    .sort(byName);

/** The library's skills, as rows of the bot form's checklist. */
export const skillOptions = ({ skills }: Library) =>
  Object.entries(skills)
    .map(([name, { description }]) => ({
      value: name,
      label: name,
      ...(description === undefined ? {} : { description }),
    }))
    .sort(byName);

/**
 * Makes `folder`'s `.mcp.json` and `.claude/skills/` have the library's
 * servers and skills that are ticked, and not the ones that are not. Servers
 * and skills that are not in the library are left as they are, and a ticked
 * name that the library no longer has is skipped. Doing it twice gives the
 * same files.
 */
export async function applyChoices(
  folder: string,
  library: Library,
  { servers = [], skills = [] }: Choices,
): Promise<void> {
  const mcp = join(folder, ".mcp.json");
  const json = await readJson(mcp);
  const own = { ...serversIn(mcp, json) };
  for (const [name, server] of Object.entries(library.servers)) {
    if (servers.includes(name)) {
      const { description: _, ...entry } = server;
      own[name] = entry;
    } else {
      delete own[name];
    }
  }
  if (json !== undefined || Object.keys(own).length > 0) {
    const rest = isObject(json) ? json : {};
    await writeFile(
      mcp,
      `${JSON.stringify({ ...rest, mcpServers: own }, null, 2)}\n`,
    );
  }

  const installed = join(folder, ".claude", "skills");
  for (const [name, skill] of Object.entries(library.skills)) {
    const target = join(installed, name);
    await rm(target, { recursive: true, force: true });
    if (skills.includes(name)) {
      await mkdir(installed, { recursive: true });
      await cp(skill.folder, target, { recursive: true });
    }
  }
}
