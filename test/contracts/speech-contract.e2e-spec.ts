import { AppModule } from '@/app.module'
import { INestApplication, VersioningType } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import { App } from 'supertest/types'
import { responseShape } from '../support/response-shape'
import { loginAsTestAdmin, TEST_USER_AGENT } from '../support/test-admin'

// Phase 7 Z2c-5b: the speech routes with the fake speech driver (no Google).
// The mobile app reads data.voices (voice picker) and data.audio/audioFormat
// (preview); nobody reads the message. Success and errors, errors in vi and en.
describe('Speech contract (e2e)', () => {
  let app: INestApplication<App>
  let token: string
  // a new text each run: the preview cache (5 min) must miss first
  const sampleText = `テスト${Date.now()}です。`
  // LINEAR16 needs at least one second of 16 kHz 16-bit audio
  const oneSecond = Buffer.alloc(16000 * 2, 1)

  const http = (lang = 'vi') =>
    request
      .agent(app.getHttpServer())
      .set('User-Agent', TEST_USER_AGENT)
      .set('Accept-Language', lang)
      .auth(token, { type: 'bearer' })
  const capture = (res: request.Response) => ({
    httpStatus: res.status,
    body: responseShape(res.body)
  })
  const both = async (send: (lang: string) => request.Test) => ({
    vi: capture(await send('vi')),
    en: capture(await send('en'))
  })
  const toText = (
    lang: string,
    audio: Buffer | null,
    fields: Record<string, string> = {}
  ) => {
    let req = http(lang).post('/speech/to-text')
    for (const [k, v] of Object.entries(fields)) req = req.field(k, v)
    return audio
      ? req.attach('audio', audio, { filename: 'a.wav', contentType: 'audio/wav' })
      : req
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    app.enableVersioning({ type: VersioningType.URI })
    await app.init()
    token = await loginAsTestAdmin(app, [
      { method: 'POST', path: '/speech/to-text' },
      { method: 'POST', path: '/speech/supported-languages' },
      { method: 'GET', path: '/speech/voices/ja-JP' },
      { method: 'POST', path: '/speech/preview-voice' }
    ])
  })

  afterAll(async () => {
    await app?.close()
  })

  it('to text, languages, voices, preview (then from the cache)', async () => {
    const preview = () =>
      http()
        .post('/speech/preview-voice')
        .send({ voiceName: 'ja-JP-Wavenet-A', sampleText })
    expect({
      toText: capture(await toText('vi', oneSecond)),
      // multipart sends numbers as text: '16000' used to fail the sample rate check (500)
      toTextWithRate: capture(
        await toText('vi', oneSecond, { sampleRateHertz: '16000' })
      ),
      languages: capture(await http().post('/speech/supported-languages')),
      voices: capture(await http().get('/speech/voices/ja-JP')),
      preview: capture(await preview()),
      previewCached: capture(await preview())
    }).toMatchSnapshot()
  })

  it('errors', async () => {
    expect({
      noAudio: await both((l) => toText(l, null)),
      tooShort: await both((l) => toText(l, Buffer.alloc(100, 1))),
      badEncoding: await both((l) => toText(l, oneSecond, { encoding: 'MP3' })),
      badLanguage: await both((l) => toText(l, oneSecond, { languageCode: 'xx-XX' }))
    }).toMatchSnapshot()
  })
})
