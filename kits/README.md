# Product delivery repos

Each folder here is a complete repository a buyer receives: code, tests, CI on Linux, macOS and Windows, a tagged-release workflow that attaches a download zip, a license and a SHA-256 manifest. Product pages live at https://agenticincome.ai/kits.

| Folder → repo | SKU (products/storefronts/manifest.json) | Visibility | First command a buyer runs |
|---|---|---|---|
| `open-agent-stack-kit` | `open-agent-stack` ($79) | private | `node bin/oas.mjs doctor` |
| `agentic-income-skill-pack` | `hardened-skill-pack` ($29) | private | `node bin/skillpack.mjs install --target claude` |
| `agentic-income-skills-sampler` | `skill-pack-sampler` (free) | public, MIT | `node bin/skillpack.mjs validate` |
| `notion-income-os` | `notion-income-os` ($49) | private | `node bin/notion-os.mjs provision --parent <page-id>` |
| `income-stream-playbooks` | `income-stream-playbooks` ($39) | private | `node bin/streams.mjs fees --price 29` |

The All Kits Bundle ($147) is access to the four paid repos. The free Weekly stays in `products/agentic-income-weekly/`.

## One source of truth

`agentic-income-skill-pack` owns the skills, the shared libraries and `bin/skillpack.mjs`. `node kits/build.mjs` copies them into the Open Agent Stack Kit, generates the sampler from `_sampler/` plus three skills, gives the content kits the manifest and claims libraries, and rewrites every `MANIFEST.json`. `tests/kits.test.mjs` fails if a generated file is stale or any kit's tests fail.

## Create the repos (owner only)

Needs git and the GitHub CLI signed in as an Agentic-Income org owner.

```bash
node kits/publish.mjs --dry-run     # see every command first
node kits/publish.mjs               # create the five repos, push, tag v1.0.0 (release zip builds in Actions)
node kits/publish.mjs --update      # later: push changes to existing repos as a sync PR, never to main
```

`publish.sh` and `publish.ps1` are thin wrappers. Nothing is listed, priced or sold by this script.

## Delivering to buyers

- **Repo access:** add the buyer as a read collaborator on the private repo (or use your storefront's GitHub-access integration once you have confirmed it works with this org).
- **File delivery:** attach the release zip from the repo's Releases page to the Gumroad or Whop listing.
