# Updating QuickRide

QuickRide contains separate Backend and Frontend applications.

## Manual update

1. Confirm a clean `main` checkout and record the current commit; fetch and fast-forward only from `origin/main`.
2. Install Backend dependencies using `npm ci` in `Backend/`.
3. Install Frontend dependencies using `npm ci` in `Frontend/`.
4. Run `npm run lint` and `npm run build` in `Frontend/`, run `npm test` in `Backend/` for the offline fare regression suite, and validate backend startup with its test environment. The offline tests do not replace a real integration rehearsal.
5. Deploy Backend and Frontend independently according to their environment configuration.

## Dependency maintenance

Dependabot checks both npm projects weekly. Keep the committed lockfiles synchronized with accepted dependency updates.

## Automatic updates

No self-updater is enabled. Production deployments should be explicit and reversible so backend and frontend compatibility can be verified together.
