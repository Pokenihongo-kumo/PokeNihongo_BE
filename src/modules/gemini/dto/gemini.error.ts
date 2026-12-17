import { GeminiMessage } from '@/i18n/message-keys'
import {
  BadGatewayException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException
} from '@nestjs/common'

// A new instance per throw; `message` is translated from errorKey by
// ApiExceptionFilter (Accept-Language)

export class RecommendationNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: GeminiMessage.RECOMMENDATION_NOT_FOUND,
      errorKey: GeminiMessage.RECOMMENDATION_NOT_FOUND
    })
  }
}

// No PERSONALIZED_RECOMMENDATIONS prompt with a data policy is set up
// (admin AI pages); was a 400 carrying the internal error text
export class RecommendationsNotConfiguredException extends ServiceUnavailableException {
  constructor() {
    super({
      message: GeminiMessage.RECOMMENDATIONS_NOT_CONFIGURED,
      errorKey: GeminiMessage.RECOMMENDATIONS_NOT_CONFIGURED
    })
  }
}

// The model (or the fake driver) failed or answered nothing usable
export class RecommendationsFailedException extends BadGatewayException {
  constructor() {
    super({
      message: GeminiMessage.RECOMMENDATIONS_FAILED,
      errorKey: GeminiMessage.RECOMMENDATIONS_FAILED
    })
  }
}

// The srs route needs the PERSONALIZED_RECOMMENDATIONS subscription feature
export class RecommendationsPremiumRequiredException extends ForbiddenException {
  constructor() {
    super({
      message: GeminiMessage.PREMIUM_REQUIRED,
      errorKey: GeminiMessage.PREMIUM_REQUIRED
    })
  }
}

export class PronunciationAudioRequiredException extends UnprocessableEntityException {
  constructor() {
    super({
      message: GeminiMessage.AUDIO_REQUIRED,
      errorKey: GeminiMessage.AUDIO_REQUIRED
    })
  }
}

// A MIME type the app does not record (rejected by multer's fileFilter)
export class PronunciationAudioInvalidException extends UnprocessableEntityException {
  constructor() {
    super({ message: GeminiMessage.AUDIO_INVALID, errorKey: GeminiMessage.AUDIO_INVALID })
  }
}

export class PronunciationFailedException extends BadGatewayException {
  constructor() {
    super({
      message: GeminiMessage.PRONUNCIATION_FAILED,
      errorKey: GeminiMessage.PRONUNCIATION_FAILED
    })
  }
}
