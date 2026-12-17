import { ENTITY_MESSAGE } from '@/i18n/message-keys'
import { ConflictException } from '@nestjs/common'

export class GeminiConfigAlreadyExistsException extends ConflictException {
  constructor() {
    super({
      message: ENTITY_MESSAGE.ALREADY_EXISTS,
      errorKey: ENTITY_MESSAGE.ALREADY_EXISTS
    })
  }
}

// The service already uses this prompt (serviceType + geminiConfigId is unique);
// was a hard-coded Vietnamese 400
export class GeminiServiceConfigAlreadyExistsException extends ConflictException {
  constructor() {
    super({
      message: ENTITY_MESSAGE.ALREADY_EXISTS,
      errorKey: ENTITY_MESSAGE.ALREADY_EXISTS
    })
  }
}
