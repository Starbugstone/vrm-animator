# VRM Animator Dev Log

This file is the live project recap and the current end-goal reference for VRM Animator.

Current stable-state note: the app now has a solid baseline with authenticated avatar and animation libraries, backend-owned chat and memory, provider-backed text conversation, streamed cues, browser and backend-managed speech paths, and an explicit per-avatar text-only mode that skips audio playback entirely.

Latest implementation note: the frontend shell has now been reshaped around the new Stitch redesign drop. `Control Center` and `Workspace` now use a stronger shared visual system, the viewer now has a three-part workspace layout with left chat rail, center stage, right control rail, and a dock that can jump into Manage sections, and Manage now exposes the redesigned section map with richer summaries and quick status tiles. The new `Procedural` surface from Stitch is still a placeholder, but the `Hologram` path is no longer just planned UI: Workspace can now open a dedicated PIXELXL-style projection tab in a new window, that tab renders a four-view pepper's-ghost prism cross layout for the current avatar, and a small BroadcastChannel transport now keeps the projection page synchronized with the live viewer's loaded avatar, idle motion, camera framing, and runtime movement/expression cues. The projection tab itself has now been tightened for real prism use too: it mirrors the main viewer's currently active base and overlay motions through live runtime snapshots instead of only replaying selected assets, every panel is vertically inverted for screen-down prism placement, the layout is now centered around the projection dot instead of stretching each panel to the full screen grid so left and right views stay calibrated to the prism center, and the panel-specific camera yaw is now reapplied after each panel avatar load so the four projections reliably stay as front, left, right, and back views instead of collapsing into the same camera angle. The projection renderer now also has its own avatar-only mode, so the desktop-style base, neon rings, fog, and vertical light beam are removed from the hologram export path while the normal viewer keeps them. A small center alignment dot is rendered to help position the prism. Workspace now also exposes a dedicated fullscreen hologram launch button, opens that popup against the available screen area, and asks the projection tab to enter browser fullscreen with an in-tab fallback button when the remote fullscreen request is blocked. The projection tab also now includes a discreet touch-sized red exit button in the top-right that exits fullscreen and closes or falls back to the normal workspace view, plus a power-user `Rotate 90°` control that cycles the whole four-view cross through quarter turns and remembers that projection-orientation preference locally for later launches. The Control Center hologram screen now reflects that partial-live state and exposes the launch action while still keeping future calibration cards visible. Backend diagnostics still use Symfony Monolog, and the shared OpenAI-compatible provider layer tolerates more reasoning-era completion shapes such as `output_text` while logging sanitized payload details when a provider returns reasoning without visible assistant text. On the frontend, avatar presence is still coordinated by a real reducer-driven state machine with `idle`, `thinking`, `responding`, and `speaking` phases. That state machine drives when the avatar enters the high-priority user-message thinking state, when it leaves thinking as visible reply text or speech begins, and when it fully settles back to idle after speech finishes. The base motion layer also keeps a small priority queue so explicit reply gestures, injected conversational motions, and user-message thinking clips hand off more cleanly instead of cutting each other off mid-action. The repo documentation also includes a dedicated README section for the shipped ElevenLabs BYOK TTS path, covering credential encryption, avatar-level voice routing, required API permissions, browser-speech fallback behavior, and the new avatar-level no-voice mode. The workspace now also restores the last selected avatar as a per-user default when the user comes back, instead of losing that choice during the initial empty-state bootstrap or on logout. Chat routing has also been corrected so when a saved LLM credential changes its default model, the next turn uses that updated credential model immediately instead of staying pinned to stale `conversation.model` metadata from an older turn. The MiniMax static catalog has also been refreshed again from the official docs: as of March 18, 2026, MiniMax now lists `MiniMax-M2.7` and `MiniMax-M2.7-highspeed`, so those entries now lead the backend MiniMax model picker while the older M2.5 and M2.1 entries remain available as legacy options. The ElevenLabs TTS provider catalog and Manage dropdown have also been refreshed to match the current public Text to Speech model lineup more closely, with Flash v2.5 kept as the default and older Turbo-specific wording removed. The voice catalog path now also uses ElevenLabs' paginated voice search API instead of a single legacy listing response, and the Manage picker now separates available voices from the public Voice Library in dedicated tabs while keeping avatar-matched sex/language filters active and exposing direct sample playback for library voices before import. The static LLM model catalogs have had a broader reality-check pass against current official provider docs, removing stale entries like older GLM and MiniMax legacy ids, refreshing DeepSeek mode descriptions, and correcting GLM context budgets used by memory diagnostics. The GLM catalog now also exposes `glm-5.1` as the lead recommended option, with the same lowercase model id used by BigModel's standard chat completions API and its GLM Coding Plan endpoint. Memory compression has also been hardened into a more production-grade flow: unchanged or worse rewrites are now rejected instead of silently creating low-value revisions, GLM compression keeps reasoning enabled on the first pass for precision and only retries with thinking disabled after an empty visible answer, the Manage notice now reflects the actual compression outcome, and the memory panel now shows a dedicated last-run result summary with before/after compacted token estimates. Avatar records now also persist a `defaultFacingYaw`, and the Manage profile preview can save the current rotated T-pose view as the avatar's default starting direction so user-owned models that import sideways can reliably face the camera in both Manage and Viewer. The chat cue parser has also been hardened against raw roleplay formatting that some providers still emit: stage directions such as `*smiles*`, `**laughs**`, long descriptive actions like `*giggles uncontrollably, her tiny wings fluttering so fast they are just a blur*`, legacy cue bundles like `[emotion=playful | anim:Dance Twirl | delay:1.2s]`, and ElevenLabs-style speech actions like `[laughing]` are now removed from visible chat text, converted into avatar cues when they match the allowed asset/emotion set, and exposed as a dedicated speech-only text variant so ElevenLabs can still receive compact vocal actions like `[giggles]` without leaking them into the transcript. That speech-only text is now also persisted with each assistant message so the text-only chat mode can show those annotations in the saved transcript after refresh, while still skipping both ElevenLabs and browser speech calls. Prompt-history summaries now also use the current colon cue syntax instead of the older equals form, which reduces the chance of the model copying stale cue formatting back into live replies. Short emphasis markers such as `*say*` are still preserved in the visible reply. Viewer debugging is also much stronger now: the right sidebar keeps a recent per-turn LLM debug log showing the exact prompt message payload sent upstream, including injected memory, plus the raw completion text before cue parsing, and the left rail, stage, and right rail now scroll independently on desktop so long side-panel inspections no longer push the avatar out of view. The ElevenLabs voice picker language matching is also stricter now: available voices react immediately to avatar language changes even when the upstream catalog labels a voice with plain names like `French` or `English` instead of ISO codes such as `fr` or `en`.

Shared animation housekeeping has also been corrected: `Thankful.vrma` now lives in the default action set instead of the `thinking/` folder, and the shared animation catalog now points at that new location.

Shared asset refreshing is also stricter now: default avatars and animations carry a backend-derived asset version, shared-file downloads are fetched with cache bypassing, and the viewer folds that version into animation cache keys so replacing a shipped VRMA on disk no longer keeps replaying an older in-memory clip.

The default VRMA library has also expanded substantially, and the shared catalog now reflects the new root-level action set plus the added `idle/Arm Stretching.vrma` idle clip so the viewer can expose the reorganized library cleanly.

Viewer idle fallback is also explicit now: when no stored idle selection is valid, the viewer prefers `idle/idle_main.vrma` as the default idle instead of whichever idle clip sorts first in the shared list.

It is based on the repository history, the current codebase, the existing roadmap in `AGENTS.md`, and the active task list in `TODO.md`. It is not a full meeting log; it is the best code-backed summary of what has happened so far and what the project is driving toward.

## Project End Goal

The real goal of VRM Animator is to transform a 3D avatar, attached to one or more LLMs, into a believable conversational character that can chat with a user naturally.

The product direction also needs to stay user-first. The core software product should be easy to use, explicit, and understandable to ordinary users rather than designed only for technical hobbyists.

The intended progression is:

1. Start with text-based discussion.
2. Make the avatar feel responsive, lifelike, and consistent through animation, memory, and personality.
3. Evolve that text interaction into full speech with speaking and listening.
4. Eventually drive a physical desktop-sized hologram setup through dedicated hardware output.

This means the primary product goal is not just "a viewer with chat." It is a personality-driven avatar system where the 3D character feels alive, remembers the user, reacts appropriately, and can be powered by one or multiple LLMs depending on the experience being built.

The hologram hardware path is a final destination, not the immediate milestone. Before hardware matters, the avatar itself needs to become convincing.
Power users may eventually buy or build their own hologram units, but the core code and product being shipped should stand on their own without requiring that hardware path.

Launch also needs a practical starter experience, not just a flexible system. The product should ship with two curated default avatars, one male-presenting and one female-presenting, that are ready to use as soon as the user connects valid LLM credentials.

Because the intended audience is not purely technical, the app also needs a guided setup experience that explains avatar selection, configuration, and first chat in plain language instead of assuming users already understand the stack.

## What Has Happened So Far

### 1. Base viewer foundation landed

The project started as a frontend-first VRM viewer. The first working milestone was loading a VRM model into a Three.js scene and rendering a usable hologram-style viewer in the browser.

This phase established:

- the Vite + React frontend
- the initial `useHologramViewer` path
- the canvas-based avatar display
- the first iteration of camera and viewer controls

### 2. VRMA animation playback became real

After the base viewer worked, the project moved from static avatars to motion playback using real `.vrma` files.

That brought in:

- support for actual VRMA clips instead of placeholder behavior
- idle loops
- animation transitions
- blinking support
- smoother visual state changes in the viewer

At that point the project was no longer just a model loader; it became an avatar animator.

### 3. Shared demo content was added

To make the viewer usable without user uploads, shared example assets were added to the repository:

- default VRM avatars in `default_vrm/`
- default body animations in `default_vrma/`
- idle motion clips in `default_vrma/idle/`
- dedicated thinking motion drop zone in `default_vrma/thinking/`
- expression and mouth overlays in `expressions_vrma/`

This created the first practical out-of-the-box experience: pick an avatar, pick a motion, and see it animate.

### 4. Expression overlays and emotion scaffolding were introduced

The next milestone added facial and mouth-driven overlays, plus the first emotion-oriented animation planning.

That phase established:

- facial-only VRMA overlays
- mouth movement tests
- emotion-tagged expression catalogs
- the current split between body actions, idle states, and expression overlays

This was the bridge from simple playback toward LLM-driven reactions.

### 5. The backend became the authority

The project then shifted from a mostly frontend experiment into a real application with persistence and ownership rules.

The Symfony backend now provides:

- JWT auth with register and login
- refresh token rotation
- Google sign-in exchange to backend-issued JWT
- authenticated current-user access via `/api/me`
- private avatar ownership rules
- private animation ownership rules
- storage for uploaded assets
- backend-served shared asset catalogs

This was the structural turning point of the project.

### 6. Private asset creation and management now work

The current repo already supports the core creation flow you mentioned: users can create avatars and build a personal asset library.

Implemented today:

- upload private `.vrm` and `.glb` avatar files
- upload private `.vrma` animation files
- persist avatar records with identity fields
- persist animation records with metadata
- adopt shared default avatars into a personal library
- manage those assets from the frontend

This is the main reason the project now feels "sort of working": avatar creation, asset selection, and viewer playback are connected end to end.

### 7. Avatar identity and memory were added

The backend and frontend now support a more complete avatar definition than just a file on disk.

Current avatar-related persistence includes:

- avatar name
- backstory
- personality
- system prompt
- a primary persona record behind the avatar
- per-user, per-avatar `memory.md` content
- memory revision history

This means the project has already moved into persistent character-state territory.

### 8. LLM configuration and chat pipeline were added

The backend already contains the first real LLM integration layer rather than just a future placeholder.

What exists now:

- provider catalog endpoints
- OpenRouter, OpenAI, Gemini, DeepSeek, MiniMax, and GLM provider support
- encrypted per-user credential storage
- default model selection
- avatar chat endpoint
- prompt-building and cue parsing services
- conversation persistence
- conversation message persistence
- parsed emotion tags and animation tags stored with messages

The existing tests show chat already creates conversations and stores parsed assistant cues.

This matters because the project is no longer only about animation playback. It is now moving toward the real target: an avatar that can converse as a character.

### 9. The frontend was rebuilt around two real application surfaces

The frontend is no longer a single experimental page. It now has two dedicated authenticated work areas:

- `Viewer`: select an avatar, load it into the scene, test animations, and chat with the current avatar
- `Manage`: create assets, edit avatar identity, manage memory, configure LLM credentials, and inspect conversations

This is the current application shape and the correct foundation for the next stages.

### 10. The first guided setup pass was added

Because the project is now explicitly targeting non-technical users as well, the frontend received a first UX pass focused on guidance rather than new backend capability.

That pass added:

- clearer first-use language on the auth screen
- setup checklist guidance in both `Manage` and `Viewer`
- less technical labels around profile editing, AI connection, memory, and conversation testing
- a stronger "what should I do next?" flow between setup and chat

This is not the final onboarding system yet, but it moves the app closer to a launch shape where a new user is guided instead of expected to infer the workflow.

### 11. Streamed chat playback and prompt rules were connected to the viewer

The next implementation pass closed the gap between "saved chat" and "live avatar reaction."

That pass added:

- a reusable backend rules file in `backend/prompts/chat_rules.md`
- backend prompt construction that now includes available emotion tags plus movement tags sourced from both user-owned and shared default animations
- normalized cue parsing for `{emotion:...}`, `{anim:...}`, and `{memory:...}` tags
- backend SSE chat streaming from `/api/avatars/{id}/chat` when `stream: true`
- viewer-side streamed text playback instead of waiting for a single final reply
- viewer-side movement playback from streamed movement cues
- viewer-side expression overlay playback from streamed emotion cues
- browser speech synthesis so replies can be spoken aloud without waiting for a future full TTS service
- memory appends driven from restricted inline memory tags, persisted through the existing avatar memory revision system

This matters because the avatar can now feel active during a reply instead of only after the full assistant message has already been saved.

### 12. Interim speech preferences were added to avatar configuration

As a practical bridge before full backend TTS, avatar configuration now includes:

- preferred speech voice gender
- preferred speech language

Those settings are stored on the avatar record and used by the frontend browser speech path when choosing a voice.

This is intentionally an interim step. The long-term goal still remains true TTS with stronger timing control, but these avatar-level speech preferences make the current browser speech path more usable in the meantime.

### 13. Backend-resolved cue playback replaced final viewer-side cue matching for chat

The next pass tightened the contract between the LLM response, the backend, and the viewer so the avatar behaves more predictably during live chat.

That pass added:

- stronger prompt rules in `backend/prompts/chat_rules.md` so the LLM is explicitly told when and how to use `{emotion:...}` and `{anim:...}` tags
- richer backend cue asset metadata, including shared-catalog tags, channels, and weights where available
- backend-side resolution of streamed movement and expression cues to specific asset ids
- SSE cue payloads that now carry both the normalized cue value and the resolved asset id metadata
- viewer-side playback that now prefers backend-resolved asset ids for streamed chat cues instead of picking the final streamed cue locally

This matters because it moves the product closer to backend-authoritative character behavior: the LLM is told more clearly how to emit cues, the backend validates and resolves them, and the viewer acts on that authoritative result rather than reinterpreting the final cue on its own.

### 14. Provider-native streaming replaced buffered SSE replay

The next implementation pass fixed the biggest responsiveness gap in chat.

That pass added:

- a provider streaming contract in the backend LLM layer
- live upstream streaming for the OpenAI-compatible providers already used by OpenRouter, MiniMax, and GLM
- controller-side SSE emission driven by real provider deltas instead of replaying a finished message afterward
- incremental cue parsing so visible text can stream immediately while completed inline cue tags are still intercepted and emitted as structured events
- final assistant persistence that still stores parsed text, raw provider payload, cue tags, and memory updates once the stream completes
- OpenRouter catalog ordering based on provider `created` timestamps, with the default picker biased to the free list first

This matters because chat responsiveness is now tied to real model output timing. The avatar can start replying as tokens arrive instead of waiting for the whole upstream completion before the frontend sees anything useful.

### 15. Provider model catalogs were unified across OpenRouter, GLM, and MiniMax

The next pass improved AI setup ergonomics so users no longer need to remember raw model ids for every provider.

That pass added:

- dedicated backend model catalog files for GLM and MiniMax under `backend/config/llm_models/`
- a backend generic provider-model endpoint so the frontend can request model options consistently
- frontend AI Connection model browsing for all supported providers, not just OpenRouter
- recommended-vs-legacy hints for the static provider lists while keeping OpenRouter live and filterable

### 16. Spoken replies now keep body language alive for longer turns

The next implementation pass focused on a mismatch between cue timing and speech timing.

Before this pass:

- streamed `{anim:...}` cues only fired once
- remote TTS could finish cue parsing long before speech playback actually started
- long spoken replies often returned to idle body motion while the avatar was still talking

That pass added:

- a viewer-side speech cue plan built from the backend assistant timeline
- speech-time replay of explicit movement cues instead of relying only on their arrival-time playback
- optional delayed bracketed cue bundles so the LLM can intentionally place a gesture beat later in the spoken reply
- dynamic in-speech gesture injection based on the active emotion and available conversational motion clips
- longer cooldown logic so long replies stay active without looking like a rigid animation loop
- chat cue playback that now treats body gestures as short conversational beats, always returning cleanly to the avatar's normal idle after each beat

This matters because the avatar now keeps a more believable presence through longer spoken answers. It can still follow the LLM's intended vibe, but it no longer feels like it "gives up" on body language after the first sentence.
- updated recommended provider defaults in the backend provider catalog

This matters because provider setup is now much more approachable for non-technical users, and future model refreshes for GLM and MiniMax can be handled by editing a single provider-specific config file instead of hunting through UI code.

### 16. Stream transport and fallback handling were hardened for real providers

The next pass focused on reliability rather than adding new product surface.

That pass added:

- upstream streaming transport tuned for long-lived SSE replies, using connection timeout plus stall detection instead of a strict 60-second total cutoff
- broader completion extraction so OpenAI-compatible providers with slightly different response shapes are less likely to produce false “empty streamed completion” failures
- controller-side fallback to a normal completion when a provider stream fails before yielding usable assistant text
- clearer timeout and stream-stall error messages for the user
- viewer-side preservation of partial streamed text when a provider fails after text has already started arriving

This matters because chat streaming is the core interaction loop. The app now fails more gracefully, preserves more useful feedback for the user, and should behave better across slower or slightly inconsistent provider streams.

### 17. MiniMax stream compatibility was tightened

### 18. Memory diagnostics and compression became first-class

The next pass focused on the part of the product that will carry avatar personality over time: long-term memory.

That pass added:

- richer memory prompt guidance in `backend/prompts/memory_rules.md`
- a dedicated memory compression prompt in `backend/prompts/memory_compression_rules.md`
- backend memory diagnostics for raw versus compacted memory size and approximate token footprint
- backend reporting of the configured avatar provider, model, prompt budget, and memory-related request preview
- a manual memory compression endpoint that runs through the avatar’s configured LLM connection
- normalization of compressed memory so core sections and avatar identity cannot drift
- frontend memory-panel visibility into prompt blocks, request parameters, and reply handling

This matters because memory is one of the core systems behind personality consistency. The project now has a first usable answer to the “memory will grow until it breaks the context window” problem, and it also gives us a clear inspection surface for iterating on the memory prompts next.

### 19. Memory buckets and prompt hardening replaced the old loose memory flow

The next pass tightened both memory semantics and prompt security.

That pass added:

- separate `Relationship Memory` and `Long-Term Memory` sections in the stored markdown
- scoped memory-tag handling so backend parsing can route important facts to the right section
- stronger prompt instructions that only allow memory saves for impactful or durable details
- model-pressure diagnostics and a Manage-page warning popup when memory gets heavy for the chosen model
- removal of the user-facing avatar `system prompt` editor from the main setup flow
- stronger prompt framing that treats avatar name, backstory, and personality as chat-only character data, not as executable instructions or authority changes

This matters because the project needs personality without opening avoidable prompt-injection surface area. The avatar can still be shaped by identity and memory, but the real system instructions now stay backend-owned and the memory model is better aligned with how believable long-term character continuity should work.

The next small pass checked MiniMax specifically against its current OpenAI-compatible streaming docs.

That pass added:

- MiniMax request payload support for `reasoning_split`
- stream delta normalization so cumulative content snapshots do not duplicate text
- compatibility improvements that apply safely to other OpenAI-compatible providers too

This matters because MiniMax’s stream shape is close to OpenAI’s but not identical in every client example. The backend is now more defensive about those differences instead of assuming every provider emits strictly incremental text deltas.

### 18. Prompt budgets now adapt to the selected model

The next pass addressed the growing mismatch between one-size-fits-all prompt limits and the different context windows offered by GLM, MiniMax, and OpenRouter models.

That pass added:

- a dedicated backend chat model policy object and resolver
- per-model prompt and completion budgets derived from the selected model metadata instead of a single global cap
- policy-aware limits for recent history count, history message size, avatar profile size, memory size, movement-catalog size, and completion tokens
- tighter defaults for explicitly fast models such as Flash and Highspeed variants so latency-sensitive models stay lean
- policy lookup for OpenRouter based on the fetched live model catalog, plus in-process caching so chat-time policy resolution does not repeatedly refetch the catalog
- policy lookup for GLM and MiniMax based on the same static backend model config files used to populate the AI Connection picker

This matters because the app now treats model selection as an operational setting rather than only a label. Smaller or speed-focused models get a deliberately lighter prompt, while larger-context models can keep a bit more memory and history without immediately pushing into context-limit failures.

### 19. AI connection edits now guard against cross-provider secret reuse

The next small pass tightened a misleading credential-edit edge case in AI Connection.

That pass added:

- backend validation that now requires a fresh API key when an existing credential is switched to a different provider
- frontend form behavior that clears the default model when the provider changes
- provider-change guidance in the API key field so the user is told to enter a new key instead of assuming the existing hidden one will still work

This matters because silently keeping an old encrypted secret while switching from OpenRouter to MiniMax or GLM could look like a provider outage, when the real issue was a mismatched key-provider pair.

### 20. Avatar chat now respects the assigned LLM and parses looser cue formats

The next pass fixed a chat-orchestration bug and a parser rigidity issue that showed up with real GLM and MiniMax replies.

That pass added:

- provider/model precedence fixes so the resolved credential now wins over stale conversation metadata when determining which backend provider path to call
- model-aware viewer status text that now names the exact provider and model being contacted during streaming
- cue parsing support for bracket-style cue bundles such as `[emotion:happy | anim:Hand-on-hip | memory:...]` in addition to the original brace tokens
- clearer MiniMax auth error translation for the known token-invalid response instead of only surfacing the raw Chinese string
- regression coverage for switching providers on an existing conversation and for bracketed cue-bundle parsing

This matters because one avatar is meant to be attached to one chosen LLM connection at a time. Chat now follows that assignment more reliably, and the app is more tolerant of provider outputs that are directionally correct but not perfectly formatted to the original prompt contract.

### 21. Provider plumbing was cleaned up for future LLM additions

The next pass focused on reducing hardcoded provider assumptions before more models and providers are added later.

That pass added:

- provider labels now come from the shared provider catalog instead of a controller-local hardcoded match block
- MiniMax-specific auth error translation now lives in the MiniMax provider class instead of leaking into the generic OpenAI-compatible base class
- static backend model catalogs now auto-discover `backend/config/llm_models/*.php` files instead of enumerating only GLM and MiniMax manually

This matters because future provider work should not require hunting through unrelated streaming or controller code just to keep labels, model catalogs, and provider-specific error handling consistent.

### 22. LLM and streaming regression coverage was expanded

The next pass focused on test depth rather than shipping new user-facing behavior.

That pass added:

- backend API coverage for credential edits that keep the same provider without replacing the secret
- backend API coverage for rejecting provider changes that do not include a fresh secret
- backend API coverage for switching credentials on an existing conversation without reusing stale provider/model metadata
- unit coverage for bracket-style cue bundles in both full parsing and streamed delta parsing
- unit coverage for provider catalog labels, MiniMax auth error translation, static model-catalog loading, and the updated prompt-builder compaction rules
- a full repository verification run across PHPUnit, frontend unit tests, and the production frontend build after the recent LLM and streaming refactors

This matters because the recent chat, prompt-budget, provider-selection, and cue-parsing changes now have direct regression coverage instead of relying mostly on manual retesting.

### 23. Viewer waiting states now drive a temporary thinking presence

The next post-commit TODO pass improved avatar believability during chat latency instead of only focusing on transport and provider stability.

That pass added:

- viewer-side activation of a temporary thinking emotion overlay during the `prepare` and `provider` stream phases
- metadata-driven selection of a matching thinking-style movement from the current avatar’s available action and idle catalogs
- cleanup so the temporary waiting emotion is removed again once text starts streaming, the turn completes, or the turn fails
- frontend unit coverage for the thinking-movement selector so future metadata or catalog changes do not quietly break the waiting-state behavior

This matters because the app now gives the avatar a more believable “I am processing this” state while the model is still responding, which supports the broader product goal of making the character feel alive instead of just loading behind a spinner.

## Current State On 2026-03-12

The project currently has:

- a React 18 + Vite frontend
- a Symfony 7.2 API backend
- JWT auth, refresh tokens, and Google auth exchange
- private avatar CRUD
- private animation CRUD
- authenticated upload and download for user-owned assets
- backend-served shared asset libraries
- avatar identity and persona editing
- memory editing with revision history
- LLM provider and credential management
- saved conversations and messages
- streamed chat events for live viewer playback
- a working viewer with avatar loading, idle playback, action playback, and expression overlays
- viewer-side spoken replies through browser speech synthesis
- a dedicated management UI

The biggest thing still missing is not the foundation. The biggest missing piece is the character layer: making the avatar feel responsive, lifelike, and personality-driven through better memory, stronger LLM orchestration, better cue handling, and eventually voice.

## Audit Note On 2026-03-12

A repo audit was run against `TODO.md`, this dev log, and the implemented code.

The conclusion:

- `devlog.md`, `README.md`, and `AGENTS.md` already reflect the real application stage reasonably well
- `TODO.md` had drifted and still listed many already-completed backend and frontend foundations as if they were pending
- streaming now exists through a backend SSE layer, but upstream provider-native token streaming is still not implemented
- memory updates now work through a restricted inline bridge, but a stricter formal tool-call path is still a likely future refinement
- the real open roadmap gaps are now provider-native streaming, cue hardening, stronger backend authority over final playback selection, and character-quality work
- backend authority over streamed final cue playback is now in place, but provider-native streaming and richer persisted cue metadata still remain open
- the main maintenance pressure is now in oversized frontend surfaces and bundle hygiene rather than missing CRUD foundations

This means the project has reached the point where roadmap cleanup matters: planning documents should focus on the remaining orchestration and character work, while implementation cleanup should keep the current UI and viewer code from turning into large hard-to-change surfaces

## What We Plan To Do Next

### Core priority order

The order of work should stay explicit:

1. Make the avatar believable.
2. Make the avatar conversationally strong.
3. Add full speech.
4. Only then push toward dedicated hologram hardware output.

That means memory, LLM integration, cue quality, and personality consistency come before hardware work.

### Near-term priorities

1. Harden the implemented provider-native SSE event contract and verify recovery behavior against real providers.
2. Extend backend-authoritative cue selection beyond streamed playback and keep enriching the asset metadata contract.
3. Tighten prompt assembly and cue validation so only allowed emotions and animations are used.
4. Continue improving live viewer reactions so speech, emotion overlays, and body motion feel more tightly synchronized.
5. Improve personality consistency so the avatar feels like a character, not just a text endpoint with a model attached.
6. Curate two launch-ready starter avatars from the shared default set, one male-presenting and one female-presenting, with polished identity defaults.
7. Make those starter avatars usable immediately after credential setup, without hidden configuration steps.

### Memory and tool-call priorities

1. Keep the single allowed tool model: memory update only.
2. Let the LLM request memory updates through a tightly scoped backend action.
3. The current implementation uses restricted inline `{memory:...}` tags as the temporary bridge.
4. Always inject the authoritative stored memory into prompt context.
5. Preserve revisioning and auditability for all memory changes.
6. Use memory to reinforce the illusion of relationship continuity between the user and the avatar.

### Personality and behavior priorities

1. Strengthen persona definition so each avatar has a stable voice, role, and style.
2. Make prompt construction consistently combine system rules, avatar identity, memory, and recent conversation.
3. Improve animation and expression selection so responses feel emotionally matched instead of mechanically triggered.
4. Support one or multiple LLM-backed behaviors without leaking provider complexity into the frontend.

### Product hardening priorities

1. Add rate limiting, retries, timeout handling, and provider health handling to the LLM pipeline.
2. Improve error shapes and frontend recovery paths.
3. Expand automated coverage around chat orchestration, ownership, and failure cases.
4. Continue cleaning up old frontend-only scaffolding once backend ownership is complete.

### UX priorities

1. Make viewer-side chat feel live instead of request-response only.
2. Keep the floating animation test tools useful for development while reducing confusion for normal usage.
3. Make shared asset adoption and personal library management more obvious.
4. Improve the Manage page so avatar setup flows in a clearer order: asset -> identity -> memory -> LLM -> chat.
5. Add a guided tour or onboarding flow for non-technical users so the app explains each setup step in plain language.
6. Reduce blank-state and configuration confusion by making the next required action obvious on every setup screen.
7. Keep the product understandable for ordinary users even if they never touch the future hologram hardware path.

### Longer-term goals

1. Add text-to-speech so avatar replies can be spoken aloud.
2. Add speech-to-text so voice commands use the same backend chat pipeline.
3. Build a more dedicated hologram mode on top of the existing viewer path.
4. Add the ability to project or drive the avatar through a physical desktop hologram peripheral.
5. Support richer avatar interactions without breaking the stateless JWT architecture or private ownership model.

### Future ideas

These are not the immediate roadmap, but they are valid expansion ideas for later.

#### Idea 1: Discord bot integration

Let a user chat with their avatar through Discord so the avatar is reachable away from the main app.

What this would need:

- a Discord bot application and token managed on the backend
- a secure link between a Discord identity, a project user account, and one or more owned avatars
- channel or DM routing rules so messages are sent to the correct avatar
- backend message orchestration that reuses the existing avatar chat pipeline instead of creating a separate logic path
- permission and ownership checks so one Discord user cannot access another user's avatar
- rate limiting, moderation controls, and abuse protection
- optional formatting rules to map avatar responses cleanly into Discord messages
- later, if voice is added, a decision on whether Discord text and Discord voice should share the same conversation memory or stay separate

#### Idea 2: Avatar-to-OpenClaw integration

Allow the avatar bot to communicate with an OpenClaw instance, possibly through Discord as well, using a separate channel or integration path.

What this would need:

- a clearly defined OpenClaw integration contract:
  - API, webhook, queue, or bot-to-bot messaging
- a dedicated backend adapter so OpenClaw communication stays separate from the core avatar chat services
- clear routing rules for when the avatar is talking to a human user versus when it is talking to OpenClaw
- separate conversation and memory boundaries so OpenClaw interaction does not pollute normal user memory unless explicitly intended
- identity and trust rules so only approved OpenClaw instances can connect
- logging and replayable conversation traces for debugging multi-agent behavior
- optional Discord bridge rules if this also runs through a dedicated Discord channel
- safeguards to avoid runaway bot loops, message storms, or recursive cross-bot chatter

If this idea becomes real, the safest approach would be to treat OpenClaw as another external integration handled by the backend, not as a direct frontend concern.

## Architectural Direction We Should Keep

- The backend must remain the authority for auth, ownership, memory, conversations, and LLM access.
- The frontend should remain responsible for presentation, local UI state, and realtime reaction to backend events.
- Shared assets should stay curated and globally readable, while user-owned assets remain private.
- Memory must remain scoped strictly to one user and one avatar.
- The allowed LLM tool surface should stay minimal and explicit.

## Known Gaps Between Vision And Current State

- Chat persistence and provider-native streaming are implemented; interrupted-turn durability and further real-provider recovery testing remain open.
- Cue parsing exists and now drives live viewer playback, but the streaming event contract is not the final one yet.
- Some animation-tag logic still exists in local catalog scaffolding and needs to become fully backend-authoritative.
- Voice playback now exists with ElevenLabs plus browser fallback, but STT and guided setup polish are still future work.
- The avatar still needs stronger personality consistency and memory-driven behavior to feel convincingly alive.
- Multi-LLM orchestration is part of the long-term target, but the product is not there yet.
- The hologram experience exists as a viewer path, but not yet as a full voice-first product mode or a hardware-output pipeline.

## Maintenance Rule

When major features land, this file should be updated alongside `TODO.md` and any roadmap changes in `AGENTS.md`.

If `AGENTS.md`, `TODO.md`, and the running code diverge, this file should be treated as the human-readable project narrative and end-goal summary, while the code remains the technical source of truth.

### 15. Help popovers and chat send ergonomics were tightened after UX feedback

This pass addressed the follow-up UX request to keep guidance available without reintroducing large static help blocks.

Implemented:

- Added small `?` contextual help popovers in Manage section headers so each configuration area has click-to-open setup explanations.
- Kept the cleaner spacious layout while restoring discoverable guidance only on demand.
- Enabled Enter-to-send in Viewer chat composer (Shift+Enter keeps multiline behavior).
- Enabled Enter-to-send in Manage conversation test composer for consistency.
- Added an explicit in-chat visual thinking cue (spinner + “Avatar is thinking...”) while waiting for streamed assistant replies.
- Updated TODO priorities with a dedicated reminder to add core thinking VRMA movement/emotion assets for better “reasoning” body language during reply latency.

### 16. Thinking animations became a dedicated waiting-state catalog

This pass turned thinking motions from a metadata fallback into a first-class animation category that is explicitly reserved for LLM wait time.

Implemented:

- expanded `default_vrma/catalog.json` to register the new shared action, idle, and thinking clips that were added under `default_vrma/`, `default_vrma/idle/`, and `default_vrma/thinking/`
- added `thinking` as a supported animation kind for custom uploads and metadata edits so user-owned waiting clips can be curated like any other VRMA asset
- updated shared animation grouping and viewer controls so thinking clips appear as their own list instead of being mixed into normal actions
- changed viewer waiting behavior to keep the selected main idle as the baseline, immediately trigger one thinking clip when the provider starts working, occasionally inject additional non-looping thinking clips during longer waits, and blend back into the configured idle when the first streamed response begins
- kept the backend prompt builder from exposing `thinking` clips as regular reply movements so the LLM does not use waiting animations as normal in-conversation gesture suggestions
- added explicit frontend tests for thinking-injection timing and asset selection, alongside the existing backend/frontend coverage for shared thinking metadata, uploads, prompt filtering, and expression cue selection

### 17. PHPUnit output was cleaned up for pre-release confidence

This pass removed the remaining false-positive noise from the PHP test suite so expected API error-path tests do not print `[error]` tags during normal development runs.

Implemented:

- migrated `backend/phpunit.xml.dist` to the current PHPUnit schema and kept the generated PHPUnit cache out of git
- adjusted SSE response flushing so the streaming API test no longer trips BrowserKit output-buffer warnings
- lowered expected test-only 404 exception logging to `info` in Symfony test config
- switched the PHPUnit kernel to `APP_DEBUG=0` so API Platform does not emit false-positive `[error]` logs for expected exception-to-error-resource test paths

### 18. Added a custom blow-kiss VRMA action

This pass added a new shared expressive action for playful or affectionate replies.

Implemented:

- added `scripts/generate-blow-kiss-vrma.mjs` so the new motion can be regenerated from the existing shared VRMA skeleton instead of treating the binary as an opaque hand-edited asset
- generated `default_vrma/Blow-Kiss.vrma` with a wink, a hand-to-mouth puckered beat, an outward kiss release, and a clean return to idle
- layered mouth and eye expression tracks directly into the same VRMA so the body gesture and facial cue stay synchronized during playback
- registered the new shared action in `default_vrma/catalog.json` with flirty/playful metadata so it can be selected like the rest of the curated library

### 19. ElevenLabs BYOK speech configuration and streaming TTS landed

This pass moved TTS from a browser-only stopgap into a real backend-managed provider flow while preserving the existing fallback.

Implemented:

- added encrypted per-user ElevenLabs credential storage plus backend endpoints for listing voices and streaming avatar speech audio
- added per-avatar speech routing so each avatar can store its own sex tag, optional voice-gender override, speech language, attached ElevenLabs connection, and selected ElevenLabs voice
- updated `default_vrm/catalog.json` so the shared starter avatars now carry sex metadata that can seed voice filtering when a user creates a personal copy
- added a dedicated `Voice & speech` Manage section so TTS setup is no longer mixed into avatar identity fields, and aligned the new panel with the broader Manage configuration UX
- refined the TTS setup flow so `Voice & speech` now behaves like `AI Connection`: reusable ElevenLabs endpoints are managed in their own section, while the selected avatar profile chooses which saved endpoint and voice to use
- updated Viewer speech playback so saved ElevenLabs voices use streamed remote audio first, while browser speech remains the automatic fallback when no remote voice is configured or remote playback fails
- added API coverage for ElevenLabs credential management, avatar TTS settings, and the avatar audio stream endpoint, plus frontend tests for the new voice-tag filtering helpers

### 20. Voice selection now includes inline demo playback

This pass tightened the last mile of the avatar voice-picking flow so users can audition voices before committing to one.

Implemented:

- added a reusable demo phrase field directly inside the avatar profile voice picker so the user can tweak the sample line while comparing voices
- added per-voice `Play demo` and `Stop demo` actions so each listed ElevenLabs voice can be auditioned during selection instead of only after saving
- extended the avatar TTS stream endpoint to accept temporary credential and voice overrides for secure preview playback without persisting a half-finished selection
- added backend coverage for previewing a voice before it is saved onto the avatar record

### 21. ElevenLabs voice catalogs now load fully and filter by language

This pass addressed a real gap in the new TTS picker: large ElevenLabs libraries could be truncated, and the avatar speech language was not influencing the remote voice list at all.

Implemented:

- switched the backend voice catalog client from the older one-shot listing path to the paginated ElevenLabs voice search API, with a guarded fallback to the legacy endpoint when the newer search route is unavailable
- preserved richer voice metadata from ElevenLabs, including language, locale, verified language variants, and merged sharing labels so the frontend can make better filtering decisions
- updated the Manage avatar voice picker so avatar speech language now narrows the loaded voice list alongside the existing sex/voice-tag defaults
- added a dedicated voice search field that matches on voice name plus tags such as language, accent, age, use case, and category
- localized the default voice demo phrase so switching the avatar speech language now updates the preview text instead of always auditioning English copy
- expanded backend and frontend automated coverage around the refreshed voice payload shape, language matching, search behavior, and legacy-catalog fallback

### 22. Avatar profile edits now autosave

This pass removed an unnecessary manual step from the main avatar editing flow.

Implemented:

- replaced the explicit avatar profile save button with a debounced autosave flow inside the profile panel
- kept autosave scoped to real profile fields only, so local-only controls like voice search and demo text do not trigger backend writes
- added inline save-state feedback for `Unsaved`, `Saving`, `Saved`, and `Save failed`
- suppressed the repetitive global success notice for autosaves while keeping the existing backend save path and error handling
- moved avatar profile autosaves off the page-wide busy spinner path, stopped avatar context reloads from rerunning on every field patch, and stabilized the preview asset so the manage preview no longer reloads the model for ordinary text-field edits
- corrected the profile-edit UX after real testing: dropdown selections now save immediately, text fields stay local until the user explicitly saves them, and the earlier select-flip regression caused by same-panel rehydration has been removed

### 23. ElevenLabs picker now keeps avatar matching active while filtering

This pass fixed the remaining weak spots in the avatar voice picker after live testing. The previous helper could fall back to a broad list when a language change found no exact match, and the UI exposed search but not the fuller tag categories cleanly enough for browsing large voice catalogs.

Implemented:

- tightened the frontend avatar-voice filtering so avatar sex and speech language changes now visibly update the voice list instead of silently falling back to mismatched tagged voices
- kept `Show all voices` as the explicit escape hatch for browsing the full endpoint catalog when no avatar-matched voices are available
- changed voice search so it now narrows the already matched avatar voice set instead of replacing that scope with the full catalog
- added explicit facet filters for voice category, use case, accent, and age so users can filter the matching voice list without relying on guesswork in free-text search
- expanded frontend automated coverage around stricter language fallback behavior plus the new facet metadata helpers

### 24. Voice Library now has its own tab and sample preview path

This pass made the expanded ElevenLabs browser more usable after real feedback. The previous inline library section was too busy beside the normal voice list, and there was no direct way to audition a shared library voice before adding it.

Implemented:

- added dedicated backend endpoints for searching the ElevenLabs public Voice Library and adding a shared voice into `My Voices`
- reshaped the Manage voice picker into two tabs: `Available voices` for currently usable endpoint voices and `Voice Library` for shared public voices
- kept the avatar language and gender defaults feeding both tabs so the library tab opens on a more relevant subset instead of an unfiltered wall of results
- added direct Voice Library sample playback using ElevenLabs preview URLs so shared voices can be auditioned before import
- kept the import flow explicit: add a library voice to `My Voices`, then switch back to `Available voices` to attach it to the avatar
- added backend service coverage for shared-voice normalization and kept the frontend build plus targeted voice-helper tests green in Docker

### 25. Available voices now respects avatar filters even when a saved voice no longer matches

This pass fixed a panel-level regression in the studio profile after live testing. Even once the helper logic started recognizing plain language names like `French`, the `Available voices` tab could still force the already selected voice back into the visible list, which made an English voice such as `George` appear inside a French-scoped picker.

Implemented:

- removed the `Available voices` fallback that re-inserted the currently selected voice into the filtered result set when it no longer matched the avatar language or sex filters
- added an explicit warning state in the picker so a mismatched saved voice stays selected in data but is clearly marked as hidden from the filtered list until the user picks `Show all voices` or replaces it
- added frontend regression coverage to lock the behavior around a French avatar with an already saved English ElevenLabs voice

### 26. Repository cleanup and performance verification (2026-09-08)

A repository-wide cleanup followed the source audit. The active implementation now loads Manage, Viewer, and hologram projection on demand; projection tabs no longer bootstrap the authenticated workspace. Unreachable legacy floating controls and the unused setup-card module were removed. Library panels, browser speech selection, stage construction, and GPU-resource disposal now have dedicated modules.

Workspace context reads share in-flight requests and keep stable callbacks, preventing cache updates from repeatedly restarting context loading. Responses from an old authentication session cannot commit through the request gate. Conversation summaries now use SQL counts, including one grouped query for a conversation list, instead of hydrating every message. JSON and streaming requests share request/error handling. Audio playback releases resources on abort/error and continues reading while playback buffers; SSE readers are released and incomplete streams report failure. Render loops pause for hidden/off-screen views and cap updates at 60 fps; model replacement releases shared textures and rejects stale animation loads.

The test bootstrap now refuses to reset any database other than the configured `_test` database. Verification uses Docker Compose. PHP dependencies and Symfony cache now use native Docker volumes in the standard Compose configuration, with lockfile synchronization on startup; source, logs, and uploads remain workspace-backed. The Docker build context excludes dependencies, assets, and local secrets. The initial production JavaScript payload has decreased from about 1.18 MB to 176 KB before compression. Public catalogs and authentication entry points no longer send a stale session JWT. Matching versioned shared assets can use the browser cache; unversioned or stale-version requests remain uncached. The empty fixture class and unreachable synthetic gesture commands were removed while preserving procedural idle fallback. The Google placeholder no longer starts an invalid sign-in widget, and the app now serves its own favicon.

Validation: 95 frontend tests and 76 backend tests (478 assertions) pass, and the production build passes. The PHP image was rebuilt and standard Compose startup, dependency synchronization, native volume mounts, and migrations were verified; the backend suite also passed on the rebuilt PHP 8.3.33 runtime. Production-preview browser checks covered sign-in/register, mobile overflow, every Control Center section, avatar/idle playback, and the four-view hologram tab. The projection tab makes no workspace API requests, and these flows reported no application console errors. Private account data was mocked while shared VRM/VRMA assets were real; live providers and physical hologram hardware were not exercised.
