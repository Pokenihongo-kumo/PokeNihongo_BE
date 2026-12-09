# Plan dọn schema/DTO module vocabulary

Trạng thái: **xong** (2026-12-08): Task 1 `efd657cf`, Task 2 `20378e31`, merge `dev` @ `a4b12c72`. Hướng dẫn worktree ở mục 2 và 6 không còn áp dụng (từ 2026-12-09 cắt nhánh từ `dev` trên checkout chính). Viết 2026-12-08, đối chiếu `dev` @ `49e6a5b6`. Bổ sung nhỏ sau giai đoạn 7; quy tắc theo [schema-dto-layout-plan](schema-dto-layout-plan.md) (S-R1, S-R2) và [backend-convention](backend-convention.md) mục 2.

## 1. Mục tiêu

Dễ đọc hơn, **không đổi hành vi**: route, validation, response, OpenAPI và snapshot giữ nguyên.

- `entities/vocabulary.entity.ts` còn lẫn schema chỉ phục vụ response (codemod S3b không dời).
- `dto/vocabulary.zod-dto.ts` chép khối `currentPage`/`pageSize` 3 lần.

## 2. Chuẩn bị

1. Checkout chính của BE dùng chung với phiên khác. **Không đổi nhánh, stash hay commit ở đó.**
2. Tạo worktree từ `dev`, nhánh `refactor/p7-vocabulary-dto`:

   ```bash
   git fetch origin
   git worktree add .claude/worktrees/vocabulary-dto -b refactor/p7-vocabulary-dto dev
   ```

   Kiểm tra `dev` không bị tụt so với `origin/dev` trước khi tạo.
3. Trong worktree: tạo junction `node_modules` trỏ về checkout chính, copy các file `.env*`. Không chạy `npm install` qua junction.
4. Docker đang chạy `poke-postgres`, `poke-redis`. E2E chỉ dùng `pokenihongo_test`; không ghi vào DB demo `pokenihongo`. DB test dùng chung, nên không chạy e2e cùng lúc với phiên khác.
5. Chạy mục 5 **trước khi sửa** để có baseline (lint đang có lỗi cũ).

## 3. Task 1: dời schema response về `dto/` (commit 1, chỉ cơ học)

Dời từ `src/modules/vocabulary/entities/vocabulary.entity.ts` sang `src/modules/vocabulary/dto/vocabulary.zod-dto.ts`, giữ nguyên nội dung và thứ tự field, đặt ngay trên schema `Res` dùng nó:

| Schema | Đặt trên |
|---|---|
| `VocabularyStatisticsSchema` | `VocabularyStatisticsResSchema` |
| `VocabularyMeaningDetailSchema`, rồi `VocabularyDetailSchema` | `VocabularyDetailResSchema` |
| `VocabularySearchHistoryItemSchema` | `VocabularySearchHistoryResSchema` |

- Ở lại entity: `WordTypeSchema`, `VocabularySchema`, `VocabularySearchItemSchema` (hai response cùng dùng), type `Vocabulary`.
- Sửa import trong dto: bỏ 3 tên đã dời, giữ `VocabularySchema` và `VocabularySearchItemSchema`.
- Xóa `isHiraganaText` và `HIRAGANA_TEXT_ERROR` trong entity (khai báo mà không dùng).
- **Giữ** `extendZodWithOpenApi(z)` và `patchNestJsSwagger()` trong entity (có side effect).

## 4. Task 2: gộp query phân trang (commit 2)

Thêm gần đầu `vocabulary.zod-dto.ts`:

```ts
const queryInt = z.string().transform((val) => parseInt(val, 10))

const pageQueryShape = (defaultPageSize: string) => ({
  currentPage: queryInt.optional().default('1'),
  pageSize: queryInt.optional().default(defaultPageSize)
})
```

| Schema | Viết lại | `pageSize` mặc định |
|---|---|---|
| `GetVocabularyListQuerySchema` | `z.object({ ...pageQueryShape('10'), search, levelN, lessonId, sortBy, sort }).strict()` | 10 |
| `VocabularySearchQuerySchema` | `z.object({ keyword, ...pageQueryShape('20') }).strict()` | 20 |
| `VocabularySearchHistoryQuerySchema` | `z.object(pageQueryShape('20')).strict()` | 20 |

- `levelN`, `lessonId` dùng `queryInt.optional()`.
- Giữ đúng thứ tự field: OpenAPI snapshot so dạng text.
- **Không** dùng `PaginationQuerySchema` của `@/shared/models/request.model`: nó có `coerce`, chặn số không dương, thêm `qs` và mặc định 15, tức là đổi contract.
- Giữ type và class DTO ngay dưới schema (`arch:dto`).

## 5. Kiểm tra (sau mỗi task)

```bash
npm run typecheck
npm run lint:check
npm run arch:deps
npm run arch:dto
npm test
npm run test:e2e -- --testMatch "**/test/**/*.e2e-spec.ts"
```

Đạt khi: typecheck 0; unit và e2e pass như baseline (lần ghi gần nhất: unit 201, e2e 241); lint không thêm lỗi/warning; `arch:deps` không tăng; snapshot và OpenAPI **không đổi**. Không dùng `UPDATE_OPENAPI=1` hay cập nhật snapshot: nếu lệch là code sai.

## 6. Commit và tích hợp

- BE cần người dùng duyệt **trước mỗi commit**: trình diff, kết quả check, message dự kiến rồi dừng.
- Message dự kiến:
  - `refactor: move vocabulary response schemas to dto/`
  - `refactor: share the page query fields in vocabulary DTOs`
- Được duyệt rồi mới merge `--no-ff` vào `dev` và push. Không merge `main`.
- Thêm một dòng vào tracker (mục 12 của `BACKEND_STANDARDIZATION_PLAN.md`).
- Dọn worktree: gỡ junction bằng `cmd /c rmdir` **trước** `git worktree remove`, nếu không có thể xóa mất `node_modules` của checkout chính.

## 7. Ngoài phạm vi (không sửa trong task này)

- Tách `vocabulary.zod-dto.ts` thành nhiều file: xem lại sau nếu vẫn khó đọc.
- Module khác có query phân trang lặp tương tự.
- `wordType: z.any()` trong `VocabularyMeaningDetailSchema`.
- Message tiếng Việt cứng trong schema (convention yêu cầu i18n key; đổi là đổi hành vi).
- `VocabularySchema` mang luật input nhưng cũng dùng để serialize response.
- **Lỗi nghi vấn, nên làm task riêng:** regex trong `isJapaneseText` viết ` 0-⩭F` không có cờ `u`, tạo ra một khoảng ký tự rất rộng. Đã thử: chuỗi `ư` được chấp nhận là tiếng Nhật.
