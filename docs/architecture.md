# How SCC Street works

One page: a Kakao map with a pin for every photo, and a button to add photos.
There is no database. The bucket's file names are the archive.

## Upload

1. A member picks photos on a mobile (`components/upload-sheet.tsx`).
2. The browser reads the position and the time the photo was taken from its
   EXIF data, and refuses a photo that has no position (`lib/prepare.ts`).
3. The browser shrinks the photo to 1600 px on its long edge and sends it as a
   JPEG with the position, time, name and the shared passcode.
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
photos/<taken>_<lat>_<lng>_<random>_<name>.webp
thumbs/<taken>_<lat>_<lng>_<random>_<name>.webp

photos/20261130T052005Z_37.551234_126.988123_k3f9ab_지윤.webp
```

`taken` is UTC, positions have six decimals, `random` keeps two photos from the
same second apart, and `name` is optional and comes last so it may contain
underscores. `lib/photo-key.ts` owns this format and `lib/photo-key.test.ts`
pins it. A file whose name does not decode is ignored by the map.

## Reading

`listPhotos` in `lib/photos.ts` lists `photos/` once and caches the result for
an hour under the `photos` tag. Upload and delete invalidate the tag, so the
next visit lists again. A file added or removed directly in the Cloudflare
dashboard shows up within the hour.

Photos and thumbnails are loaded by the browser straight from the bucket's
public address, not through Vercel.

## Access

Viewing is open. Uploading and deleting need the shared passcode
(`UPLOAD_PASSCODE`), which the browser remembers on that device after first
use. There are no accounts.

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

One upload costs two R2 writes and, on the next visit, one listing. The first
limit the site would meet is Vercel function CPU.

The bucket's `r2.dev` address is rate-limited and uncached, and Cloudflare
describes it as for development. A custom domain on Cloudflare removes that;
only `R2_PUBLIC_URL` changes.

Kakao gives the free map quota only to the first app of a developer account
that enables Kakao Map.

## Not built

- Photos without a position cannot be placed by hand.
- Pins at the same place overlap; there is no clustering.
- Originals are not stored.
