# Reporting a vulnerability

Please keep sensitive reports out of public issues and pull requests. In the GitHub repository, use **Security → Report a vulnerability** if available. If private reporting is unavailable, open an issue asking the maintainer to provide a private channel. Leave the vulnerability details out of that issue.

In the private report, include the affected version or commit, browser, impact and a minimal reproduction using sample data. Remove credentials, tokens and personal information. Specify whether the issue affects the library, the gallery, Orbit Studio or the downloadable ZIP.

## Scope of the examples

Orbit Studio stores demo data and resized image copies in the current browser. Use sample data only. The presentation curtain resets on reload. It provides no access control. Applications that accept uploads must validate them on their server.
