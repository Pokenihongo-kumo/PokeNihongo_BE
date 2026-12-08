import { SpeechMessage } from '@/i18n/message-keys'
import { BadGatewayException, UnprocessableEntityException } from '@nestjs/common'

// A new instance per throw; `message` is translated from errorKey by
// ApiExceptionFilter (Accept-Language)

export class SpeechAudioRequiredException extends UnprocessableEntityException {
  constructor() {
    super({
      message: SpeechMessage.AUDIO_REQUIRED,
      errorKey: SpeechMessage.AUDIO_REQUIRED
    })
  }
}

// Empty, over 10 MB, or (LINEAR16) under one second
export class SpeechAudioInvalidException extends UnprocessableEntityException {
  constructor() {
    super({ message: SpeechMessage.AUDIO_INVALID, errorKey: SpeechMessage.AUDIO_INVALID })
  }
}

export class SpeechNoResultException extends UnprocessableEntityException {
  constructor() {
    super({
      message: SpeechMessage.NO_SPEECH_RESULTS,
      errorKey: SpeechMessage.NO_SPEECH_RESULTS
    })
  }
}

// The speech provider (Google, or the fake driver in tests) failed
export class SpeechProviderException extends BadGatewayException {
  constructor() {
    super({
      message: SpeechMessage.PROVIDER_FAILED,
      errorKey: SpeechMessage.PROVIDER_FAILED
    })
  }
}

// Thrown by SpeechToTextService. Still an Error with the old message (kaiwa
// and speaking read it as before); `reason` lets the HTTP route answer 422 or 502
export class SpeechRecognitionError extends Error {
  constructor(
    message: string,
    readonly reason: 'no-result' | 'failed'
  ) {
    super(message)
    this.name = 'SpeechRecognitionError'
  }
}
