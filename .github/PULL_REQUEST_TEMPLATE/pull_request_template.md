## Summary

- Describe the change and affected modules clearly.

## Verification

- [ ] `make check` passed (root typecheck, lint, test, build + web typecheck, build)
- [ ] `make dataset-build` run (if data sources or transfers changed)
- [ ] `make benchmark` run (if routing or puzzle generation changed)
- [ ] No fabricated transit connections, schedules, or transfer times introduced
