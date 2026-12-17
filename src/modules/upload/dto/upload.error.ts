import { UploadMessage } from '@/i18n/message-keys'
import {
  BadGatewayException,
  ServiceUnavailableException,
  UnprocessableEntityException
} from '@nestjs/common'

// A new instance per throw; `message` is translated from errorKey by
// ApiExceptionFilter (Accept-Language)

// No file, or an empty one
export class UploadFileRequiredException extends UnprocessableEntityException {
  constructor() {
    super({ message: UploadMessage.FILE_REQUIRED, errorKey: UploadMessage.FILE_REQUIRED })
  }
}

// A MIME type the route does not take, or one that does not match `type`
export class UploadFileTypeInvalidException extends UnprocessableEntityException {
  constructor() {
    super({
      message: UploadMessage.FILE_TYPE_INVALID,
      errorKey: UploadMessage.FILE_TYPE_INVALID
    })
  }
}

export class UploadFileTooLargeException extends UnprocessableEntityException {
  constructor() {
    super({
      message: UploadMessage.FILE_TOO_LARGE,
      errorKey: UploadMessage.FILE_TOO_LARGE
    })
  }
}

// The file storage (Cloudinary, or the local driver) failed
export class UploadStorageException extends BadGatewayException {
  constructor() {
    super({
      message: UploadMessage.STORAGE_FAILED,
      errorKey: UploadMessage.STORAGE_FAILED
    })
  }
}

// The storage driver cannot presign (STORAGE_DRIVER=local)
export class UploadPresignUnavailableException extends ServiceUnavailableException {
  constructor() {
    super({
      message: UploadMessage.PRESIGN_UNAVAILABLE,
      errorKey: UploadMessage.PRESIGN_UNAVAILABLE
    })
  }
}
