# Obsidian's new tools and the Church Manager app

Researched 2026-11-28. Checked against the design spec (`docs/specs/2026-11-27-markdown-vault-redesign-design.md`)
and plan 3. Sources are listed at the end.

## What each tool is

| Tool | Made by | What it does | Needs |
|---|---|---|---|
| Obsidian Headless (`ob`) | Obsidian (official, open beta) | Runs Sync and Publish from a terminal, with no desktop app. It does not read, search or edit notes. | Node 22+, a paid Sync or Publish plan, an Obsidian account |
| Obsidian CLI (`obsidian`) | Obsidian (official, app 1.12.7+) | Controls the running desktop app: read, create, search, `property:set`, `base:query`, rename with link updates, plugin reload, dev screenshots | The Obsidian app open. Works on Windows (`Obsidian.com`) |
| Obsidian Agent Skills (`obsidianmd/obsidian-skills`) | kepano, Obsidian's CEO (MIT) | Teaching files for AI agents: markdown, Bases, JSON Canvas, CLI, Headless, Defuddle, Knap. These are installed here already (plugin `obsidian` 1.2.3). | Nothing |
| "MCP Connector" (`istefox/obsidian-mcp-connector`) | Community, not Obsidian (MIT) | MCP server inside Obsidian: 66 tools (files, search, properties, backlinks, tasks, canvas, templates). It has on-device semantic search and a headless mode that runs without the app. | The plugin in the vault, a loopback port 27200, a bearer token per client |

There is no first-party Obsidian MCP connector. The other common route is the community Local REST API plugin,
which also has an MCP endpoint.

## How each one fits the app's rules

The spec's rules that matter here: offline, no server, no account; sync is the pastor's job with GitHub; the
phone uses Obsidian; private notes never enter the vault; AI gets no command door, only `AGENTS.md` and
`Vault map.md`.

### 1. Obsidian Bases: the biggest win (skill: `obsidian-bases`)

A `.base` file is a YAML file in the vault. Obsidian shows it as a table, cards, list or kanban view of notes,
filtered by folder and properties. It is a core plugin, so it also works **on the phone** with no community
plugin to trust.

- It can cover much of "a small dashboard plugin for the phone, later" (spec §7) at no code cost. Example:
  `Vault/_views/Người.base` filters `file.inFolder("Người")` and shows name, status, phone and a formula for age.
- It reduces the need for Meta Bind, Dataview and Templater, which have mobile issues and need "Trust author".
- The app can create these files in `createPackage` and the fake church, and ship them in a handover. The
  app's reader lists non-`.md` files without parsing them (`note: null` in `src/main/vault.ts`), so they
  cost nothing.
- Watch: Bases needs properties of one type. The partial dates (`1990`, `1990-05`, `?`) are not valid
  `date` values, so a Bases date formula will skip them. Age formulas must handle text years. Test this on the
  real samples before you promise it.

### 2. Obsidian CLI: useful for building, not for the app

- The app must not depend on it, because it needs the Obsidian window open. The app already reads the files
  directly, and this is faster.
- It is useful when you build the phone dashboard plugin later: `plugin:reload`, `dev:errors`,
  `dev:screenshot` and `dev:dom` give an agent a test loop inside real Obsidian.
- It can check that app-written files look right in Obsidian: `obsidian base:query` and `property:read` prove
  the frontmatter types parse the same way Obsidian parses them. This could be a manual check before
  handover, or an e2e test that is skipped when Obsidian is not installed.

### 3. Obsidian Headless: only if the pastor leaves GitHub

- It does no git. It only replaces the sync method with Obsidian Sync (paid, account, end-to-end encryption).
- Why it might matter: git on the phone in Obsidian is the weakest part of the current sync plan.
  Obsidian Sync on phone and PC is much simpler for one pastor. But Headless is not needed for that: the
  desktop app's own Sync does it. Headless is for a machine with no Obsidian app (a server, CI, a NAS).
- The docs warn not to run desktop Sync and Headless Sync on the same device. This rules out "the app
  starts `ob sync --continuous`" on a PC that also has Obsidian Sync on.
- **Publish is a privacy risk.** `ob publish --all` would put the whole people list online. Only use Publish
  for a separate public folder (announcements, a church history page) with `publish: true`, and always run
  `--dry-run` first. The default (only `publish: true` notes) is safe.
- Verdict: keep the spec's "sync is out of scope". Add one line to `AGENTS.md` and the handover notes: "if
  you use Obsidian Sync, exclude nothing private; private notes are already outside the vault".

### 4. MCP Connector: later, read-only, optional

- It fits the planned "AI skills" (summarize a biên bản, list action items, find people) better than raw
  file reads, because of semantic search and backlinks. For Vietnamese text, pick the `multilingual-e5-base`
  model, not the default English MiniLM.
- It is a community plugin, so the next pastor must trust it. It also writes outside the app's writer:
  no `_log/` line, and no link fixing on the app's rules. The app already marks these files "edited outside
  the app", so no data is lost, but the change log has gaps.
- If you use it, give each AI client a token with a read-only tool profile. Turn off `delete_*`,
  `search_and_replace`, `rename_*` and `execute_obsidian_command`.
- Private notes are safe: they live in the Hub, not the vault, so the MCP server cannot see them.
- It does not replace "no command door": the app still offers no AI door of its own.

### 5. Other skills

- `obsidian-markdown`: use it as the reference when you write the serializer tests for wikilinks, embeds
  and property types, so app output and Obsidian agree.
- `knap`: renders notes from JSON or CSV with templates. It is a cheap way to import an old church list (a
  spreadsheet or the old SQLite export) into `Người/*.md`. But the app's own `serializeNote` keeps key order
  stable, so prefer a small script that calls it.
- `json-canvas`: a `.canvas` file could show a family tree or chi phái map in Obsidian. This is nice to have.
- `defuddle`: clips web pages into markdown. It has no clear use here.

## Recommended next steps

1. Add a Bases task to the Obsidian step (spec §7, "set up VERY LAST"): `Người.base`, `Gia đình.base` and a
   birthdays-this-month view, created by `createPackage`. Test them on the phone with the real sample vault.
2. Decide how partial dates should look in Bases. A text `born` plus a numeric `birth_year` is one option.
   Decide this now, before plan 3 fixes the frontmatter keys, so you avoid a migration later.
3. Leave out Headless and the MCP connector for now. Note both in the spec under "Later".

## Sources

- https://obsidian.md/help/headless
- https://obsidian.md/help/sync/headless
- https://obsidian.md/help/publish/headless
- https://github.com/obsidianmd/obsidian-headless
- https://obsidian.md/help/cli
- https://github.com/kepano/obsidian-skills
- https://github.com/istefox/obsidian-mcp-connector
- https://forum.obsidian.md/t/mcp-connector-an-mcp-server-that-runs-inside-obsidian/117465
- https://affine.pro/blog/obsidian-mcp-guide
- https://contextbolt.com/blog/obsidian-mcp-claude/
