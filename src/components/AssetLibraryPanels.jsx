export function AssetListCard({
  title,
  subtitle,
  items,
  selectedId,
  onSelect,
  onDelete,
  emptyLabel,
  itemLabel,
  busy,
}) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">{title}</div>
          <div className="mt-2 text-sm text-white/60">{subtitle}</div>
        </div>
        <div className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-white/55">
          {items.length}
        </div>
      </div>

      <select
        value={selectedId}
        onChange={(event) => onSelect(event.target.value)}
        size={Math.min(10, Math.max(5, items.length || 5))}
        className="mt-4 h-56 w-full rounded-3xl border border-white/10 bg-black/25 p-3 text-sm text-white outline-none focus:border-cyan-300/40"
      >
        {items.length === 0 ? <option value="">{emptyLabel}</option> : null}
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {itemLabel(item)}
          </option>
        ))}
      </select>

      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          disabled={busy || !selectedId}
          className="mt-4 rounded-2xl border border-rose-300/30 bg-rose-300/10 px-4 py-2 text-sm font-medium text-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Delete selected
        </button>
      ) : null}
    </section>
  )
}

export function AvatarLibraryPanel({
  avatars,
  selectedAvatarId,
  onSelect,
  onDelete,
  busy,
}) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">My avatars</div>
          <div className="mt-2 text-sm text-white/60">
            Your private avatar library. Select one card to make it the active configured avatar across Manage and Viewer.
          </div>
        </div>
        <div className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-white/55">
          {avatars.length}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {avatars.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-black/20 px-4 py-4 text-sm text-white/55 sm:col-span-2">
            No avatars yet.
          </div>
        ) : null}
        {avatars.map((avatar) => {
          const isSelected = String(avatar.id) === selectedAvatarId

          return (
            <button
              key={avatar.id}
              type="button"
              onClick={() => onSelect(String(avatar.id))}
              className={`rounded-3xl border p-4 text-left transition ${
                isSelected
                  ? 'border-cyan-300/40 bg-cyan-300/12 text-cyan-50 shadow-[0_18px_45px_rgba(34,211,238,0.12)]'
                  : 'border-white/10 bg-[rgba(255,255,255,0.02)] text-white/76 hover:border-cyan-300/20 hover:bg-white/6'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-lg font-semibold">{avatar.name}</div>
                  <div className="mt-1 text-[11px] uppercase tracking-[0.18em] text-white/45">
                    {avatar.filename}
                  </div>
                </div>
                {isSelected ? (
                  <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.16em] text-cyan-100">
                    Active
                  </span>
                ) : null}
              </div>

              <div className="mt-3 line-clamp-3 text-sm leading-6 text-white/62">
                {avatar.backstory || 'No backstory yet.'}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="text-xs text-white/50">
                  {avatar.personality ? 'Personality configured' : 'Identity incomplete'}
                </div>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    onDelete(avatar.id)
                  }}
                  disabled={busy}
                  className="rounded-2xl border border-rose-300/30 bg-rose-300/10 px-3 py-2 text-xs font-medium text-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function SharedPresetCard({ items, selectedId, onSelect }) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Shared presets</div>
          <div className="mt-2 text-sm text-white/60">Default avatars available to every user account.</div>
        </div>
        <div className="rounded-full border border-white/10 bg-black/20 px-3 py-1 text-xs text-white/55">
          {items.length}
        </div>
      </div>

      <div className="mt-4 max-h-72 space-y-2 overflow-y-auto pr-1">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-white/55">
            No shared presets available.
          </div>
        ) : null}
        {items.map((item) => {
          const isSelected = item.id === selectedId

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`w-full rounded-2xl border px-3 py-3 text-left transition ${
                isSelected
                  ? 'border-cyan-300/35 bg-cyan-300/10 text-cyan-50'
                  : 'border-white/10 bg-[rgba(255,255,255,0.02)] text-white/76 hover:border-cyan-300/20 hover:bg-white/6'
              }`}
            >
              <div className="font-medium">{item.label}</div>
              <div className="mt-1 text-sm leading-6 text-white/60">{item.description || item.backstory || 'No description'}</div>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function SharedAvatarBuilder({
  sharedAvatars,
  draft,
  busy,
  onChange,
  onSubmit,
}) {
  const selectedSharedAvatar = sharedAvatars.find((entry) => entry.id === draft.sharedAvatarId) || null

  return (
    <section className="rounded-[28px] border border-cyan-300/16 bg-[linear-gradient(180deg,rgba(14,24,45,0.94),rgba(8,14,28,0.88))] p-5 shadow-[0_30px_90px_rgba(3,7,18,0.38)]">
      <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Create from shared preset</div>
      <div className="mt-2 text-sm leading-6 text-white/62">
        Choose one default avatar, then create your own editable account copy with its own memory and LLM identity.
      </div>

      <div className="mt-4 space-y-3">
        <select
          value={draft.sharedAvatarId}
          onChange={(event) => onChange('sharedAvatarId', event.target.value)}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        >
          <option value="">Choose a shared avatar preset</option>
          {sharedAvatars.map((avatar) => (
            <option key={avatar.id} value={avatar.id}>
              {avatar.label}
            </option>
          ))}
        </select>

        <input
          value={draft.name}
          onChange={(event) => onChange('name', event.target.value)}
          placeholder={selectedSharedAvatar ? `Name for your ${selectedSharedAvatar.label} copy` : 'Avatar name'}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.backstory}
          onChange={(event) => onChange('backstory', event.target.value)}
          placeholder="Backstory"
          rows={3}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.personality}
          onChange={(event) => onChange('personality', event.target.value)}
          placeholder="Personality"
          rows={3}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.memory}
          onChange={(event) => onChange('memory', event.target.value)}
          placeholder="Initial memory.md content"
          rows={6}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={busy || !draft.sharedAvatarId}
          className="rounded-2xl border border-cyan-300/30 bg-cyan-300/15 px-4 py-3 text-sm font-medium text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Creating avatar...' : 'Create personal avatar from preset'}
        </button>
      </div>
    </section>
  )
}

export function AvatarUploadCard({ busy, draft, onChange, onSubmit }) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Upload personal VRM</div>
      <div className="mt-2 text-sm text-white/60">
        Upload your own VRM or GLB, preview it immediately, and create the avatar record with its single identity.
      </div>

      <div className="mt-4 space-y-3">
        <input
          type="file"
          accept=".vrm,.glb"
          onChange={(event) => onChange('file', event.target.files?.[0] || null)}
          className="block w-full rounded-2xl border border-dashed border-white/15 bg-black/25 px-3 py-3 text-sm text-white file:mr-3 file:rounded-full file:border-0 file:bg-cyan-300/15 file:px-3 file:py-2 file:text-cyan-100"
        />
        <input
          value={draft.name}
          onChange={(event) => onChange('name', event.target.value)}
          placeholder="Avatar name"
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.backstory}
          onChange={(event) => onChange('backstory', event.target.value)}
          placeholder="Backstory"
          rows={3}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.personality}
          onChange={(event) => onChange('personality', event.target.value)}
          placeholder="Personality"
          rows={3}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={busy || !draft.file}
          className="rounded-2xl border border-cyan-300/30 bg-cyan-300/15 px-4 py-3 text-sm font-medium text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Uploading avatar...' : 'Create avatar from uploaded file'}
        </button>
      </div>
    </section>
  )
}

export function AnimationUploadCard({ busy, draft, onChange, onSubmit }) {
  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Upload animation</div>
      <div className="mt-2 text-sm text-white/60">Upload a personal VRMA into your library. All of your avatars can use it, and thinking clips are reserved for the LLM waiting state.</div>

      <div className="mt-4 space-y-3">
        <input
          type="file"
          accept=".vrma"
          onChange={(event) => onChange('file', event.target.files?.[0] || null)}
          className="block w-full rounded-2xl border border-dashed border-white/15 bg-black/25 px-3 py-3 text-sm text-white file:mr-3 file:rounded-full file:border-0 file:bg-cyan-300/15 file:px-3 file:py-2 file:text-cyan-100"
        />
        <select
          value={draft.kind}
          onChange={(event) => onChange('kind', event.target.value)}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        >
          <option value="action">Action</option>
          <option value="idle">Idle</option>
          <option value="thinking">Thinking / waiting</option>
          <option value="expression">Expression</option>
        </select>
        <input
          value={draft.name}
          onChange={(event) => onChange('name', event.target.value)}
          placeholder="Animation name"
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <textarea
          value={draft.description}
          onChange={(event) => onChange('description', event.target.value)}
          placeholder="Description"
          rows={3}
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <input
          value={draft.keywords}
          onChange={(event) => onChange('keywords', event.target.value)}
          placeholder="Keywords, comma separated"
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <input
          value={draft.emotionTags}
          onChange={(event) => onChange('emotionTags', event.target.value)}
          placeholder="Emotion tags, comma separated"
          className="w-full rounded-2xl border border-white/10 bg-black/25 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-300/40"
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={busy || !draft.file}
          className="rounded-2xl border border-cyan-300/30 bg-cyan-300/15 px-4 py-3 text-sm font-medium text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Uploading animation...' : 'Upload animation'}
        </button>
      </div>
    </section>
  )
}

export function EffectiveAvatarPersona({ avatar, persona }) {
  if (!avatar) {
    return (
      <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
        <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Selected avatar</div>
        <div className="mt-3 text-sm text-white/60">No avatar selected.</div>
      </section>
    )
  }

  return (
    <section className="rounded-[28px] border border-white/10 bg-[rgba(8,14,28,0.8)] p-5 shadow-[0_24px_80px_rgba(3,7,18,0.35)]">
      <div className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">Selected avatar</div>
      <div className="mt-3 text-2xl font-semibold text-white">{avatar.name}</div>
      <div className="mt-3 text-sm leading-6 text-white/62">{avatar.backstory || 'No backstory yet.'}</div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-white/65">
          Identity: {persona?.name || avatar.name}
        </span>
        <span className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-white/65">
          LLM: {persona?.llmProvider || 'none'}
        </span>
      </div>
    </section>
  )
}
