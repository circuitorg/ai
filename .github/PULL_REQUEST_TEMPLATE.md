## Summary

<!-- Briefly describe what changed and why. -->

## Verification

- [ ] `node --test tests/*.test.mjs` passes
- [ ] If touching `examples/`, `circuit check --path examples/<name> --locked --json` passes
- [ ] If touching `server.json` or plugin manifests, versions and URLs are synchronized and schema-valid
- [ ] No secrets, private keys, wallet addresses, or generated `circuit-sdk.d.ts` files included
