import { ServiceUnavailableException } from '@nestjs/common'
import {
  FileStorage,
  PutFileInput
} from '@/infrastructure/integrations/storage/file-storage.port'
import {
  UploadFileRequiredException,
  UploadFileTooLargeException,
  UploadFileTypeInvalidException,
  UploadPresignUnavailableException,
  UploadStorageException
} from './dto/upload.error'
import { UploadService } from './upload.service'

// Integration-ports plan I3: the upload variants share one storing path. These
// pin what each one hands to storage (folder, resource kind, timeout, tags),
// the answer it gives and its errors, as they were with Cloudinary inline.
describe('UploadService on the FileStorage port', () => {
  const file = (mimetype: string, buffer = Buffer.from('data')) =>
    ({
      originalname: 'f.bin',
      mimetype,
      buffer,
      size: buffer.length
    }) as Express.Multer.File

  function setup(
    put?: (input: PutFileInput) => Promise<{ url: string; publicId: string }>
  ) {
    const calls: PutFileInput[] = []
    const storage = {
      put: jest.fn(async (input: PutFileInput) => {
        calls.push(input)
        return put ? put(input) : { url: 'https://files/x.bin', publicId: 'id-x' }
      }),
      delete: jest.fn(async () => undefined),
      publicIdFromUrl: jest.fn(() => 'id-x'),
      presign: jest.fn(() => ({ uploadUrl: 'u', fileUrl: 'f', signature: 's' }))
    }
    const service = new UploadService(storage as unknown as FileStorage)
    // no real image decoding in a unit test
    jest.spyOn(service, 'resizeImage').mockImplementation(async (f) => f.buffer)
    return { service, storage, calls }
  }
  const options = ({ folder, resourceType, timeoutMs, tags }: PutFileInput) => ({
    folder,
    resourceType,
    timeoutMs,
    tags
  })

  it('uploadFile: image/audio/other kinds, 60s, the same answer', async () => {
    const { service, calls } = setup()
    await expect(service.uploadFile(file('image/png'), 'avatars')).resolves.toEqual({
      url: 'https://files/x.bin',
      publicId: 'id-x'
    })
    await service.uploadFile(file('audio/mpeg'))
    await service.uploadFile(file('application/pdf'))
    expect(calls.map(options)).toEqual([
      { folder: 'avatars', resourceType: 'image', timeoutMs: 60000, tags: undefined },
      { folder: 'uploads', resourceType: 'video', timeoutMs: 60000, tags: undefined },
      { folder: 'uploads', resourceType: 'raw', timeoutMs: 60000, tags: undefined }
    ])
  })

  it('uploadFile: no file is a 422, a storage failure a 502', async () => {
    const { service } = setup(async () => Promise.reject(new Error('provider down')))
    await expect(service.uploadFile(file('image/png'))).rejects.toBeInstanceOf(
      UploadStorageException
    )
    await expect(
      service.uploadFile(undefined as unknown as Express.Multer.File)
    ).rejects.toBeInstanceOf(UploadFileRequiredException)
  })

  it('uploadFileByType: folder by kind, tags, longer timeouts for audio/video', async () => {
    const { service, calls } = setup()
    const res = await service.uploadFileByType(file('video/mp4'), 'pokemon')
    await service.uploadFileByType(file('audio/mpeg'), 'pokemon')
    await service.uploadFileByType(file('text/csv'), 'pokemon')
    await service.uploadFileByType(file('image/png'), 'pokemon', 'cover')
    expect(res).toEqual({ url: 'https://files/x.bin', publicId: 'id-x' })
    expect(calls.map(options)).toEqual([
      {
        folder: 'pokemon/videos',
        resourceType: 'video',
        timeoutMs: 180000,
        tags: ['videos', 'pokemon']
      },
      {
        folder: 'pokemon/audio',
        resourceType: 'video',
        timeoutMs: 120000,
        tags: ['audio', 'pokemon']
      },
      {
        folder: 'pokemon/documents',
        resourceType: 'raw',
        timeoutMs: 60000,
        tags: ['documents', 'pokemon']
      },
      {
        folder: 'pokemon/cover',
        resourceType: 'image',
        timeoutMs: 60000,
        tags: ['cover', 'pokemon']
      }
    ])
    const failing = setup(async () => Promise.reject(new Error('down')))
    await expect(
      failing.service.uploadFileByType(file('text/csv'))
    ).rejects.toBeInstanceOf(UploadStorageException)
  })

  it('vocabulary image/audio: their folders, the old file deleted first, kind checks', async () => {
    const { service, storage, calls } = setup()
    await expect(
      service.uploadVocabularyImage(file('image/png'), 'old-img')
    ).resolves.toBe('https://files/x.bin')
    await service.uploadVocabularyAudio(file('audio/mpeg'), 'old-audio')
    expect(calls.map(options)).toEqual([
      {
        folder: 'vocabulary/images',
        resourceType: 'image',
        timeoutMs: 60000,
        tags: undefined
      },
      {
        folder: 'vocabulary/audio',
        resourceType: 'video',
        timeoutMs: 120000,
        tags: undefined
      }
    ])
    expect(storage.delete.mock.calls).toEqual([['old-img'], ['old-audio']])

    await expect(
      service.uploadVocabularyImage(file('audio/mpeg'))
    ).rejects.toBeInstanceOf(UploadFileTypeInvalidException)
    await expect(service.uploadVocabularyAudio(file('image/png'))).rejects.toBeInstanceOf(
      UploadFileTypeInvalidException
    )
    await expect(
      service.uploadVocabularyImage(file('image/png', Buffer.alloc(0)))
    ).rejects.toBeInstanceOf(UploadFileRequiredException)
    await expect(service.uploadVocabularyFiles()).resolves.toEqual({})
  })

  it('a failed delete of the old file does not stop the upload', async () => {
    const { service, storage } = setup()
    storage.delete.mockRejectedValueOnce(new Error('Invalid URL format'))
    await expect(service.uploadVocabularyAudio(file('audio/mpeg'), 'bad')).resolves.toBe(
      'https://files/x.bin'
    )
  })

  it('uploadOfType: the type must match the file, within its size limit', async () => {
    const { service, calls } = setup()
    await service.uploadOfType(file('image/png'), 'pokemon', 'image')
    expect(calls[0].folder).toBe('pokemon/images')
    await expect(
      service.uploadOfType(file('image/png'), 'pokemon', 'audio')
    ).rejects.toBeInstanceOf(UploadFileTypeInvalidException)
    await expect(
      service.uploadOfType(file('image/png', Buffer.alloc(6 * 1024 * 1024)), 'p', 'image')
    ).rejects.toBeInstanceOf(UploadFileTooLargeException)
    await expect(service.uploadOfType(undefined, 'p', 'image')).rejects.toBeInstanceOf(
      UploadFileRequiredException
    )
  })

  it('generateUploadUrl: type and size checks; a driver that cannot presign is a 503', async () => {
    const body = {
      fileName: 'a.png',
      fileType: 'image' as const,
      folderName: 'f',
      mimeType: 'image/png',
      fileSize: 10
    }
    const { service, storage } = setup()
    await expect(service.generateUploadUrl(body)).resolves.toMatchObject({
      uploadUrl: 'u',
      fileUrl: 'f'
    })
    await expect(
      service.generateUploadUrl({ ...body, mimeType: 'audio/mpeg' })
    ).rejects.toBeInstanceOf(UploadFileTypeInvalidException)
    await expect(
      service.generateUploadUrl({ ...body, fileSize: 6 * 1024 * 1024 })
    ).rejects.toBeInstanceOf(UploadFileTooLargeException)
    storage.presign.mockImplementationOnce(() => {
      throw new ServiceUnavailableException('no')
    })
    await expect(service.generateUploadUrl(body)).rejects.toBeInstanceOf(
      UploadPresignUnavailableException
    )
  })
})
