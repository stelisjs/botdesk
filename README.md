# Botbook

```sh
pnpm install
pnpm start       # the Electron window
pnpm server      # the server alone; open http://localhost:4472
```

`BOTBOOK_PORT` and `BOTBOOK_UI_PORT` override the server port (4470) and the page port (4472), and `BOTBOOK_DB` the event log, `.stelis/log.db` by default.

`pnpm stelis` rebuilds Stelis from `~/git/orchideventsourcing`, or from `STELIS_REPO`, packs it into `vendor/` and installs it.

## Tests

```sh
pnpm test
pnpm typecheck
```
