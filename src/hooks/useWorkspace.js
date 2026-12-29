import useRequestGate from './useRequestGate.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  deleteAnimation,
  listAnimations,
  updateAnimation,
  uploadAnimation,
} from '../api/animations.js'
import {
  deleteAvatar,
  listAvatars,
  updateAvatar,
  uploadAvatar,
} from '../api/avatars.js'
import {
  listAvatarConversations,
  listConversationMessages,
  sendAvatarChatMessage,
  streamAvatarChatMessage,
} from '../api/chat.js'
import {
  downloadSharedAssetFile,
  listSharedAnimationAssets,
  listSharedAvatarAssets,
} from '../api/library.js'
import {
  createLlmCredential,
  deleteLlmCredential,
  listLlmCredentials,
  listLlmProviders,
  listProviderModels,
  updateLlmCredential,
} from '../api/llmCredentials.js'
import {
  compressAvatarMemory,
  fetchAvatarMemory,
  fetchAvatarMemoryRevisions,
  resetAvatarMemory,
  updateAvatarMemory,
} from '../api/memory.js'
import {
  createAvatarPersona,
  deleteAvatarPersona,
  listAvatarPersonas,
  updateAvatarPersona,
} from '../api/personas.js'
import {
  addTtsVoiceLibraryVoice,
  createTtsCredential,
  deleteTtsCredential,
  listTtsCredentials,
  listTtsProviders,
  listTtsVoiceLibrary,
  listTtsVoices,
  streamAvatarTts,
  updateAvatarTtsSettings,
  updateTtsCredential,
} from '../api/tts.js'

const WORKSPACE_SELECTED_AVATAR_KEY = 'workspace.selectedAvatarId'

function buildSelectedAvatarStorageKey(user) {
  const userId = Number(user?.id)
  if (Number.isInteger(userId) && userId > 0) {
    return `${WORKSPACE_SELECTED_AVATAR_KEY}:${userId}`
  }

  const email = String(user?.email || '').trim().toLowerCase()
  if (email) {
    return `${WORKSPACE_SELECTED_AVATAR_KEY}:${email}`
  }

  return WORKSPACE_SELECTED_AVATAR_KEY
}

function upsertById(items, nextItem) {
  const index = items.findIndex((entry) => entry.id === nextItem.id)
  if (index === -1) {
    return [nextItem, ...items]
  }

  const nextItems = [...items]
  nextItems[index] = nextItem
  return nextItems
}

function removeById(items, id) {
  return items.filter((entry) => entry.id !== id)
}

function omitKey(record, key) {
  const next = { ...record }
  delete next[key]
  return next
}

function buildPersonaPayloadFromAvatar(avatar, llmCredentialId = null) {
  return {
    name: avatar?.name || 'Avatar',
    description: avatar?.backstory || '',
    personality: avatar?.personality || '',
    llmCredentialId,
    isPrimary: true,
  }
}

function readStoredSelectedAvatarId(user) {
  if (typeof window === 'undefined') return ''

  const scopedKey = buildSelectedAvatarStorageKey(user)

  return (
    window.localStorage.getItem(scopedKey)
    || window.localStorage.getItem(WORKSPACE_SELECTED_AVATAR_KEY)
    || ''
  )
}

export default function useWorkspace(token, user = null) {
  const [avatars, setAvatars] = useState([])
  const [animations, setAnimations] = useState([])
  const [sharedAvatars, setSharedAvatars] = useState([])
  const [sharedAnimations, setSharedAnimations] = useState([])
  const [providers, setProviders] = useState([])
  const [credentials, setCredentials] = useState([])
  const [ttsProviders, setTtsProviders] = useState([])
  const [ttsCredentials, setTtsCredentials] = useState([])
  const [ttsVoicesByCredential, setTtsVoicesByCredential] = useState({})
  const [providerModels, setProviderModels] = useState({})
  const [personasByAvatar, setPersonasByAvatar] = useState({})
  const [memoryByAvatar, setMemoryByAvatar] = useState({})
  const [memoryRevisionsByAvatar, setMemoryRevisionsByAvatar] = useState({})
  const [conversationsByAvatar, setConversationsByAvatar] = useState({})
  const [messagesByConversation, setMessagesByConversation] = useState({})
  const [isBootstrapping, setIsBootstrapping] = useState(Boolean(token))
  const [isModelsLoading, setIsModelsLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedAvatarId, setSelectedAvatarIdState] = useState(() => readStoredSelectedAvatarId(user))
  const selectedAvatarStorageKey = buildSelectedAvatarStorageKey(user)
  const runRequest = useRequestGate(token)
  const tokenRef = useRef(token)
  tokenRef.current = token
  const cacheRef = useRef({})
  cacheRef.current = { personasByAvatar, memoryByAvatar, memoryRevisionsByAvatar, conversationsByAvatar, messagesByConversation, ttsVoicesByCredential }

  const setSelectedAvatarId = useCallback((avatarId) => {
    const nextValue = avatarId ? String(avatarId) : ''
    setSelectedAvatarIdState(nextValue)

    if (typeof window !== 'undefined') {
      if (nextValue) {
        window.localStorage.setItem(selectedAvatarStorageKey, nextValue)
        if (selectedAvatarStorageKey !== WORKSPACE_SELECTED_AVATAR_KEY) {
          window.localStorage.removeItem(WORKSPACE_SELECTED_AVATAR_KEY)
        }
      } else {
        window.localStorage.removeItem(selectedAvatarStorageKey)
        if (selectedAvatarStorageKey === WORKSPACE_SELECTED_AVATAR_KEY) {
          window.localStorage.removeItem(WORKSPACE_SELECTED_AVATAR_KEY)
        }
      }
    }
  }, [selectedAvatarStorageKey])

  useEffect(() => {
    setSelectedAvatarIdState(readStoredSelectedAvatarId(user))
  }, [user, selectedAvatarStorageKey])

  const resetWorkspace = useCallback(() => {
    setAvatars([])
    setAnimations([])
    setSharedAvatars([])
    setSharedAnimations([])
    setProviders([])
    setCredentials([])
    setTtsProviders([])
    setTtsCredentials([])
    setTtsVoicesByCredential({})
    setProviderModels({})
    setPersonasByAvatar({})
    setMemoryByAvatar({})
    setMemoryRevisionsByAvatar({})
    setConversationsByAvatar({})
    setMessagesByConversation({})
    setError('')
    setIsBootstrapping(false)
    setIsModelsLoading(false)
    setSelectedAvatarIdState('')
  }, [])

  const refreshWorkspace = useCallback(async () => {
    if (!token) {
      resetWorkspace()
      return
    }

    setIsBootstrapping(true)
    setError('')

    try {
      const workspaceRequests = [
        { key: 'avatars', request: () => listAvatars(token) },
        { key: 'animations', request: () => listAnimations(token) },
        { key: 'shared avatars', request: () => listSharedAvatarAssets() },
        { key: 'shared animations', request: () => listSharedAnimationAssets() },
        { key: 'LLM providers', request: () => listLlmProviders(token) },
        { key: 'LLM credentials', request: () => listLlmCredentials(token) },
        { key: 'TTS providers', request: () => listTtsProviders(token) },
        { key: 'TTS credentials', request: () => listTtsCredentials(token) },
      ]

      await runRequest('bootstrap', () => Promise.allSettled(
        workspaceRequests.map(({ request }) => request()),
      ), (results) => {

        const [
          avatarsResult,
          animationsResult,
          sharedAvatarsResult,
          sharedAnimationsResult,
          providersResult,
          credentialsResult,
          ttsProvidersResult,
          ttsCredentialsResult,
        ] = results

        setAvatars(avatarsResult.status === 'fulfilled' && Array.isArray(avatarsResult.value) ? avatarsResult.value : [])
        setAnimations(animationsResult.status === 'fulfilled' && Array.isArray(animationsResult.value) ? animationsResult.value : [])
        setSharedAvatars(sharedAvatarsResult.status === 'fulfilled' && Array.isArray(sharedAvatarsResult.value) ? sharedAvatarsResult.value : [])
        setSharedAnimations(sharedAnimationsResult.status === 'fulfilled' && Array.isArray(sharedAnimationsResult.value) ? sharedAnimationsResult.value : [])
        setProviders(providersResult.status === 'fulfilled' && Array.isArray(providersResult.value) ? providersResult.value : [])
        setCredentials(credentialsResult.status === 'fulfilled' && Array.isArray(credentialsResult.value) ? credentialsResult.value : [])
        setTtsProviders(ttsProvidersResult.status === 'fulfilled' && Array.isArray(ttsProvidersResult.value) ? ttsProvidersResult.value : [])
        setTtsCredentials(ttsCredentialsResult.status === 'fulfilled' && Array.isArray(ttsCredentialsResult.value) ? ttsCredentialsResult.value : [])

        const failures = results
          .map((result, index) => ({ result, key: workspaceRequests[index].key }))
          .filter(({ result }) => result.status === 'rejected')
          .map(({ result, key }) => {
            const reason = result.reason
            const message = reason?.message || 'Unknown workspace error'
            return `${key}: ${message}`
          })

        if (failures.length > 0) {
          setError(`Some workspace data could not be loaded: ${failures[0]}`)
        }
      })
    } catch (nextError) {
      if (tokenRef.current === token) setError(nextError.message || 'Unable to load the workspace.')
    } finally {
      if (tokenRef.current === token) setIsBootstrapping(false)
    }
  }, [resetWorkspace, runRequest, token])

  useEffect(() => {
    refreshWorkspace()
  }, [refreshWorkspace])

  useEffect(() => {
    if (isBootstrapping) {
      return
    }

    if (avatars.length === 0) {
      if (selectedAvatarId) {
        setSelectedAvatarId('')
      }
      return
    }

    const hasSelectedAvatar = avatars.some((entry) => String(entry.id) === selectedAvatarId)
    if (!hasSelectedAvatar) {
      setSelectedAvatarId(String(avatars[0].id))
    }
  }, [avatars, isBootstrapping, selectedAvatarId, setSelectedAvatarId])

  const ensurePersonas = useCallback((avatarId, options = {}) => {
    if (!token || !avatarId) return Promise.resolve([])
    const cached = cacheRef.current.personasByAvatar[avatarId]
    if (!options.force && cached) return Promise.resolve(cached)
    return runRequest(`personas:${avatarId}`, async () => {
      const result = await listAvatarPersonas(token, avatarId)
      return Array.isArray(result) ? result : []
    }, (personas) => setPersonasByAvatar((current) => ({ ...current, [avatarId]: personas })))
  }, [runRequest, token])

  const ensureMemory = useCallback((avatarId, options = {}) => {
    if (!token || !avatarId) return Promise.resolve({ memory: null, revisions: [] })
    const memory = cacheRef.current.memoryByAvatar[avatarId]
    const revisions = cacheRef.current.memoryRevisionsByAvatar[avatarId]
    if (!options.force && memory && revisions) return Promise.resolve({ memory, revisions })
    return runRequest(`memory:${avatarId}`, async () => {
      const [memory, revisions] = await Promise.all([
        fetchAvatarMemory(token, avatarId),
        fetchAvatarMemoryRevisions(token, avatarId),
      ])
      return { memory, revisions: Array.isArray(revisions) ? revisions : [] }
    }, ({ memory, revisions }) => {
      setMemoryByAvatar((current) => ({ ...current, [avatarId]: memory }))
      setMemoryRevisionsByAvatar((current) => ({ ...current, [avatarId]: revisions }))
    })
  }, [runRequest, token])

  const ensureConversations = useCallback((avatarId, options = {}) => {
    if (!token || !avatarId) return Promise.resolve([])
    const cached = cacheRef.current.conversationsByAvatar[avatarId]
    if (!options.force && cached) return Promise.resolve(cached)
    return runRequest(`conversations:${avatarId}`, async () => {
      const result = await listAvatarConversations(token, avatarId)
      return Array.isArray(result) ? result : []
    }, (conversations) => setConversationsByAvatar((current) => ({ ...current, [avatarId]: conversations })))
  }, [runRequest, token])

  const ensureConversationMessages = useCallback((conversationId, options = {}) => {
    if (!token || !conversationId) return Promise.resolve([])
    const cached = cacheRef.current.messagesByConversation[conversationId]
    if (!options.force && cached) return Promise.resolve(cached)
    return runRequest(`messages:${conversationId}`, async () => {
      const result = await listConversationMessages(token, conversationId)
      return Array.isArray(result) ? result : []
    }, (messages) => setMessagesByConversation((current) => ({ ...current, [conversationId]: messages })))
  }, [runRequest, token])

  const saveAvatarUpload = useCallback(async (payload) => {
    const formData = new FormData()
    formData.append('file', payload.file)
    if (payload.name) formData.append('name', payload.name)
    if (payload.backstory) formData.append('backstory', payload.backstory)
    if (payload.personality) formData.append('personality', payload.personality)
    if (payload.presentationGender) formData.append('presentationGender', payload.presentationGender)

    const avatar = await uploadAvatar(token, formData)
    setAvatars((current) => upsertById(current, avatar))
    setSelectedAvatarId(avatar.id)
    return avatar
  }, [setSelectedAvatarId, token])

  const saveAvatarIdentity = useCallback(async (avatarId, payload) => {
    const {
      llmCredentialId = null,
      presentationGender,
      speechVoiceGender,
      speechLanguage,
      speechMode,
      ttsCredentialId,
      ttsVoiceId,
      ...avatarPayload
    } = payload

    void presentationGender
    void speechVoiceGender
    void speechLanguage
    void speechMode
    void ttsCredentialId
    void ttsVoiceId
    const avatar = await updateAvatar(token, avatarId, avatarPayload)
    setAvatars((current) => upsertById(current, avatar))

    const existingPersonas = await listAvatarPersonas(token, avatarId)
    const primaryPersona = existingPersonas.find((entry) => entry.isPrimary) || existingPersonas[0] || null
    const personaPayload = buildPersonaPayloadFromAvatar(
      avatar,
      llmCredentialId !== null && llmCredentialId !== undefined && llmCredentialId !== ''
        ? Number(llmCredentialId)
        : null,
    )

    const persona = primaryPersona
      ? await updateAvatarPersona(token, primaryPersona.id, personaPayload)
      : await createAvatarPersona(token, avatarId, personaPayload)

    const redundantPersonas = existingPersonas.filter((entry) => entry.id !== persona.id)
    if (redundantPersonas.length > 0) {
      await Promise.all(redundantPersonas.map((entry) => deleteAvatarPersona(token, entry.id)))
    }

    setPersonasByAvatar((current) => ({ ...current, [avatarId]: [persona] }))
    return { avatar, persona }
  }, [token])

  const saveAvatarFacing = useCallback(async (avatarId, defaultFacingYaw) => {
    const avatar = await updateAvatar(token, avatarId, { defaultFacingYaw })
    setAvatars((current) => upsertById(current, avatar))
    return avatar
  }, [token])

  const removeAvatar = useCallback(async (avatarId) => {
    await deleteAvatar(token, avatarId)
    setAvatars((current) => removeById(current, avatarId))
    if (String(avatarId) === selectedAvatarId) {
      setSelectedAvatarId('')
    }
    const removedConversationIds = (conversationsByAvatar[avatarId] || []).map((entry) => entry.id)

    setPersonasByAvatar((current) => omitKey(current, avatarId))
    setMemoryByAvatar((current) => omitKey(current, avatarId))
    setMemoryRevisionsByAvatar((current) => omitKey(current, avatarId))
    setConversationsByAvatar((current) => omitKey(current, avatarId))
    if (removedConversationIds.length > 0) {
      setMessagesByConversation((current) => {
        const next = { ...current }
        removedConversationIds.forEach((conversationId) => {
          delete next[conversationId]
        })
        return next
      })
    }
  }, [conversationsByAvatar, selectedAvatarId, setSelectedAvatarId, token])

  const saveAnimationUpload = useCallback(async (payload) => {
    const formData = new FormData()
    formData.append('file', payload.file)
    formData.append('kind', payload.kind)
    if (payload.avatarId) formData.append('avatarId', String(payload.avatarId))
    if (payload.name) formData.append('name', payload.name)
    if (payload.description) formData.append('description', payload.description)
    ;(payload.keywords || []).forEach((keyword) => formData.append('keywords[]', keyword))
    ;(payload.emotionTags || []).forEach((tag) => formData.append('emotionTags[]', tag))

    const animation = await uploadAnimation(token, formData)
    setAnimations((current) => upsertById(current, animation))
    return animation
  }, [token])

  const adoptSharedAvatar = useCallback(async (asset, overrides = {}) => {
    const file = await downloadSharedAssetFile(asset)
    return saveAvatarUpload({
      file,
      name: overrides.name || asset.label || asset.name,
      backstory: overrides.backstory ?? asset.backstory ?? asset.description ?? '',
      personality: overrides.personality ?? asset.personality ?? '',
      presentationGender: overrides.presentationGender ?? asset.presentationGender ?? '',
    })
  }, [saveAvatarUpload])

  const saveAnimationMetadata = useCallback(async (animationId, payload) => {
    const animation = await updateAnimation(token, animationId, payload)
    setAnimations((current) => upsertById(current, animation))
    return animation
  }, [token])

  const removeAnimation = useCallback(async (animationId) => {
    await deleteAnimation(token, animationId)
    setAnimations((current) => removeById(current, animationId))
  }, [token])

  const storeMemoryChange = useCallback(async (avatarId, request) => {
    const memory = await request
    const revisions = await fetchAvatarMemoryRevisions(token, avatarId)
    setMemoryByAvatar((current) => ({ ...current, [avatarId]: memory }))
    setMemoryRevisionsByAvatar((current) => ({ ...current, [avatarId]: Array.isArray(revisions) ? revisions : [] }))
    return memory
  }, [token])

  const saveMemory = useCallback((avatarId, payload) => (
    storeMemoryChange(avatarId, updateAvatarMemory(token, avatarId, payload))
  ), [storeMemoryChange, token])

  const resetMemory = useCallback((avatarId) => (
    storeMemoryChange(avatarId, resetAvatarMemory(token, avatarId))
  ), [storeMemoryChange, token])

  const compressMemory = useCallback((avatarId, payload) => (
    storeMemoryChange(avatarId, compressAvatarMemory(token, avatarId, payload))
  ), [storeMemoryChange, token])

  const loadProviderModelCatalog = useCallback(async (provider, options = {}) => {
    if (!token || !provider) {
      return []
    }

    setIsModelsLoading(true)
    try {
      const models = await listProviderModels(token, provider, options)
      const normalizedModels = Array.isArray(models) ? models : []

      setProviderModels((current) => ({
        ...current,
        [provider]: normalizedModels,
      }))

      return normalizedModels
    } finally {
      setIsModelsLoading(false)
    }
  }, [token])

  const saveCredential = useCallback(async (payload) => {
    const credential = payload.credentialId
      ? await updateLlmCredential(token, payload.credentialId, payload)
      : await createLlmCredential(token, payload)

    setCredentials((current) => upsertById(current, credential))
    return credential
  }, [token])

  const removeCredential = useCallback(async (credentialId) => {
    await deleteLlmCredential(token, credentialId)
    setCredentials((current) => removeById(current, credentialId))
  }, [token])

  const loadTtsVoiceCatalog = useCallback((credentialId, options = {}) => {
    if (!token || !credentialId) return Promise.resolve([])
    const cached = cacheRef.current.ttsVoicesByCredential[credentialId]
    if (!options.force && cached) return Promise.resolve(cached)
    return runRequest(`voices:${credentialId}`, async () => {
      const result = await listTtsVoices(token, credentialId)
      return Array.isArray(result) ? result : []
    }, (voices) => setTtsVoicesByCredential((current) => ({ ...current, [credentialId]: voices })))
  }, [runRequest, token])

  const searchTtsVoiceLibrary = useCallback((credentialId, query = {}) => {
    if (!token || !credentialId) {
      return Promise.resolve({ voices: [], nextPage: null })
    }

    return listTtsVoiceLibrary(token, credentialId, query)
  }, [token])

  const addVoiceLibraryVoice = useCallback(async (credentialId, payload) => {
    if (!token || !credentialId) {
      return null
    }

    const result = await addTtsVoiceLibraryVoice(token, credentialId, payload)
    await loadTtsVoiceCatalog(credentialId, { force: true })
    return result
  }, [loadTtsVoiceCatalog, token])

  const saveTtsConnection = useCallback(async (payload) => {
    const credential = payload.credentialId
      ? await updateTtsCredential(token, payload.credentialId, payload)
      : await createTtsCredential(token, payload)

    setTtsCredentials((current) => upsertById(current, credential))
    setTtsVoicesByCredential((current) => omitKey(current, credential.id))
    return credential
  }, [token])

  const removeTtsConnection = useCallback(async (credentialId) => {
    await deleteTtsCredential(token, credentialId)
    setTtsCredentials((current) => removeById(current, credentialId))
    setTtsVoicesByCredential((current) => omitKey(current, credentialId))
  }, [token])

  const saveAvatarTtsConfig = useCallback(async (avatarId, payload) => {
    const updatedConfig = await updateAvatarTtsSettings(token, avatarId, payload)
    setAvatars((current) => current.map((entry) => (
      entry.id !== avatarId
        ? entry
        : {
          ...entry,
          ...updatedConfig,
        }
    )))

    return updatedConfig
  }, [token])

  const previewAvatarTts = useCallback((avatarId, payload, options = {}) => (
    streamAvatarTts(token, avatarId, payload, options)
  ), [token])

  const storeChatResult = useCallback((avatarId, response) => {
    const { conversation, userMessage, assistantMessage } = response || {}
    if (!conversation || !userMessage || !assistantMessage) return
    setConversationsByAvatar((current) => ({
      ...current,
      [avatarId]: upsertById(current[avatarId] || [], conversation),
    }))
    setMessagesByConversation((current) => ({
      ...current,
      [conversation.id]: [...(current[conversation.id] || []), userMessage, assistantMessage],
    }))
  }, [])

  const sendChatMessage = useCallback(async (avatarId, payload) => {
    const response = await sendAvatarChatMessage(token, avatarId, payload)
    storeChatResult(avatarId, response)
    return response
  }, [storeChatResult, token])

  const streamChatMessage = useCallback(async (avatarId, payload, handlers = {}) => {
    let latestConversation = null

    const completion = await streamAvatarChatMessage(token, avatarId, payload, {
      ...handlers,
      onConversation: (event) => {
        latestConversation = event?.conversation || null
        handlers.onConversation?.(event)
      },
      onComplete: (event) => {
        storeChatResult(avatarId, event)
        handlers.onComplete?.(event)
      },
    })

    if (completion?.conversation) {
      latestConversation = completion.conversation
    }

    return completion || { conversation: latestConversation }
  }, [storeChatResult, token])

  const sharedAnimationGroups = useMemo(() => ({
    idle: sharedAnimations.filter((entry) => entry.kind === 'idle'),
    action: sharedAnimations.filter((entry) => entry.kind === 'action'),
    thinking: sharedAnimations.filter((entry) => entry.kind === 'thinking'),
    expression: sharedAnimations.filter((entry) => entry.kind === 'expression'),
  }), [sharedAnimations])

  return {
    avatars,
    selectedAvatarId,
    animations,
    sharedAvatars,
    sharedAnimations,
    sharedAnimationGroups,
    providers,
    credentials,
    ttsProviders,
    ttsCredentials,
    ttsVoicesByCredential,
    providerModels,
    personasByAvatar,
    memoryByAvatar,
    memoryRevisionsByAvatar,
    conversationsByAvatar,
    messagesByConversation,
    isBootstrapping,
    isModelsLoading,
    error,
    refreshWorkspace,
    setSelectedAvatarId,
    ensurePersonas,
    ensureMemory,
    ensureConversations,
    ensureConversationMessages,
    saveAvatarUpload,
    saveAvatarIdentity,
    saveAvatarFacing,
    removeAvatar,
    saveAnimationUpload,
    adoptSharedAvatar,
    saveAnimationMetadata,
    removeAnimation,
    saveMemory,
    resetMemory,
    compressMemory,
    loadProviderModelCatalog,
    saveCredential,
    removeCredential,
    loadTtsVoiceCatalog,
    searchTtsVoiceLibrary,
    addVoiceLibraryVoice,
    saveTtsConnection,
    removeTtsConnection,
    saveAvatarTtsConfig,
    previewAvatarTts,
    sendChatMessage,
    streamChatMessage,
  }
}
