# Security notes

Aitdin 1.1.0 is a self-hosted MVP, not a formally audited production social network.

## Before exposing it to the public internet

1. Use HTTPS through a maintained reverse proxy (Caddy/Nginx). Do not expose plain HTTP login cookies to the internet.
2. Set `NODE_ENV=production`, `AITDIN_DEMO_MODE=false`, a persistent `AITDIN_DATA_DIR`, and an appropriate bind address.
3. Run the app as an unprivileged OS user. Keep the SQLite directory writable only by the service account.
4. Back up the SQLite database and test restoring it. Use a consistent SQLite backup mechanism rather than copying a live database file carelessly.
5. Keep Node.js patched and review updates before deploying them.
6. Add monitoring, log retention/rotation, abuse triage, and an administrative moderation workflow.
7. Conduct an independent security review and load test before accepting public registrations.

## Existing safeguards

- Passwords are stored as salted `scrypt` hashes, not plaintext.
- Session tokens are stored hashed in SQLite and sent through HttpOnly cookies.
- Production cookies use the `Secure` attribute; production therefore expects HTTPS.
- Basic origin checks and rate limits protect write/auth endpoints.
- User-provided text is escaped before browser rendering.
- Static file resolution is constrained to the `public/` directory.
- API responses are `no-store`; the service worker does not cache API routes or private data.

## Known limitations

- This code has not undergone an external penetration test or formal audit.
- No CSRF token framework, email-based account recovery, MFA, centralized abuse-detection, administrator moderation console, or end-to-end message encryption is included.
- Rate limits are process-local and reset when the server restarts; they are not a distributed abuse-control system.
- SQLite and the in-memory SSE connection registry target a single application instance, not horizontal multi-node deployment.

Report vulnerabilities privately to the project maintainer rather than publishing exploit details against a live deployment.
