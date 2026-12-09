import { ApiProperty } from '@nestjs/swagger'

export class KanjiSwaggerResponseDTO {
  @ApiProperty({ example: 1, description: 'ID' })
  id: number

  @ApiProperty({ example: '日', description: 'Ký tự Kanji' })
  character: string

  @ApiProperty({ example: 'kanji.sun.meaning', description: 'Key dịch nghĩa Kanji' })
  meaningKey: string

  @ApiProperty({ example: 8, description: 'Số nét viết' })
  strokeCount: number

  @ApiProperty({ example: 5, description: 'Cấp độ JLPT' })
  jlptLevel: number

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày tạo' })
  createdAt: Date

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày cập nhật' })
  updatedAt: Date
}

export class GetKanjiListQuerySwaggerDTO {
  @ApiProperty({ example: 1, description: 'Số trang hiện tại', required: false })
  currentPage?: number

  @ApiProperty({ example: 10, description: 'Số lượng Kanji mỗi trang', required: false })
  pageSize?: number

  @ApiProperty({ example: '日', description: 'Từ khóa tìm kiếm', required: false })
  search?: string

  @ApiProperty({ example: 5, description: 'Lọc theo cấp độ JLPT', required: false })
  jlptLevel?: number

  @ApiProperty({ example: 8, description: 'Lọc theo số nét vẽ', required: false })
  strokeCount?: number

  @ApiProperty({
    example: 1,
    description: 'ID của lesson để loại bỏ kanji đã có trong lesson đó',
    required: false,
    minimum: 1
  })
  lessonId?: number

  @ApiProperty({
    example: 'character',
    description:
      'Sắp xếp theo trường id, character, meaningKey, strokeCount, jlptLevel, createdAt, updatedAt',
    enum: [
      'id',
      'character',
      'meaningKey',
      'strokeCount',
      'jlptLevel',
      'createdAt',
      'updatedAt'
    ],
    required: false
  })
  sortBy?:
    | 'id'
    | 'character'
    | 'meaningKey'
    | 'strokeCount'
    | 'jlptLevel'
    | 'createdAt'
    | 'updatedAt'

  @ApiProperty({
    example: 'asc',
    description: 'Thứ tự sắp xếp asc, desc',
    enum: ['asc', 'desc'],
    required: false
  })
  sortOrder?: 'asc' | 'desc'
}

export class KanjiPaginationSwaggerDTO {
  @ApiProperty({ example: 1, description: 'Trang hiện tại' })
  current: number

  @ApiProperty({ example: 10, description: 'Số Kanji mỗi trang' })
  pageSize: number

  @ApiProperty({ example: 10, description: 'Tổng số trang' })
  totalPage: number

  @ApiProperty({ example: 100, description: 'Tổng số Kanji' })
  totalItem: number
}

export class KanjiListSwaggerResponseDTO {
  @ApiProperty({ example: 200, description: 'Mã trạng thái' })
  statusCode: number

  @ApiProperty({ description: 'Dữ liệu danh sách Kanji' })
  data: {
    results: KanjiSwaggerResponseDTO[]
    pagination: KanjiPaginationSwaggerDTO
  }

  @ApiProperty({ example: 'Lấy danh sách Kanji thành công', description: 'Thông báo' })
  message: string
}

// Import Kanji DTO
export class ImportKanjiSwaggerDTO {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'File Excel với các cột: kanji, mean, detail, kun, on'
  })
  file: any

  @ApiProperty({
    name: 'language',
    required: false,
    type: String,
    description: 'Ngôn ngữ của file (vi hoặc en). Mặc định: vi',
    enum: ['vi', 'en']
  })
  language: string
}

class KanjiWithMeaningsInfoSwaggerDTO {
  @ApiProperty({ example: 1, description: 'ID của Kanji' })
  id: number

  @ApiProperty({ example: '日', description: 'Ký tự Kanji' })
  character: string

  @ApiProperty({ example: 'kanji.sun.meaning', description: 'Key nghĩa chính' })
  meaningKey: string

  @ApiProperty({ example: 4, description: 'Số nét viết' })
  strokeCount: number | null

  @ApiProperty({ example: 5, description: 'Cấp độ JLPT' })
  jlptLevel: number | null

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày tạo' })
  createdAt: Date

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày cập nhật' })
  updatedAt: Date
}

class KanjiReadingWithMeaningsInfoSwaggerDTO {
  @ApiProperty({ example: 1, description: 'ID của cách đọc' })
  id: number

  @ApiProperty({ example: 1, description: 'ID của Kanji' })
  kanjiId: number

  @ApiProperty({ example: 'onyomi', description: 'Loại cách đọc' })
  readingType: string

  @ApiProperty({ example: 'にち', description: 'Cách đọc' })
  reading: string

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày tạo' })
  createdAt: Date

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày cập nhật' })
  updatedAt: Date
}

class KanjiMeaningInfoSwaggerDTO {
  @ApiProperty({
    example: 'kanji.1.meaning.1',
    description: 'Key nghĩa được tự động tạo'
  })
  meaningKey: string

  @ApiProperty({
    example: { vi: 'mặt trời', en: 'sun', ja: '太陽' },
    description: 'Translations cho nghĩa này theo ngôn ngữ',
    required: false
  })
  translations?: Record<string, string>
}

export class KanjiWithMeaningsResponseSwaggerDTO {
  @ApiProperty({
    type: KanjiWithMeaningsInfoSwaggerDTO,
    description: 'Thông tin Kanji đã tạo'
  })
  kanji: KanjiWithMeaningsInfoSwaggerDTO

  @ApiProperty({
    type: [KanjiReadingWithMeaningsInfoSwaggerDTO],
    description: 'Danh sách cách đọc đã tạo'
  })
  readings?: KanjiReadingWithMeaningsInfoSwaggerDTO[]

  @ApiProperty({
    type: [KanjiMeaningInfoSwaggerDTO],
    description: 'Danh sách nghĩa đã tạo'
  })
  meanings: KanjiMeaningInfoSwaggerDTO[]
}

class ReadingForUpdateSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của cách đọc (nếu có thì update, không có thì tạo mới)',
    required: false
  })
  id?: number

  @ApiProperty({
    example: 'onyomi',
    description: 'Loại cách đọc (onyomi, kunyomi, nanori, irregular)'
  })
  readingType: string

  @ApiProperty({ example: 'にち', description: 'Cách đọc cụ thể' })
  reading: string
}

class MeaningForKanjiUpdateSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của meaning (nếu có thì update, không có thì tạo mới)',
    required: false
  })
  id?: number

  @ApiProperty({
    example: 'kanji.day.meaning',
    description: 'Key dịch nghĩa (optional - sẽ tự động generate nếu không có)',
    required: false
  })
  meaningKey?: string

  @ApiProperty({
    example: { vi: 'rừng', en: 'forest', ja: '森' },
    description: 'Object chứa translations theo ngôn ngữ',
    required: false
  })
  translations?: Record<string, string>
}

export class UpdateKanjiWithMeaningsSwaggerDTO {
  // meaningKey removed - tự động generate từ ID

  @ApiProperty({ example: 12, description: 'Số nét viết', required: false })
  strokeCount?: number

  @ApiProperty({ example: 3, description: 'Cấp độ JLPT (N5-N1)', required: false })
  jlptLevel?: number

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Upload hình ảnh mới cho Kanji (optional)',
    required: false
  })
  image?: any

  @ApiProperty({
    type: [ReadingForUpdateSwaggerDTO],
    description: 'Danh sách cách đọc của Kanji (có id thì update, không có thì tạo mới)',
    required: false
  })
  readings?: ReadingForUpdateSwaggerDTO[]

  @ApiProperty({
    type: [MeaningForKanjiUpdateSwaggerDTO],
    description: 'Danh sách các nghĩa của Kanji (có id thì update, không có thì tạo mới)',
    required: false
  })
  meanings?: MeaningForKanjiUpdateSwaggerDTO[]
}

class KanjiInfoSwaggerDTO {
  @ApiProperty({ example: 1, description: 'ID của Kanji' })
  id: number

  @ApiProperty({ example: '森', description: 'Ký tự Kanji' })
  character: string

  @ApiProperty({
    example: 'kanji.forest.main.meaning',
    description: 'Key dịch nghĩa Kanji'
  })
  meaningKey: string

  @ApiProperty({ example: 12, description: 'Số nét viết' })
  strokeCount: number | null

  @ApiProperty({ example: 3, description: 'Cấp độ JLPT' })
  jlptLevel: number | null

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày tạo' })
  createdAt: Date

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày cập nhật' })
  updatedAt: Date
}

class KanjiReadingInfoSwaggerDTO {
  @ApiProperty({ example: 1, description: 'ID của cách đọc' })
  id: number

  @ApiProperty({ example: 1, description: 'ID của Kanji' })
  kanjiId: number

  @ApiProperty({ example: 'onyomi', description: 'Loại cách đọc' })
  readingType: string

  @ApiProperty({ example: 'しん', description: 'Cách đọc' })
  reading: string

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày tạo' })
  createdAt: Date

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', description: 'Ngày cập nhật' })
  updatedAt: Date
}

class MeaningResponseSwaggerDTO {
  @ApiProperty({ example: 1, description: 'ID của meaning', required: false })
  id?: number

  @ApiProperty({ example: 'kanji.forest.main.meaning', description: 'Key dịch nghĩa' })
  meaningKey: string

  @ApiProperty({
    example: { vi: 'rừng', en: 'forest', ja: '森' },
    description: 'Object chứa translations theo ngôn ngữ',
    required: false
  })
  translations?: Record<string, string>
}

export class UpdateKanjiWithMeaningsResponseSwaggerDTO {
  @ApiProperty({ type: KanjiInfoSwaggerDTO, description: 'Thông tin Kanji đã cập nhật' })
  kanji: KanjiInfoSwaggerDTO

  @ApiProperty({
    type: [KanjiReadingInfoSwaggerDTO],
    description: 'Danh sách cách đọc đã cập nhật/tạo mới',
    required: false
  })
  readings?: KanjiReadingInfoSwaggerDTO[]

  @ApiProperty({
    type: [MeaningResponseSwaggerDTO],
    description: 'Danh sách các nghĩa đã cập nhật/tạo mới',
    required: false
  })
  meanings?: MeaningResponseSwaggerDTO[]
}
