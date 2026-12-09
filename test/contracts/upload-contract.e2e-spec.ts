import { AppModule } from '@/app.module'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import sharp from 'sharp'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT } from '../support/test-admin'

// Phase 7 Z2c-5c: the upload routes with STORAGE_DRIVER=local (no Cloudinary).
// The web admin posts /upload/file (pokemon image), the mobile app posts
// /upload/image (avatar) and reads data.url. Success and errors, in vi and en.
// The local driver cannot presign, so generate-upload-url has no success case here.
describe('Upload contract (e2e)', () => {
  let app: INestApplication<App>
  let token: string
  let png: Buffer
  const mp3 = Buffer.from('ID3fake-audio-bytes')

  const http = (lang = 'vi', auth = true) => {
    const agent = request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
    return auth ? agent.auth(token, { type: 'bearer' }) : agent
  }
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })
  const both = async (send: (lang: string) => request.Test) => ({
    vi: capture(await send('vi')),
    en: capture(await send('en'))
  })
  const presign = (lang: string, body: Record<string, unknown>) =>
    http(lang, false)
      .post('/upload/generate-upload-url')
      .send({
        fileName: 'a.png',
        fileType: 'image',
        folderName: 'contract',
        mimeType: 'image/png',
        fileSize: 1000,
        ...body
      })

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    token = await loginAsTestAdmin(app, [
      { method: 'POST', path: '/upload' },
      { method: 'POST', path: '/upload/image' },
      { method: 'POST', path: '/upload/vocabulary/image' },
      { method: 'POST', path: '/upload/vocabulary/audio' },
      { method: 'POST', path: '/upload/vocabulary/files' }
    ])
    png = await sharp({
      create: { width: 4, height: 4, channels: 3, background: '#f00' }
    })
      .png()
      .toBuffer()
  })

  afterAll(async () => {
    await app?.close()
  })

  it('every route on success', async () => {
    const image = (path: string, field: string, lang = 'vi') =>
      http(lang)
        .post(path)
        .attach(field, png, { filename: 'a.png', contentType: 'image/png' })
    expect({
      // local driver: presign is unavailable (503 inside)
      presignLocalDriver: capture(await presign('vi', {})),
      upload: capture(await image('/upload', 'file')),
      image: capture(
        await image('/upload/image', 'image').field('folderName', 'contract')
      ),
      file: capture(
        await http('vi', false)
          .post('/upload/file')
          .field('folderName', 'contract')
          .field('type', 'image')
          .attach('file', png, { filename: 'a.png', contentType: 'image/png' })
      ),
      fileEn: capture(
        await http('en', false)
          .post('/upload/file')
          .field('folderName', 'contract')
          .field('type', 'audio')
          .attach('file', mp3, { filename: 'a.mp3', contentType: 'audio/mpeg' })
      ),
      vocabularyImage: capture(await image('/upload/vocabulary/image', 'image')),
      vocabularyAudio: capture(
        await http()
          .post('/upload/vocabulary/audio')
          .attach('audio', mp3, { filename: 'a.mp3', contentType: 'audio/mpeg' })
      ),
      vocabularyFiles: capture(
        await http()
          .post('/upload/vocabulary/files')
          .attach('files', png, { filename: 'a.png', contentType: 'image/png' })
          .attach('files', mp3, { filename: 'a.mp3', contentType: 'audio/mpeg' })
      )
    }).toMatchSnapshot()
  })

  it('presign errors', async () => {
    expect({
      typeMismatch: await both((l) => presign(l, { mimeType: 'audio/mpeg' })),
      tooLarge: await both((l) => presign(l, { fileSize: 6 * 1024 * 1024 })),
      badFolder: await both((l) => presign(l, { folderName: 'a b' }))
    }).toMatchSnapshot()
  })

  it('missing files and fields, wrong types', async () => {
    expect({
      uploadNoFile: await both((l) => http(l).post('/upload').field('x', '1')),
      imageNoFile: await both((l) =>
        http(l).post('/upload/image').field('folderName', 'contract')
      ),
      imageNoFolder: await both((l) =>
        http(l)
          .post('/upload/image')
          .attach('image', png, { filename: 'a.png', contentType: 'image/png' })
      ),
      imageNotAnImage: await both((l) =>
        http(l)
          .post('/upload/image')
          .field('folderName', 'contract')
          .attach('image', mp3, { filename: 'a.mp3', contentType: 'audio/mpeg' })
      ),
      fileNoFile: await both((l) =>
        http(l, false).post('/upload/file').field('folderName', 'contract')
      ),
      fileTypeMismatch: await both((l) =>
        http(l, false)
          .post('/upload/file')
          .field('folderName', 'contract')
          .field('type', 'audio')
          .attach('file', png, { filename: 'a.png', contentType: 'image/png' })
      ),
      fileBadFolder: await both((l) =>
        http(l, false)
          .post('/upload/file')
          .field('folderName', 'a b')
          .attach('file', png, { filename: 'a.png', contentType: 'image/png' })
      ),
      vocabularyImageNoFile: await both((l) =>
        http(l).post('/upload/vocabulary/image').field('x', '1')
      ),
      vocabularyFilesNone: await both((l) =>
        http(l).post('/upload/vocabulary/files').field('oldImageUrl', 'old')
      ),
      noToken: await both((l) =>
        http(l, false)
          .post('/upload/image')
          .field('folderName', 'contract')
          .attach('image', png, { filename: 'a.png', contentType: 'image/png' })
      )
    }).toMatchSnapshot()
  })
})
