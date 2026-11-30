# How SCC Street works

A Kakao map with a pin for every photo. There is no database: the bucket's
file names are the archive.

| Route | What it is |
| --- | --- |
| `/` | The whole archive on the map, for anyone. It will become the exhibition's introduction. |
| `/upload` | The same map with the upload sheet, for the seven members. Photos can be deleted here. |

## Members and works

Every photo belongs to a member and to one of that member's works, so the
archive can later show, for a work, each place it was put up.

- The seven members are fixed in `lib/artists.ts`.
- Works known in advance are listed in `lib/works.ts` (최정윤's twelve, with the
  slugs they have in the SCC archive as ids).
- A member adds a work from the sheet by typing its title; it is stored as an
  empty file `works/<id>_<member>_<title>` (`app/api/works/route.ts`).
- `listWorks` in `lib/work-list.ts` merges both and is cached like the photo
  listing.

## Upload

1. On a first visit to `/upload` the member enters the shared passcode and
   picks their name; the device remembers both. They then pick one of their
   works or add one, and pick photos (`components/upload-sheet.tsx`).
2. The browser reads the position and the time the photo was taken from its
   EXIF data (`lib/prepare.ts`). Photos without a position wait in the sheet:
   the member searches an address or a place name, picks a result, and every
   waiting photo of that batch is placed there. The search is Kakao's address
   and keyword lookup, loaded with the map under the same key
   (`findPlaces` in `lib/kakao.ts`).
3. The browser shrinks the photo to 1600 px on its long edge and sends it as a
   JPEG with the position, time, member, work and the shared passcode.
4. The server checks the passcode, converts the photo to WebP at quality 80,
   makes a 240 px square thumbnail, and stores both in R2
   (`app/api/photos/route.ts`).
5. The route invalidates the cached listing; the page adds the new pin from the
   response without reloading.

Conversion happens on the server so every device stores the same format. The
browser shrinks first because a Vercel function accepts at most 4.5 MB per
request.

## File names

```
photos/<taken>_<lat>_<lng>_<random>_<member>_<work>.webp
thumbs/<taken>_<lat>_<lng>_<random>_<member>_<work>.webp
works/<work>_<member>_<title>

photos/20261130T052005Z_37.551234_126.988123_k3f9ab_최정윤_brain-rot.webp
works/k3f9ab_김정훈_어떤 작품
```

`taken` is UTC, positions have six decimals, `random` keeps two photos from the
same second apart, and `work` is a work's id (lower-case letters, digits and
hyphens). Only a title may contain underscores, which is why it comes last.
`lib/photo-key.ts` and `lib/works.ts` own these formats and the tests beside
them pin them. A file whose name does not decode is ignored.

## Reading

`listPhotos` in `lib/photos.ts` lists `photos/` once and caches the result for
an hour under the `photos` tag. Upload and delete invalidate the tag, so the
next visit lists again. A file added or removed directly in the Cloudflare
dashboard shows up within the hour.

Photos and thumbnails are loaded by the browser straight from the bucket's
public address, not through Vercel.

## Access

Viewing is open. Uploading, adding a work and deleting need the shared
passcode (`UPLOAD_PASSCODE`), which the browser remembers on that device after
first use. There are no accounts; the name a member picks is not verified.

## Free-tier limits

Checked against the providers' documentation on 2026-11-30.

| Part | Free each month | Past the limit |
| --- | --- | --- |
| R2 storage | 10 GB | billed, $0.015 per GB |
| R2 writes and listings (Class A) | 1,000,000 | billed, $4.50 per million |
| R2 reads (Class B) | 10,000,000 | billed, $0.36 per million |
| R2 transfer | unmetered | free |
| R2 deletes | unmetered | free |
| Vercel function CPU (WebP conversion) | 4 hours | paused for 30 days |
| Vercel function invocations | 1,000,000 | paused for 30 days |
| Vercel transfer | 100 GB | paused for 30 days |
| Kakao map loads | 300,000 a day | requests fail |

One upload costs two R2 writes and, on the next visit, one listing; a new
work costs one write. The first
limit the site would meet is Vercel function CPU.

The bucket's `r2.dev` address is rate-limited and uncached, and Cloudflare
describes it as for development. A custom domain on Cloudflare removes that;
only `R2_PUBLIC_URL` changes.

Kakao gives the free map quota only to the first app of a developer account
that enables Kakao Map.

## Not built

- A photo cannot be placed by tapping the map, and a stored photo cannot be
  moved; delete it and upload it again.
- Photos without a position that are picked together share one place.
- Pins at the same place overlap; there is no clustering.
- Originals are not stored.
- The map cannot yet be filtered by member or work, and a work cannot be
  renamed or removed from the site.
