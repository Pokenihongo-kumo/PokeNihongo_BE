import { pickLabelFromComposite } from '@/common/utils/prase.utils'
import { TranslationHelperService } from '@/modules/translation/translation.helper.service'
import { TestReviewAnswer } from './dto/user-test-attempt.zod-dto'

// Text of the questions and review screens: translated question text, answer
// labels and the review's explained answers, shared by the questions builder
// and both reviews

export const normalizeLang = (languageCode: string) =>
  (languageCode || '').toLowerCase().split('-')[0] || 'vi'

type QuestionTextSource = { questionKey?: string | null; questionJp?: string | null }

// The question key, its `.meaning.1` and its `.question` form, each in the
// language then in vi; the Japanese text when none is translated
export async function questionText(
  translations: TranslationHelperService,
  qb: QuestionTextSource,
  lang: string
): Promise<string> {
  const key = qb.questionKey
  if (key) {
    const candidates = [
      key,
      key.endsWith('.meaning.1') ? key : `${key}.meaning.1`,
      key.endsWith('.question') ? key : `${key}.question`
    ]
    for (const candidate of candidates) {
      const text = await translateOr(translations, candidate, '', lang)
      if (text) return text
    }
  }
  return qb.questionJp || ''
}

// The key in the language, then in vi, then the fallback
export async function translateOr(
  translations: TranslationHelperService,
  key: string | null | undefined,
  fallback: string | null | undefined,
  lang: string
): Promise<string> {
  if (key) {
    const text =
      (await translations.getTranslation(key, lang)) ||
      (await translations.getTranslation(key, 'vi'))
    if (text) return text
  }
  return fallback || ''
}

// The label of a composite answer in the language, without a `jp:` prefix
export const answerLabel = (answerJp: string | null | undefined, lang: string) =>
  pickLabelFromComposite(answerJp || '', lang).replace(/^jp:\s*/, '')

// The quoted part of a label, or the label trimmed
const shortLabel = (text: string) => text.match(/"([^"]+)"/)?.[1]?.trim() ?? text.trim()

type AnswerSource = {
  id: number
  answerJp?: string | null
  answerKey?: string | null
  isCorrect?: boolean | null
}

// The answers of a reviewed question: the right one and a wrong pick carry a
// type and an explanation. stripJp drops a `jp:` prefix from the labels (the
// lesson review does, the test review does not)
export async function reviewAnswers(
  translations: TranslationHelperService,
  answers: AnswerSource[],
  selectedId: number | undefined,
  lang: string,
  stripJp: boolean
): Promise<{ isCorrect: boolean; answers: TestReviewAnswer[] }> {
  const correct = answers.find((a) => a.isCorrect)
  const isCorrect = Boolean(correct && selectedId && selectedId === correct.id)
  const result: TestReviewAnswer[] = []
  for (const a of answers) {
    const label = stripJp
      ? answerLabel(a.answerJp, lang)
      : pickLabelFromComposite(a.answerJp || '', lang)
    const entry: TestReviewAnswer = { id: a.id, answer: shortLabel(label) }
    const type =
      correct && a.id === correct.id
        ? 'correct_answer'
        : selectedId && a.id === selectedId && !isCorrect
          ? 'user_selected_incorrect'
          : undefined
    if (type) {
      entry.type = type
      entry.explantion = await translateOr(translations, a.answerKey, a.answerJp, lang)
    }
    result.push(entry)
  }
  return { isCorrect, answers: result }
}

// A test's name or description read in one language is a string; read in
// every language it is a list, of which the first is taken
export const oneLanguage = (
  text: string | { value: string; language: string }[] | null | undefined
): string | null => (typeof text === 'string' ? text : (text?.[0]?.value ?? null))
