# Plan gom file và sửa tên trong `dto/`

Trạng thái: **xong cả 5 batch**. Batch 5 làm 2026-12-09 theo bảng đã duyệt (chỉ 4/21 là entity kèm quan hệ; 14 bí danh xóa, 3 shape response dời sang `dto/`), chi tiết ở tracker. Batch 1 `57be06d3` (merge `dev` @ `5963e68b`), batch 2 `43183032` (@ `82af5b43`), batch 3 `07afdb4b` (@ `0bb8ad96`), batch 4 `a14f2742` (@ `b96fda01`); chi tiết ở tracker mục 12. Từ 2026-12-09 không dùng worktree nữa: cắt nhánh từ `dev` ngay trên checkout chính, merge rồi xóa nhánh (thay cho hướng dẫn worktree bên dưới). Viết 2026-12-08, đối chiếu `dev` @ `b2f9b63b`. Quy tắc theo [backend-convention](backend-convention.md) mục 1–2 và [schema-dto-layout-plan](schema-dto-layout-plan.md). Không làm CQRS.

## 1. Đích

```text
dto/<feature>.zod-dto.ts   # mọi schema Zod, type, class createZodDto
dto/<feature>.dto.ts       # chỉ class Swagger viết tay (nếu có)
dto/<feature>.error.ts     # exception
```

Chỉ dời code và đổi tên file. **Không đổi** tên class/schema (trừ batch 5), validation, route, response, OpenAPI hay snapshot.

## 2. Chuẩn bị (mọi batch)

- Mỗi batch một nhánh từ `dev`, tên `refactor/dto-files-b<N>`, làm trong worktree `.claude/worktrees/<tên>` (checkout chính dùng chung với phiên khác).
- Trong worktree: junction `node_modules` về checkout chính, copy `.env*`. Gỡ junction bằng `cmd /c rmdir` **trước** `git worktree remove`.
- Docker chạy `poke-postgres`, `poke-redis`; e2e chỉ dùng `pokenihongo_test`, không chạy cùng lúc với phiên khác.
- Chạy mục 4 trước khi sửa để lấy baseline.
- Chỉ `git add` đúng file của batch, không dùng `git add -A` hay `git add .`.

## 3. Các batch

### Batch 1: đổi tên 2 file sai (nhỏ nhất, làm trước)

| Từ (`src/modules/…`) | Thành |
|---|---|
| `shop-banner/dto/shop-bannererror.ts` | `shop-banner/dto/shop-banner.error.ts` |
| `user-test-attempt/dto/variable.ts` | `user-test-attempt/user-test-attempt.constants.ts` |

Dùng `git mv`, sửa nơi import (mỗi file 1 nơi).

### Batch 2: gộp 22 file chỉ chứa class DTO

Mỗi file dưới đây chỉ có type và class `createZodDto`, schema lấy từ `<feature>.zod-dto.ts` cùng thư mục.

`<feature>.dto.ts` của: gacha-item-rate, gacha-item, gacha-purchase, gacha-roll-history, invoice, match-participant, match-round-participant, notification, round-question-answerlog, round-question, season-rank-reward, shop-item, shop-purchase, shop-rarity-price, subscription-feature, subscription-plan, user-achievement, user-gacha-pity, user-pokemon, user-season-history, user-subscription.

Thêm `wallet/dto/walletzod-dto.ts` → gộp vào `wallet.zod-dto.ts` (tổng 21 + 1 = 22 file). Đếm lại trước khi làm; nếu ra khác thì báo người dùng.

Cách làm cho mỗi module:

1. Đưa type và class xuống **ngay dưới schema** của nó trong `zod-dto.ts` (`arch:dto` bắt lỗi nếu sai chỗ).
2. Đổi import ở controller/service sang `./dto/<feature>.zod-dto`.
3. Xóa file cũ.

Nên viết codemod (TypeScript "Move to file" như `scripts/codemods/s3b-move-http-schemas.mjs`) thay vì sửa tay.

### Batch 3: gộp `*.response.dto.ts` và `kanji/dto/zod/`

- `grammar`, `grammar-usage`, `lesson-category`, `lesson-content`: `<feature>.response.dto.ts` → `<feature>.zod-dto.ts`.
- `kanji/dto/zod/` (3 file) → `kanji/dto/kanji.zod-dto.ts`, rồi xóa thư mục. Hai file trong đó import schema từ `kanji-with-meanings.dto.ts` và `update-kanji-with-meanings.dto.ts` (xử lý ở batch 4; ở batch này chỉ đổi đường import).

### Batch 4: tách file trộn Zod và Swagger (làm tay)

| File | Phần Zod → | Phần Swagger (`@ApiProperty`) → |
|---|---|---|
| `kanji/dto/kanji-with-meanings.dto.ts` | `kanji.zod-dto.ts` | `kanji.dto.ts` |
| `kanji/dto/update-kanji-with-meanings.dto.ts` | `kanji.zod-dto.ts` | `kanji.dto.ts` |
| `vocabulary/dto/add-meaning.dto.ts` | `vocabulary.zod-dto.ts` | `vocabulary.dto.ts` |
| `vocabulary/dto/create-vocabulary-full.dto.ts` | `vocabulary.zod-dto.ts` | `vocabulary.dto.ts` |

- Làm [vocabulary-dto-cleanup-plan](vocabulary-dto-cleanup-plan.md) **trước** batch này (cùng sửa `vocabulary.zod-dto.ts`).
- Coi chừng trùng tên với thứ được import (ví dụ `MeaningSchema`). Nếu phải đổi tên schema nội bộ thì nêu trong báo cáo.
- Nếu `vocabulary.zod-dto.ts` sau khi gộp quá khó đọc (trên khoảng 500 dòng), tách theo chức năng (`vocabulary-search.zod-dto.ts`…), không quay lại kiểu mỗi class một file. Hỏi người dùng trước khi tách.

### Batch 5 (tùy chọn, hỏi người dùng trước): tên trong `entities/`

Hơn 20 schema dạng `Get<X>DetailSchema` nằm trong `entities/` thực chất là "X kèm quan hệ". Đổi thành `<X>WithRelationsSchema` như module mẫu level, bằng `scripts/codemods/rename-schema-symbols.mjs` hoặc rename của TypeScript.

- Chỉ đổi khi shape đúng là entity kèm quan hệ; shape riêng của một màn hình thì dời sang `dto/`.
- Trước khi đổi, lập bảng tên cũ → tên mới cho người dùng duyệt.

## 4. Kiểm tra (mỗi batch)

```bash
npm run typecheck
npm run lint:check
npm run arch:deps
npm run arch:dto
npm test
npm run test:e2e -- --testMatch "**/test/**/*.e2e-spec.ts"
npm run inventory
```

Đạt khi: typecheck 0, unit và e2e pass như baseline, lint không thêm lỗi/warning, `arch:deps` không tăng, `arch:dto` 0, **snapshot và OpenAPI không đổi** (không dùng `UPDATE_OPENAPI=1`).

## 5. Commit và tích hợp

- BE cần người dùng duyệt diff **trước mỗi commit**.
- Một batch một commit, ví dụ `refactor: merge DTO class files into zod-dto`.
- Được duyệt mới merge `--no-ff` vào `dev`; không merge `main`.
- Ghi một dòng vào tracker (mục 12 của `BACKEND_STANDARDIZATION_PLAN.md`).

## 6. Ngoài phạm vi

- `upload`, `gemini`, `gemini-config`: sẽ chuẩn hóa ở Z2c-5c/5d/5e, đừng đụng.
- File `.dto.ts` chỉ có Swagger: giữ nguyên, chờ quyết định `@ZodResponse` (D-SD1).
- Query phân trang viết tay ở module khác (mặc định khác nhau, dễ đổi contract).
- Tách service dài, CQRS.
