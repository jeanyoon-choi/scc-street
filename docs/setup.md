# 설정 순서

사이트가 동작하려면 값 여섯 개가 필요합니다. 아래 순서대로 만들어 로컬의
`.env.local`과 Vercel 프로젝트의 Environment Variables 양쪽에 넣습니다.

| 이름 | 어디서 나오는가 |
| --- | --- |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 1. 카카오 |
| `R2_ACCOUNT_ID` | 2. Cloudflare |
| `R2_BUCKET` | 2. Cloudflare |
| `R2_ACCESS_KEY_ID` | 2. Cloudflare |
| `R2_SECRET_ACCESS_KEY` | 2. Cloudflare |
| `UPLOAD_PASSCODE` | 3. 직접 정함 |

## 1. 카카오맵

1. [Kakao Developers](https://developers.kakao.com)에서 앱을 만듭니다.
2. 앱 설정에서 카카오맵 사용을 켭니다. 무료 쿼터는 그 계정에서 카카오맵을
   처음 켠 앱에만 적용됩니다.
3. 플랫폼 키의 JavaScript 키를 복사합니다. → `NEXT_PUBLIC_KAKAO_MAP_KEY`
4. 같은 JavaScript 키의 "JavaScript SDK 도메인"에 사이트 주소를 등록합니다.
   - `http://localhost:2004`
   - 배포 주소 (예: `https://scc-street.vercel.app`)

## 2. Cloudflare R2

1. [Cloudflare](https://dash.cloudflare.com)에 가입하고 Storage & databases →
   R2에서 R2를 켭니다.
2. 버킷을 만듭니다. 이름이 `R2_BUCKET`입니다 (예: `scc-street`).
3. R2 object storage → Overview의 Account Details에서 API Tokens 옆 Manage를
   누르고 Create Account API token을 고릅니다. 권한은 Object Read & Write,
   대상은 이 버킷 하나로 제한합니다. 만들면 한 번만 보이는 두 값이
   `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`입니다.
4. 같은 화면에 나오는 `https://<계정 ID>.r2.cloudflarestorage.com`의 앞부분이
   `R2_ACCOUNT_ID`입니다.

버킷의 공개 주소(Public Development URL)는 켜지 않습니다. 사진은 사이트가
직접 읽어 보여줍니다.

사진은 서버를 거쳐 올라가므로 버킷 CORS 설정은 필요 없습니다.

## 3. 암호

구성원이 공유할 암호를 하나 정합니다. → `UPLOAD_PASSCODE`

## 4. 로컬에서 실행

```bash
cp .env.example .env.local   # 값을 채웁니다
pnpm install
pnpm dev                     # http://localhost:2004
```

## 5. Vercel 배포

1. 이 저장소를 GitHub에 올립니다.
2. Vercel에서 그 저장소로 새 프로젝트를 만듭니다. 프로젝트 이름이 주소가
   됩니다 (`scc-street` → `scc-street.vercel.app`, 비어 있을 때).
3. Settings → Environment Variables에 위 여섯 값을 넣고 다시 배포합니다.
4. 배포 주소가 1-4에서 등록한 주소와 다르면 카카오 쪽에 추가로 등록합니다.

## 6. 실제 기기 확인

모바일에서 배포 주소를 열고 사진을 한 장 올려 봅니다.

- 아이폰: 사진 선택 화면의 "옵션"에서 위치가 포함되어 있어야 합니다.
- 메신저로 받은 사진과 스크린샷에는 위치가 없습니다. 이런 사진은 올릴 때
  주소나 장소 이름을 찾아 위치를 정합니다.
