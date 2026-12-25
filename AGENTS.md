# AGENTS.md

Views Drawer is an Obsidian plugin that lists the vault's Bases in the left sidebar.
Read `README.md` for how it behaves.

## Public repo

This repo is public (or will be).

- Keep personal config, details and data out of everything, including mocks, designs, fixtures
  and sample data. Use made-up examples.
- Never commit secrets or personal or sensitive information.
- Design secrets handling, CI workflows and automation to resist attack, including from
  untrusted pull requests and input.

## Checks

- `npm ci`, then `npm test` and `npm run build` (typecheck and esbuild). `npm run dev` rebuilds on change.
- Release: push a tag equal to the version in `manifest.json`, with no `v`. `.github/workflows/release.yml`
  fails on a mismatch and attaches `main.js`, `manifest.json` and `styles.css`.
