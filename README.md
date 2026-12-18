# Memio

**Memories find each other.** Memio is a home for family memories, historical photos and the people behind them. Its visual identity pairs soft lavender with quiet grey and a rounded Memio wordmark.

Memio is being developed into an international history and genealogy social application. This repository contains the complete source of its first cloud-backed, personal-use version. It works in desktop and mobile browsers and can be added to a phone's home screen.

## What works today

- Sign in with ChatGPT and access the same account data on different devices.
- Create, edit and remove people in a private family tree. Each person has **one full-name field**, **birth-date text**, **life status (alive, deceased or unknown)**, optional **free-text death information**, and relationships to parents, children, siblings and spouses.
- Navigate one family at a time, search by name, return to previously viewed people and expand large families, including families with 14 or more children.
- Paste, drop or upload a profile screenshot while entering its information manually. The screenshot stays in the browser and is not retained with the person.
- Upload photos and videos to durable storage, write captions and hashtags, and browse one mixed feed vertically or horizontally. The same posts appear in the profile's three-column gallery.
- Comment, save posts, like them and add person/place recognition suggestions at points on a photo. SuggestTag, SureTag and FailTag record hypotheses and opinions; they do not establish historical facts.
- Download a JSON backup, restore it to the same account, and download original media separately.
- Reject stale writes instead of silently overwriting changes saved from another device.

**Current scope:** the deployed pilot is owner-private. Posts, comments, votes and genealogy records are usable by the owner across devices; they are not yet a multi-user social network. There are no fabricated users, AI answers or imported example families in the real data store. There is no offline editing.

Existing records and backups are upgraded compatibly: a legacy death-field value `Elossa` becomes alive, an empty field remains unknown, and existing death dates/text remain deceased. No manual re-entry is needed.

## Product direction

Memio's planned public community will connect people interested in history through photos, short videos, family discoveries and collaborative recognition. Hashtags such as `#found` and `#toberecognized` are intended to help a photograph reach people who recognize a surname, place or profession.

The shared **world family tree remains part of the product plan**. A member's social profile must never reveal their personal tree or position within that tree. Living people must only be visible to their contributor. Future matching should suggest a deceased common ancestor without disclosing living relatives.

Not yet implemented:

- AI extraction from screenshots, photo dating or geographic suggestions. The present app states this clearly and makes no AI calls.
- Shared deceased-person identities, world-tree merging, matching across accounts and verified common ancestors.
- Other users' feeds, following, community voting, notifications, moderation and public registration.
- Automatic identification of people hidden in a source screenshot. Such identities must remain unverified suggestions supported by family evidence.
- GEDCOM import/export, native App Store distribution and offline writes.

Public-community features require a separate privacy and authorization design before the pilot's audience is expanded. Merely making the Site public does not create these features.

## Architecture

| Layer | Implementation |
| --- | --- |
| Interface | React 19, TypeScript, responsive CSS, Lucide icons |
| Framework | Vinext / Vite, using the Sites starter integration |
| Runtime | Cloudflare Worker |
| Identity | Sites-managed Sign in with ChatGPT |
| Records | Cloudflare D1: a versioned, validated workspace document per authenticated account |
| Media | Private Cloudflare R2 objects, accessed only through account-authorized API routes |
| Deployment | ChatGPT Sites; `.openai/hosting.json` preserves the deployed project's identity |
| Phone | Web app manifest and network-only service worker |

See [architecture](docs/ARCHITECTURE.md), [privacy](docs/PRIVACY.md) and [operating the app](docs/OPERATIONS.md).

The repository contains application code, deployment configuration, schema migrations, dependency lockfile, tests, brand assets and local development helpers. It contains **no account data, personal genealogy database, uploaded family photographs, API keys or production database credentials**. The app icon is generated artwork. The rounded wordmark uses Nunito, distributed under the included SIL Open Font License.

## Local development

Use Node.js **22.13 or newer** (Node 24 recommended) and npm. The Cloudflare runtime must be supported by your operating system.

```sh
npm ci
npm run db:generate  # only after changing db/schema.ts
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_violet_toxin.sql
npm run dev
```

Apply the included migration once for a fresh local database. For later migrations, apply only pending SQL files, in order. Never replay an applied migration or run the local command against production.

The **portable** local profile provides a development-only sign-in simulation on loopback. Open `/signin-with-chatgpt?return_to=/` on the local dev URL. It uses a synthetic local account. This simulation is excluded from production. The managed Linux profile intentionally does not simulate browser identity.

The starter stores execution configuration in ignored `.sites-runtime/`. If moving an existing checkout between environments, consult [operations](docs/OPERATIONS.md). Do not add a custom local-auth header or bypass to production code.

## Checks

```sh
npm run check
npm test
npm run test:api
npm run build
```

The API test runs an isolated Miniflare Worker with temporary D1 and R2 bindings. It checks authentication, isolation between accounts, stale-write rejection, origin checks, media ownership, streamed uploads, byte-range reads and reloading a 14-child family. It never connects to the deployed application or writes into the user's account.

GitHub Actions runs these checks on pushes and pull requests. A GitHub push does **not** automatically deploy or migrate production.

## Deployment

The production manifest declares the D1 binding `DB` and R2 binding `BUCKET`. Sites provisions the resources and applies committed Drizzle migrations when publishing the Worker. Authentication is provided by Sites dispatch; the application does not implement its own password or OAuth server.

Publish the complete Worker build through the Sites source/deployment workflow. Preserve this project's existing identity, bindings and owner-private audience when updating the current deployment. For an independent fork, register a **new** Site and replace the project identity before deploying; the existing ID is not a reusable credential.

No OpenAI key is needed for this version. Any future AI integration must run server-side with secrets supplied by the hosting platform.

## Käyttöönotto lyhyesti

1. Avaa Memio tietokoneella tai puhelimella ja kirjaudu samalla ChatGPT-tilillä.
2. Avaa **Sukupuu → Lisää henkilö** ja lisää ensimmäinen henkilö sekä hänen perhesuhteensa.
3. **Lisää kuvasta** tukee Ctrl+V:tä, hiiren oikean painikkeen Liitä-valintaa ja tiedoston latausta. Täytä tiedot kuvasta käsin; tekoäly lisätään myöhemmin.
4. Lisää kuvia tai videoita painamalla **Uusi julkaisu**. Ne näkyvät kuvavirrassa ja omassa profiilissasi.
5. Lataa varmuuskopio ja alkuperäiset mediat **Asetuksista**. iPhonessa lisää Memio Koti-valikkoon Safarin Jaa-valikosta.

## License

No general open-source license has been granted for Memio's application code or brand. Public visibility permits inspection; it does not by itself grant redistribution rights. Third-party components retain their respective licenses; see `vendor/` and `public/fonts/OFL.txt`.
