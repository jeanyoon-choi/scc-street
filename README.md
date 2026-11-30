# SCC Street

SCC 거리전시를 위한 사진 위치 아카이브입니다. 구성원이 모바일에서 사진을
올리면, 사진에 들어 있는 위치를 읽어 지도 위 그 자리에 놓습니다.

- 데이터베이스가 없습니다. 사진 파일 이름에 시각·위치·이름이 들어 있습니다.
- 사진은 WebP로 변환해 Cloudflare R2에 저장합니다.
- 보는 것은 공개, 올리기와 지우기는 공용 암호 하나로 합니다.

## 시작

```bash
pnpm install
cp .env.example .env.local
pnpm dev        # http://localhost:2004
```

키를 만드는 순서는 [설정 순서](docs/setup.md)에 있습니다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `pnpm dev` | 개발 서버 |
| `pnpm check` | 린트, 타입체크, 테스트 |
| `pnpm build` | 배포용 빌드 |

## 문서

- [동작 방식](docs/architecture.md): 업로드 흐름, 파일 이름 형식, 무료 한도
- [설정 순서](docs/setup.md): 카카오, Cloudflare, Vercel
- [작업 규칙](AGENTS.md): 사람과 에이전트 공통
