const SPEECH_LANGUAGE_FALLBACK = 'en-US'

const LANGUAGE_PROFILES = [
  {
    code: 'en',
    locale: 'en-US',
    words: ['the', 'and', 'you', 'your', 'with', 'this', 'that', 'what', 'have', 'are', 'can', 'please'],
    chars: [],
  },
  {
    code: 'fr',
    locale: 'fr-FR',
    words: ['bonjour', 'merci', 'avec', 'pour', 'vous', 'nous', 'dans', 'est', 'une', 'des', 'que', 'qui'],
    chars: ['é', 'è', 'ê', 'à', 'ç', 'ù', 'ô', 'œ'],
  },
  {
    code: 'es',
    locale: 'es-ES',
    words: ['hola', 'gracias', 'para', 'con', 'como', 'está', 'estoy', 'una', 'que', 'por', 'tengo', 'quiero'],
    chars: ['ñ', 'á', 'í', 'ó', 'ú', '¿', '¡'],
  },
  {
    code: 'de',
    locale: 'de-DE',
    words: ['hallo', 'danke', 'und', 'mit', 'nicht', 'ich', 'eine', 'der', 'die', 'das', 'ist', 'bitte'],
    chars: ['ä', 'ö', 'ü', 'ß'],
  },
  {
    code: 'it',
    locale: 'it-IT',
    words: ['ciao', 'grazie', 'come', 'per', 'con', 'sono', 'una', 'che', 'non', 'vorrei', 'voglio', 'della'],
    chars: ['à', 'è', 'ì', 'ò', 'ù'],
  },
]

export function detectLanguageLocale(...samples) {
  const text = samples
    .map((sample) => String(sample || '').trim().toLowerCase())
    .filter(Boolean)
    .join(' ')

  if (!text) {
    return SPEECH_LANGUAGE_FALLBACK
  }

  const scores = LANGUAGE_PROFILES.map((profile) => {
    let score = 0

    for (const word of profile.words) {
      const pattern = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'giu')
      const matches = text.match(pattern)
      if (matches) {
        score += matches.length * 2
      }
    }

    for (const char of profile.chars) {
      const matches = text.split(char).length - 1
      if (matches > 0) {
        score += matches * 3
      }
    }

    return {
      locale: profile.locale,
      score,
    }
  })

  scores.sort((left, right) => right.score - left.score)

  return scores[0]?.score > 0 ? scores[0].locale : SPEECH_LANGUAGE_FALLBACK
}

export function pickSpeechVoice(speechSynthesis, locale) {
  const voices = speechSynthesis?.getVoices?.() || []
  if (voices.length === 0) {
    return null
  }

  const normalizedLocale = String(locale || SPEECH_LANGUAGE_FALLBACK).toLowerCase()
  const languageCode = normalizedLocale.split('-')[0]

  return (
    voices.find((voice) => String(voice.lang || '').toLowerCase() === normalizedLocale) ||
    voices.find((voice) => String(voice.lang || '').toLowerCase().startsWith(`${languageCode}-`)) ||
    voices.find((voice) => String(voice.lang || '').toLowerCase() === languageCode) ||
    voices.find((voice) => voice.default) ||
    voices[0] ||
    null
  )
}

function inferVoiceGender(voice) {
  const hintText = `${voice?.name || ''} ${voice?.voiceURI || ''}`.toLowerCase()
  const femaleHints = ['female', 'woman', 'girl', 'ava', 'aria', 'emma', 'jenny', 'joanna', 'samantha', 'victoria', 'karen', 'zira']
  const maleHints = ['male', 'man', 'boy', 'david', 'daniel', 'george', 'james', 'matthew', 'michael', 'thomas', 'alex', 'fred', 'ralph']

  const femaleScore = femaleHints.filter((hint) => hintText.includes(hint)).length
  const maleScore = maleHints.filter((hint) => hintText.includes(hint)).length

  if (femaleScore === maleScore) {
    return null
  }

  return femaleScore > maleScore ? 'female' : 'male'
}

export function pickSpeechVoiceWithPreference(speechSynthesis, locale, preferredGender) {
  const voices = speechSynthesis?.getVoices?.() || []
  if (voices.length === 0) {
    return null
  }

  const normalizedLocale = String(locale || SPEECH_LANGUAGE_FALLBACK).toLowerCase()
  const languageCode = normalizedLocale.split('-')[0]
  const localeVoices = voices.filter((voice) => {
    const voiceLocale = String(voice.lang || '').toLowerCase()
    return voiceLocale === normalizedLocale || voiceLocale.startsWith(`${languageCode}-`) || voiceLocale === languageCode
  })

  const candidateVoices = localeVoices.length > 0 ? localeVoices : voices
  const genderVoices = preferredGender
    ? candidateVoices.filter((voice) => inferVoiceGender(voice) === preferredGender)
    : []

  return genderVoices[0] || candidateVoices[0] || null
}
