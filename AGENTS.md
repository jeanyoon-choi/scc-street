# Repository agent rules

SCC Street is a photo location archive for the SCC street exhibition: an SCC
member uploads photos from a mobile, and each photo appears on a map at the
place it was taken. Read [how it works](docs/architecture.md) before changing
the upload path or the storage layout.

## Scope

- Do the requested work without unrelated redesign or cleanup. Later requests
  add to earlier ones unless they explicitly replace them.
- Check `git status` first and keep modified or untracked work that is not
  yours.
- The site stays light: one page, no database, no accounts. A proposal that
  adds a service, a table or a login is raised with the user before any code.

## Structure

- Routes stay thin: `app/**/page.tsx` and `app/api/**/route.ts` read the
  request, call the family, and return. No domain rule, storage call or markup
  lives in `app/`.
- The site is one family, `components/archive/`, layered by responsibility:

  | Folder | Owns | May import |
  | --- | --- | --- |
  | `model/` | Members, works, the photo file-name format. Pure. | nothing |
  | `server/` | Passcode, R2, WebP conversion under the size limit, cached listings. | `model` |
  | `transport/` | The browser's boundaries: the site's routes, Kakao SDK, the photo file on the device, what the device remembers. | `model` |
  | `map/`, `viewer/`, `upload/` | One capability each. | `model`, `transport` |
  | `screen/` | Composition of the capabilities for a route. | everything but `server` |

- Each folder exposes an `index.ts(x)`; import a folder, not a file inside
  another folder. Browser code never imports `server/`.
- Decisions that need no browser or network go in a capability's
  `presenter.ts` with a `presenter.test.ts` beside it; the component only
  applies the decision. State machines go in a `use-*.ts` hook.
- Styles sit beside the capability that owns them (`<name>.module.css`).
- No generic `utils/` or `lib/`. A new capability is a new folder; a new
  kind of record starts in `model/`.
- A file a pure test imports uses explicit `.ts` extensions in its own value
  imports, because the tests run under Node without a bundler.
- There is no Next config file; the site runs on Next's defaults. Caching uses
  `unstable_cache` in `server/listing.ts`, which needs no setting.

## Storage contract

- A photo is two WebP files in one R2 bucket, `photos/<id>.webp` and
  `thumbs/<id>.webp`. The `<id>` carries the time, position, member and work,
  and `components/archive/model/photo.ts` is the only place that reads or writes that format.
- A work added on the site is an empty file `works/<id>_<member>_<title>`;
  `components/archive/model/work.ts` owns that format and the works known in advance. The seven
  members are fixed in `components/archive/model/artists.ts`.
- Changing either format orphans what is already stored. Add a field only in a
  way that still decodes existing names, and extend the tests beside the file.
- A work's id is permanent: photos point at it. Rename a work by its title,
  never its id.
- Nothing may list the bucket per visit. The listings are cached in
  `components/archive/server/listing.ts` and refreshed by the routes that
  write.
- Originals are not kept. Photos are resized in the browser and converted to
  WebP on the server before they are stored.
- No stored photo is larger than 1 MB (`PHOTO_LIMIT_BYTES` in
  `model/photo.ts`). The server lowers quality, then size, until a photo fits
  (`server/convert.ts`), and refuses one that cannot. Do not raise the limit
  or store a second full-size copy without the user's decision: storage cost
  is what the limit protects.
- Photos are served from the site's own origin, `/media/<folder>/<id>.webp`
  (`app/media`), never from the bucket's public address. The bucket can stay
  private. A stored file never changes, so the route answers with a one-year
  cache; do not add anything to that response that varies per request.
- Free-tier limits are part of the design; read
  [the limits](docs/architecture.md#free-tier-limits) before adding a request,
  a stored file or an image transformation.

## Secrets

- Keys live in `.env.local` and in the Vercel project, never in the repository.
  `.env.example` lists names only.
- Only `NEXT_PUBLIC_KAKAO_MAP_KEY` may reach the browser. R2 keys and
  `UPLOAD_PASSCODE` are read on the server.

## Verification and runtime

- Use pnpm. Node is `26.5.1` locally (`.nvmrc`); Vercel builds on Node 24, so
  `engines.node` stays `24.x || 26.x`.
- `pnpm check` runs lint, typecheck and the unit tests. Run it before reporting
  work as done. `pnpm build` is allowed.
- The user runs the development server (`pnpm dev`, `http://localhost:2004`).
  Do not start or stop it. It hot-reloads on every save, so never leave a file
  in a broken intermediate state.
- A change to how the page looks or behaves is checked in the browser at a
  mobile width (390 px) before it is reported. Uploading needs real keys; say
  so plainly when a path could not be exercised.
- Reading position from a photo depends on the device. A change to
  `components/archive/transport/prepare.ts` is confirmed on a real iPhone and a real Android mobile.

## Interface

- Backgrounds are pure white `#fff` or pure black `#000`.
- `/` is the public map of everything archived and will become the
  exhibition's introduction; `/upload` is where members add photos. Nothing on
  `/` uploads or deletes.
- The page is the map. Add no headers, footers, badges, captions or decorative
  labels; use spacing and type for hierarchy.
- Interface text is Korean. Say "mobile", never "phone", in names, code and
  documents.
- Text inputs stay at 16 px or larger so iOS does not zoom the page.

## Documentation

- `AGENTS.md` holds rules, `docs/architecture.md` how the site works,
  `docs/setup.md` the account and key steps. Update the one a change affects
  and replace outdated text instead of appending to it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
