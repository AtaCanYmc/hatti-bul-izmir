# Privacy, Legal and Attribution

This document records engineering precautions, not legal advice. Confirm actual license and legal obligations for each dataset before publication.

## 1. Non-affiliation

The project is an independent game and is not an official product of İzmir Metropolitan Municipality, ESHOT, İzmir Metro, İZBAN, İZDENİZ or another transport operator. Do not use logos, branding or wording that implies endorsement without permission.

Suggested public disclaimer:

> İzmir Transit Puzzle bağımsız bir projedir. İzmir Büyükşehir Belediyesi veya toplu taşıma işletmecilerinin resmî uygulaması değildir. Kullanılan açık veriler ilgili kaynak kurumlara aittir; veriler eksik, gecikmeli veya değişmiş olabilir.

## 2. Data license review

For every dataset/resource:

- Identify the data publisher.
- Locate the exact license or terms of use.
- Confirm whether redistribution, modification, caching and commercial use are allowed.
- Confirm attribution requirements.
- Record access date and license URL.
- Review whether maps/tiles have separate licensing obligations.

The Open Data CS SDK's Apache-2.0 code license does not automatically apply to the datasets returned by its methods.

## 3. Attribution

Where required, show a sources page or data credits panel that names the provider, dataset and license. Do not bury mandatory attribution in a hidden technical file if the license requires visible credit.

Use map tile and geodata providers according to their own terms. Do not assume OpenStreetMap data licensing and tile-service usage policy are the same thing.

## 4. Accuracy and reliance disclaimer

The game is designed for entertainment and educational exploration, not as a reliable travel-planning service. It must not tell users to rely on its route, timing or service availability to catch a real journey.

Display clear labels for estimated/game-balanced values. Do not represent static game data as live operational status.

## 5. Personal data

MVP default:

- No account.
- No name, email or phone collection.
- No browser geolocation request.
- No contact list or device identifier collection.
- No third-party analytics unless explicitly reviewed and accepted.
- Local-only best scores where possible.

If online features are introduced, document purpose, legal basis, retention, deletion, processor relationships and security controls before collecting data.

## 6. Security

- Do not embed private API keys or tokens in the web bundle.
- Treat upstream responses as untrusted input.
- Validate source data before generating runtime assets.
- Pin dependencies and update them through review.
- Do not render upstream strings as raw HTML.
- Avoid storing unnecessary raw source payloads.
- Add a security reporting contact/policy before public launch.

## 7. Brand and assets

- Do not copy official operator logos or proprietary map graphics without permission.
- Prefer original icons and a distinct visual identity.
- Check fonts, map styles, icons and sounds for compatible licenses.
- Keep a third-party asset register.

## 8. Release checklist

- [ ] Each data source has a recorded license/terms review.
- [ ] Attribution is visible where required.
- [ ] Map provider terms are respected.
- [ ] Non-affiliation disclaimer is present.
- [ ] No unapproved official logos are used.
- [ ] No personal data is collected unnecessarily.
- [ ] Privacy notice reflects actual behavior.
- [ ] No secret credentials are present in built assets or repository history.
