# Repository Discoverability Audit

First checked 2026-12-21; settings checked again 2026-12-23 with `gh repo view` / `gh api`. Every action below changes public repository settings, so the maintainer applies it; nothing here was changed automatically.

| Item | Current | Recommended action |
| --- | --- | --- |
| Description | Turkish one-liner, present | Keep; optionally add English: "Route-finding puzzle on İzmir's real public transport network (browser game, open beta)." |
| Website | `http://atacanymc.com.tr/hatti-bul-izmir/` | Change to `https://…` once HTTPS is enforced |
| HTTPS enforced (Pages) | Off | Settings → Pages → Enforce HTTPS |
| Topics | `indie-game`, `izmir`, `maplibre`, `open-data`, `puzzle-game`, `transit`, `typescript` | Optional: add `public-transport`, `browser-game`, `gtfs`, `react`, `turkish` |
| Social preview | Not set | Settings → General → Social preview: upload `docs/media/social-preview-1280x640.png` |
| Releases | Tag `v0.9.0-beta.1` pushed; its release is a draft | Review the draft and publish it |
| Labels | Default set + `accessibility`, `beta-feedback`, `data-integrity`, `dependencies` | Done |
| Discussions | Off | Optional: enable for beta Q&A; otherwise feedback goes through issue forms |
| Wiki | Published from `docs/wiki/` | `Home` and `Oyuncu-Rehberi` are older there than in the repository; copy them over |
| README | Hero with light/dark logo, play link, GIF, screenshots, how to play, features, quality, architecture, English summary | Done in M12, refreshed after M13 |
| Web app manifest / structured data | `manifest.webmanifest`, VideoGame JSON-LD | Done after M13; validate with Google Rich Results Test after deploy |
| Open Graph / Twitter card | Added in M12 (`og-image.png` 1200×630) | Verify with a link-preview debugger after deploy |
| Sitemap | `sitemap.xml` added under the project path | `robots.txt` must live at the domain root (`atacanymc.com.tr`, separate site); submit the sitemap in Google Search Console instead |
| Documentation links | All relative Markdown links resolve (checked by script) | — |
| Issue templates | Bug, feature, beta feedback; blank issues off; security link | Done in M12 |
