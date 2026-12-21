# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `main` (active development) | Yes |
| Older commits | No |

## Reporting a Vulnerability

Do not open public GitHub issues for security vulnerabilities.

1. Use GitHub Security Advisories for this repository (`Security` -> `Advisories` -> `Report a vulnerability`).
2. Include reproduction steps, affected file paths, and impact scope.
3. Initial acknowledgement target is within 48 hours.

## Scope Notes

- This project is an offline, client-side, account-free web game with no backend authentication or user database.
- Validated static transit bundles are checked for schema and SHA-256 integrity; report any parser, XSS, or path-traversal defect in ingestion scripts or UI rendering.
