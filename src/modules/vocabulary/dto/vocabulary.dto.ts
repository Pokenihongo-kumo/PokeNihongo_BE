import { ApiProperty } from '@nestjs/swagger'
import { VocabularySortField, VocabularySortOrder } from '@/common/enum/enum'

export class WordTypeResponseSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của loại từ'
  })
  id: number

  @ApiProperty({
    example: 'word_type.noun',
    description: 'Key để dịch tên loại từ'
  })
  nameKey: string

  @ApiProperty({
    example: 'Danh từ',
    description: 'Tên loại từ đã được dịch',
    nullable: true
  })
  name?: string
}

export class VocabularyResponseSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của từ vựng'
  })
  id: number

  @ApiProperty({
    example: 'こんにちは',
    description: 'Từ tiếng Nhật'
  })
  wordJp: string

  @ApiProperty({
    example: 'konnichiwa',
    description: 'Cách đọc từ tiếng Nhật (romaji)'
  })
  reading: string

  @ApiProperty({
    example: 'https://example.com/images/konnichiwa.jpg',
    description: 'URL hình ảnh minh họa từ vựng',
    nullable: true
  })
  imageUrl?: string

  @ApiProperty({
    example: 'https://example.com/audio/konnichiwa.mp3',
    description: 'URL âm thanh phát âm từ vựng',
    nullable: true
  })
  audioUrl?: string

  @ApiProperty({
    example: 5,
    description: 'Cấp độ JLPT (1-5)',
    nullable: true
  })
  levelN?: number

  @ApiProperty({
    type: WordTypeResponseSwaggerDTO,
    description: 'Thông tin loại từ',
    nullable: true
  })
  wordType?: WordTypeResponseSwaggerDTO

  @ApiProperty({
    example: 1,
    description: 'ID người tạo',
    nullable: true
  })
  createdById?: number

  @ApiProperty({
    example: '2025-01-01T10:00:00.000Z',
    description: 'Thời gian tạo'
  })
  createdAt: Date

  @ApiProperty({
    example: '2025-01-01T10:00:00.000Z',
    description: 'Thời gian cập nhật'
  })
  updatedAt: Date
}

export class VocabularyPaginationSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'Trang hiện tại'
  })
  current: number

  @ApiProperty({
    example: 10,
    description: 'Số lượng từ vựng mỗi trang'
  })
  pageSize: number

  @ApiProperty({
    example: 10,
    description: 'Tổng số trang'
  })
  totalPage: number

  @ApiProperty({
    example: 100,
    description: 'Tổng số từ vựng'
  })
  totalItem: number
}

export class VocabularyListResponseSwaggerDTO {
  @ApiProperty({
    example: 200,
    description: 'Mã trạng thái'
  })
  statusCode: number

  @ApiProperty({
    description: 'Dữ liệu danh sách từ vựng'
  })
  data: {
    results: VocabularyResponseSwaggerDTO[]
    pagination: VocabularyPaginationSwaggerDTO
  }

  @ApiProperty({
    example: 'Lấy danh sách từ vựng thành công',
    description: 'Thông báo'
  })
  message: string
}

export class VocabularyStatisticsSwaggerDTO {
  @ApiProperty({
    example: 100,
    description: 'Tổng số từ vựng'
  })
  totalVocabulary: number

  @ApiProperty({
    example: 50,
    description: 'Tổng số Kanji'
  })
  totalKanji: number

  @ApiProperty({
    example: 20,
    description: 'Số từ vựng cấp độ N5'
  })
  vocabularyN5: number

  @ApiProperty({
    example: 25,
    description: 'Số từ vựng cấp độ N4'
  })
  vocabularyN4: number

  @ApiProperty({
    example: 30,
    description: 'Số từ vựng cấp độ N3'
  })
  vocabularyN3: number

  @ApiProperty({
    example: 15,
    description: 'Số từ vựng cấp độ N2'
  })
  vocabularyN2: number

  @ApiProperty({
    example: 10,
    description: 'Số từ vựng cấp độ N1'
  })
  vocabularyN1: number
}

export class VocabularyStatisticsResponseSwaggerDTO {
  @ApiProperty({
    type: VocabularyStatisticsSwaggerDTO,
    description: 'Thống kê từ vựng'
  })
  data: VocabularyStatisticsSwaggerDTO
}

//Get
export class GetVocabularyListQuerySwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'Số trang hiện tại',
    required: false,
    default: 1,
    minimum: 1
  })
  currentPage?: number

  @ApiProperty({
    example: 10,
    description: 'Số lượng từ vựng mỗi trang',
    required: false,
    default: 10,
    minimum: 1,
    maximum: 100
  })
  pageSize?: number

  @ApiProperty({
    example: 'こん',
    description: 'Từ khóa tìm kiếm (có thể tìm theo từ tiếng Nhật hoặc cách đọc)',
    required: false,
    maxLength: 100
  })
  search?: string

  @ApiProperty({
    example: 5,
    description: 'Lọc theo cấp độ JLPT (1-5, trong đó 5 là N5, 4 là N4, ..., 1 là N1)',
    required: false,
    minimum: 1,
    maximum: 5
  })
  levelN?: number

  @ApiProperty({
    example: 1,
    description: 'ID của lesson để loại bỏ vocabulary đã có trong lesson đó',
    required: false,
    minimum: 1
  })
  lessonId?: number

  @ApiProperty({
    enum: VocabularySortField,
    example: VocabularySortField.CREATED_AT,
    description: 'Field để sắp xếp theo createdAt, updatedAt, id, levelN',
    required: false
  })
  sortBy?: VocabularySortField

  @ApiProperty({
    enum: VocabularySortOrder,
    example: VocabularySortOrder.DESC,
    description: 'Sắp xếp theo thứ tự tăng dần (asc) hoặc giảm dần (desc)',
    required: false
  })
  sort?: VocabularySortOrder
}

export class UpdateVocabularyMultipartSwaggerDTO {
  @ApiProperty({
    example: '日本語',
    description:
      'Từ tiếng Nhật (CHỈ chứa Hiragana, Katakana, hoặc Kanji - không cho phép số hoặc ký tự Latin)',
    required: false,
    minLength: 1,
    maxLength: 500
  })
  wordJp?: string

  @ApiProperty({
    example: 'にほんご',
    description:
      'Cách đọc của từ tiếng Nhật (Hiragana - chỉ chứa ký tự Hiragana và dấu câu cơ bản)',
    required: false,
    minLength: 1,
    maxLength: 500
  })
  reading?: string

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'Hình ảnh minh họa từ vựng (jpg, png, gif) - tối đa 5MB',
    required: false
  })
  imageUrl?: Express.Multer.File

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'File âm thanh của từ vựng (mp3, wav, ogg) - tối đa 10MB',
    required: false
  })
  audioUrl?: Express.Multer.File
}

// Import DTOs
export class ImportVocabularyXlsxSwaggerDTO {
  @ApiProperty({
    type: 'array',
    items: {
      type: 'string',
      format: 'binary'
    },
    description:
      'Danh sách file Excel với các cột: word, phonetic, mean (tối thiểu 1 file)',
    minItems: 1
  })
  files: any[]
}

export class ImportVocabularyTxtSwaggerDTO {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description:
      'TXT có các cột: Category\tword\treading\tmeaning\texample_jp\texample_vi'
  })
  file: any
}

// Search DTOs
export class VocabularySearchItemSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của từ vựng'
  })
  id: number

  @ApiProperty({
    example: 'こんにちは',
    description: 'Từ tiếng Nhật'
  })
  wordJp: string

  @ApiProperty({
    example: 'konnichiwa',
    description: 'Cách đọc từ tiếng Nhật (romaji)'
  })
  reading: string

  @ApiProperty({
    example: 'Xin chào',
    description: 'Nghĩa của từ (theo ngôn ngữ header)'
  })
  meaning: string
}

export class VocabularySearchPaginationSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'Trang hiện tại'
  })
  current: number

  @ApiProperty({
    example: 20,
    description: 'Số lượng kết quả mỗi trang'
  })
  pageSize: number

  @ApiProperty({
    example: 5,
    description: 'Tổng số trang'
  })
  totalPage: number

  @ApiProperty({
    example: 100,
    description: 'Tổng số kết quả'
  })
  totalItem: number
}

export class VocabularySearchResponseSwaggerDTO {
  @ApiProperty({
    type: [VocabularySearchItemSwaggerDTO],
    description: 'Danh sách kết quả tìm kiếm'
  })
  results: VocabularySearchItemSwaggerDTO[]

  @ApiProperty({
    type: VocabularySearchPaginationSwaggerDTO,
    description: 'Thông tin phân trang'
  })
  pagination: VocabularySearchPaginationSwaggerDTO
}

export class VocabularySearchQuerySwaggerDTO {
  @ApiProperty({
    example: 'こんにちは',
    description: 'Từ khóa tìm kiếm (tiếng Nhật, romaji, hoặc tiếng Việt)',
    required: true
  })
  keyword: string

  @ApiProperty({
    example: '1',
    description: 'Trang hiện tại',
    required: false,
    default: '1'
  })
  currentPage?: string

  @ApiProperty({
    example: '20',
    description: 'Số lượng kết quả mỗi trang',
    required: false,
    default: '20'
  })
  pageSize?: string
}

// Detail DTOs
export class VocabularyMeaningDetailSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của meaning'
  })
  id: number

  @ApiProperty({
    example: 'Ngang qua; crossways; chéo chữ thập; về bên cạnh; phương nằm ngang',
    description: 'Nghĩa của từ (theo ngôn ngữ header)'
  })
  meaning: string

  @ApiProperty({
    example: 'ちょっと横になる',
    description: 'Câu ví dụ tiếng Nhật',
    nullable: true
  })
  exampleSentenceJp: string | null

  @ApiProperty({
    example: 'Tôi sẽ nằm xuống một chút',
    description: 'Câu ví dụ đã dịch (theo ngôn ngữ header)',
    nullable: true
  })
  exampleSentence: string | null

  @ApiProperty({
    description: 'Loại từ',
    nullable: true,
    required: false
  })
  wordType?: any
}

export class VocabularyDetailSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của từ vựng'
  })
  id: number

  @ApiProperty({
    example: '横に',
    description: 'Từ tiếng Nhật'
  })
  wordJp: string

  @ApiProperty({
    example: 'よこに',
    description: 'Cách đọc từ tiếng Nhật (romaji)'
  })
  reading: string

  @ApiProperty({
    example: 'https://example.com/audio/yokoni.mp3',
    description: 'URL âm thanh phát âm từ vựng',
    nullable: true
  })
  audioUrl: string | null

  @ApiProperty({
    example: 'https://example.com/images/yokoni.jpg',
    description: 'URL hình ảnh minh họa từ vựng',
    nullable: true
  })
  imageUrl: string | null

  @ApiProperty({
    example: 5,
    description: 'Cấp độ JLPT (1-5)',
    nullable: true
  })
  levelN: number | null

  @ApiProperty({
    example: 'Trạng từ',
    description: 'Loại từ (theo ngôn ngữ header, đã được dịch)',
    nullable: true
  })
  wordType: string | null

  @ApiProperty({
    example: 'NAM TÍNH',
    description:
      'Nghĩa Hán Việt của các Kanji trong từ vựng (gộp thành một chuỗi, cách nhau bằng dấu cách)'
  })
  kanjiMeaning: string

  @ApiProperty({
    type: [VocabularyMeaningDetailSwaggerDTO],
    description: 'Danh sách nghĩa của từ'
  })
  meanings: VocabularyMeaningDetailSwaggerDTO[]

  @ApiProperty({
    type: [VocabularySearchItemSwaggerDTO],
    description: 'Các từ vựng liên quan (chứa wordJp này)'
  })
  relatedWords: VocabularySearchItemSwaggerDTO[]
}

export class VocabularyDetailResponseSwaggerDTO {
  @ApiProperty({
    type: VocabularyDetailSwaggerDTO,
    description: 'Thông tin chi tiết từ vựng'
  })
  data: VocabularyDetailSwaggerDTO

  @ApiProperty({
    example: 200,
    description: 'Mã trạng thái HTTP'
  })
  statusCode: number

  @ApiProperty({
    example: 'Lấy thông tin từ vựng thành công',
    description: 'Thông báo'
  })
  message: string
}

// Search History DTOs
export class VocabularySearchHistoryItemSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của lịch sử tìm kiếm'
  })
  id: number

  @ApiProperty({
    example: '横に',
    description: 'Từ khóa tìm kiếm'
  })
  searchKeyword: string

  @ApiProperty({
    type: VocabularySearchItemSwaggerDTO,
    description: 'Thông tin từ vựng (nếu có)',
    nullable: true
  })
  vocabulary: VocabularySearchItemSwaggerDTO | null

  @ApiProperty({
    example: '2025-01-01T10:00:00.000Z',
    description: 'Thời gian tìm kiếm'
  })
  createdAt: Date
}

export class VocabularySearchHistoryResponseSwaggerDTO {
  @ApiProperty({
    type: [VocabularySearchHistoryItemSwaggerDTO],
    description: 'Danh sách lịch sử tìm kiếm'
  })
  results: VocabularySearchHistoryItemSwaggerDTO[]

  @ApiProperty({
    type: VocabularySearchPaginationSwaggerDTO,
    description: 'Thông tin phân trang'
  })
  pagination: VocabularySearchPaginationSwaggerDTO
}

export class VocabularySearchHistoryQuerySwaggerDTO {
  @ApiProperty({
    example: '1',
    description: 'Trang hiện tại',
    required: false,
    default: '1'
  })
  currentPage?: string

  @ApiProperty({
    example: '20',
    description: 'Số lượng kết quả mỗi trang',
    required: false,
    default: '20'
  })
  pageSize?: string
}

export class AddMeaningSwaggerDTO {
  @ApiProperty({
    example: 1,
    description: 'ID của từ vựng cần thêm nghĩa'
  })
  vocabularyId: number

  @ApiProperty({
    example: 1,
    description: 'ID của loại từ (noun, verb, adjective, etc.)',
    required: false
  })
  wordTypeId?: number

  @ApiProperty({
    example: 'これは例文です。',
    description: 'Câu ví dụ tiếng Nhật',
    required: false
  })
  exampleSentenceJp?: string
}

export class TranslationItemSwaggerDTO {
  @ApiProperty({
    example: 'vi',
    description: 'Mã ngôn ngữ (ISO 639-1)',
    enum: ['vi', 'en']
  })
  language_code: string

  @ApiProperty({
    example: 'Tiếng Nhật',
    description: 'Nội dung dịch'
  })
  value: string
}

export class ExampleTranslationItemSwaggerDTO {
  @ApiProperty({
    example: 'vi',
    description: 'Mã ngôn ngữ (ISO 639-1)',
    enum: ['vi', 'en']
  })
  language_code: string

  @ApiProperty({
    example: 'Tôi đang học tiếng Nhật.',
    description: 'Câu dịch'
  })
  sentence: string
}

export class ExampleTranslationSwaggerDTO {
  @ApiProperty({
    example: '私は日本語を勉強しています。',
    description: 'Câu gốc tiếng Nhật'
  })
  original_sentence: string

  @ApiProperty({
    type: [ExampleTranslationItemSwaggerDTO],
    description: 'Danh sách bản dịch theo ngôn ngữ (vi, en)',
    example: [
      { language_code: 'vi', sentence: 'Tôi đang học tiếng Nhật.' },
      { language_code: 'en', sentence: 'I am studying Japanese.' }
    ]
  })
  translations: ExampleTranslationItemSwaggerDTO[]
}

export class TranslationsSwaggerDTO {
  @ApiProperty({
    type: [TranslationItemSwaggerDTO],
    description: 'Danh sách nghĩa theo ngôn ngữ'
  })
  meaning: TranslationItemSwaggerDTO[]

  @ApiProperty({
    type: [ExampleTranslationSwaggerDTO],
    description: 'Danh sách ví dụ theo ngôn ngữ',
    required: false
  })
  examples?: ExampleTranslationSwaggerDTO[]
}

// Swagger DTO for multipart/form-data with file uploads
export class CreateVocabularyFullMultipartSwaggerDTO {
  @ApiProperty({
    example: '日本語',
    description: 'Từ tiếng Nhật'
  })
  word_jp: string

  @ApiProperty({
    example: 'にほんご',
    description: 'Cách đọc (Hiragana)'
  })
  reading: string

  @ApiProperty({
    example: '5',
    description: 'Cấp độ JLPT (N5-N1)',
    required: false
  })
  level_n?: string

  @ApiProperty({
    example: '1',
    description:
      'ID loại từ: 1=noun, 2=pronoun, 3=particle, 4=adverb, 5=conjunction, 6=interjection, 7=numeral, 8=counter, 9=prefix, 10=suffix, 11=i_adjective, 12=na_adjective, 13=no_adjective, 14=verb_ichidan, 15=verb_godan, 16=verb_irregular, 17=verb_suru, 18=verb_kuru, 19-31=verb_forms, 32=onomatopoeia, 33=mimetic_word, 34=honorific, 35=humble, 36=polite, 37=casual',
    required: false,
    enum: [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
      '22',
      '23',
      '24',
      '25',
      '26',
      '27',
      '28',
      '29',
      '30',
      '31',
      '32',
      '33',
      '34',
      '35',
      '36',
      '37'
    ]
  })
  word_type_id?: string

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'File âm thanh (audio)',
    required: false
  })
  audioFile?: Express.Multer.File

  @ApiProperty({
    type: 'string',
    format: 'binary',
    description: 'File hình ảnh (image)',
    required: false
  })
  imageFile?: Express.Multer.File

  @ApiProperty({
    oneOf: [
      {
        type: 'string',
        example:
          '{"meaning":[{"language_code":"vi","value":"Tiếng Nhật"},{"language_code":"en","value":"Japanese language"}],"examples":[{"original_sentence":"私は日本語を勉強しています","translations":[{"language_code":"vi","sentence":"Tôi đang học tiếng Nhật"},{"language_code":"en","sentence":"I am studying Japanese"}]}]}'
      },
      { type: 'object', $ref: '#/components/schemas/TranslationsSwaggerDTO' }
    ],
    description: 'Các bản dịch nghĩa và ví dụ (có thể là JSON string hoặc object)'
  })
  translations: string | TranslationsSwaggerDTO
}

// Response DTOs for the redesigned structure
export class VocabularyDataSwaggerDTO {
  @ApiProperty({
    example: 6,
    description: 'ID của từ vựng'
  })
  id: number

  @ApiProperty({
    example: '日本語',
    description: 'Từ tiếng Nhật'
  })
  wordJp: string

  @ApiProperty({
    example: 'にほんご',
    description: 'Cách đọc (Hiragana)'
  })
  reading: string

  @ApiProperty({
    example: 5,
    description: 'Cấp độ JLPT (N5-N1)',
    required: false
  })
  levelN?: number

  @ApiProperty({
    example: 1,
    description: 'ID loại từ',
    required: false
  })
  wordTypeId?: number

  @ApiProperty({
    example: 1,
    description: 'ID người tạo',
    required: false
  })
  createdById?: number

  @ApiProperty({
    example:
      'https://res.cloudinary.com/dodtzdovx/image/upload/v1759606962/vocabulary/images/file_ghkhw2.webp',
    description: 'URL hình ảnh (có thể là null)',
    required: false,
    nullable: true
  })
  imageUrl?: string | null

  @ApiProperty({
    example:
      'https://res.cloudinary.com/dodtzdovx/video/upload/v1759606961/vocabulary/audio/file_yco4a0.mp3',
    description: 'URL âm thanh (có thể là null)',
    required: false,
    nullable: true
  })
  audioUrl?: string | null

  @ApiProperty({
    example: '2025-10-04T19:42:43.416Z',
    description: 'Thời gian tạo'
  })
  createdAt: Date

  @ApiProperty({
    example: '2025-10-04T19:42:43.416Z',
    description: 'Thời gian cập nhật'
  })
  updatedAt: Date
}

export class MeaningDataSwaggerDTO {
  @ApiProperty({
    example: 4,
    description: 'ID của meaning'
  })
  id: number

  @ApiProperty({
    type: [TranslationItemSwaggerDTO],
    description: 'Danh sách nghĩa theo ngôn ngữ'
  })
  translations: TranslationItemSwaggerDTO[]

  @ApiProperty({
    type: [ExampleTranslationSwaggerDTO],
    description: 'Danh sách ví dụ theo ngôn ngữ',
    required: false
  })
  examples?: ExampleTranslationSwaggerDTO[]
}

export class CreateVocabularyFullDataSwaggerDTO {
  @ApiProperty({
    type: VocabularyDataSwaggerDTO,
    description: 'Thông tin từ vựng'
  })
  vocabulary: VocabularyDataSwaggerDTO

  @ApiProperty({
    type: MeaningDataSwaggerDTO,
    description: 'Thông tin nghĩa và bản dịch'
  })
  meaning: MeaningDataSwaggerDTO

  @ApiProperty({
    example: 4,
    description: 'Số lượng translations đã tạo'
  })
  translationsCreated: number

  @ApiProperty({
    example: true,
    description: 'Có phải từ vựng mới tạo hay không'
  })
  isNew: boolean
}

export class CreateVocabularyFullResponseSwaggerDTO {
  @ApiProperty({
    type: CreateVocabularyFullDataSwaggerDTO,
    description: 'Dữ liệu response'
  })
  data: CreateVocabularyFullDataSwaggerDTO

  @ApiProperty({
    example: 'Tạo từ vựng thành công',
    description: 'Thông báo kết quả'
  })
  message: string
}
