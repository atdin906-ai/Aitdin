# Privacy summary

Aitdin is designed to be self-hosted. The default application does not require third-party analytics, advertising, external fonts, or a CDN to render its interface.

## Where data lives

Account records, password hashes, sessions, posts, comments, reactions, communities, bookmarks, follows, notifications, reports, blocks, and private messages are stored in the operator's SQLite database (`data/aitdin.sqlite` by default).

## What the server operator can access

The operator controls the server and its database. Private messages are not end-to-end encrypted in this release; an administrator with database access can technically read them. Do not treat Aitdin 1.1.0 as a secure channel for highly sensitive information.

## Browser storage and offline mode

The service worker caches only static application resources. It does not cache `/api` responses, account sessions, messages, or private content. The app requires a reachable server for account actions and synchronized content.

## Account controls

Users can export available account data as JSON and delete their account after confirming their password. Operators remain responsible for backups, retention, server logs, and handling legal data requests in their jurisdiction.
