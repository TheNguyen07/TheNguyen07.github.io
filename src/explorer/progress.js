import { computed, ref, onMounted, onUnmounted, shallowRef } from 'vue'
import { blank, dateKey, merge, reconcile, summarize } from './learning'
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export function useProgress() {
  const configured = !!(url && key),
    user = ref(null),
    now = ref(Date.now()),
    syncState = ref(''),
    storageWarning = ref(''),
    hasGuest = ref(false)
  const storageKey = () => 'atlas:v1:' + (user.value?.id || 'guest')
  const guestKey = 'atlas:v1:guest'
  let api,
    subscription,
    debounce,
    ticker,
    disposed = false,
    syncing = false,
    dirty = false
  function read(k) {
    try {
      const saved = JSON.parse(localStorage.getItem(k))
      if (saved?.events && Number.isFinite(saved.reset)) return saved
    } catch {
      storageWarning.value = 'Local storage unavailable. Export before you leave.'
    }
    return blank()
  }
  const data = shallowRef(read(guestKey))
  const stats = computed(() => summarize(data.value, now.value))
  function persist(rec) {
    data.value = rec
    try {
      localStorage.setItem(storageKey(), JSON.stringify(rec))
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'This device could not save progress. Export a backup.'
    }
  }
  async function sync() {
    if (!api || !user.value || disposed) return false
    if (syncing) {
      dirty = true
      return false
    }
    const id = user.value.id
    syncing = true
    dirty = false
    syncState.value = 'Syncing…'
    try {
      const result = await reconcile(api, id, data.value)
      if (user.value?.id !== id || disposed) return
      persist(merge(result, data.value))
      syncState.value = 'Synced'
      return true
    } catch (e) {
      if (user.value?.id === id)
        syncState.value = 'Sync failed. Changes kept here. ' + (e.message || 'Check your connection.')
    } finally {
      syncing = false
      if (dirty) schedule()
    }
  }
  function schedule() {
    clearTimeout(debounce)
    if (user.value) debounce = setTimeout(sync, 700)
  }
  function record(kind, fields) {
    const at = (now.value = Date.now()),
      id = crypto.randomUUID?.() || crypto.getRandomValues(new Uint32Array(4)).join('-')
    const event = { id, kind, at, date: dateKey(at), ...fields }
    const prev = merge(read(storageKey()), data.value)
    persist({ reset: prev.reset, events: { ...prev.events, [id]: event } })
    schedule()
  }
  function switchSession(session) {
    const next = session?.user || null
    if (disposed || user.value?.id === next?.id) return
    user.value = next
    syncState.value = ''
    data.value = read(storageKey())
    hasGuest.value = !!next && Object.keys(read(guestKey).events).length > 0
    schedule()
  }
  function onStorage(e) {
    if (e.key === guestKey && user.value)
      hasGuest.value = Object.keys(read(guestKey).events).length > 0
    if (e.key === storageKey()) {
      const disk = read(e.key),
        merged = merge(data.value, disk)
      data.value = merged
      if (Object.keys(merged.events).length > Object.keys(disk.events).length) persist(merged)
    }
  }
  async function init() {
    if (!configured) return
    try {
      const { createClient } = await import('@supabase/supabase-js')
      if (disposed) return
      api = createClient(url, key, { auth: { detectSessionInUrl: false, storageKey: 'atlas-auth' } })
      subscription = api.auth.onAuthStateChange((_, session) => switchSession(session)).data
        .subscription
    } catch {
      syncState.value = 'Could not initialize Supabase. Check your settings.'
    }
  }
  async function auth(method, fields) {
    if (!api) throw Error('Account sync is unavailable. Check configuration.')
    const oldKey = storageKey()
    const clean = method === 'signOut' && (await sync())
    const { error } = await api.auth[method](fields)
    if (error) throw error
    if (clean && oldKey !== guestKey) localStorage.removeItem(oldKey)
  }
  async function mergeGuest() {
    if (!user.value) return
    const owner = user.value.id
    if (!(await sync()) || user.value?.id !== owner)
      throw Error('Wait for account sync to finish, then retry the merge.')
    const guest = read(guestKey)
    persist({ reset: data.value.reset, events: { ...data.value.events, ...guest.events } })
    const uploaded = await sync()
    if (!uploaded || user.value?.id !== owner)
      throw Error('Merge pending. Your guest data remains on this device.')
    if (
      !storageWarning.value &&
      Object.keys(guest.events).every((id) => data.value.events[id]) &&
      JSON.stringify(guest) === JSON.stringify(read(guestKey))
    ) {
      localStorage.setItem(guestKey, JSON.stringify(blank(Date.now())))
      hasGuest.value = false
    }
  }
  function reset() {
    persist(blank(Date.now()))
    schedule()
  }
  function saveFile() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data.value, null, 2)], { type: 'application/json' }),
    )
    a.download = 'atlas-' + dateKey(Date.now()) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  function refresh() {
    now.value = Date.now()
    if (!document.hidden) sync()
  }
  onMounted(() => {
    init()
    ticker = setInterval(refresh, 60000)
    window.addEventListener('online', refresh)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', refresh)
  })
  onUnmounted(() => {
    if (user.value && debounce) sync()
    disposed = true
    subscription?.unsubscribe()
    clearInterval(ticker)
    clearTimeout(debounce)
    document.removeEventListener('visibilitychange', refresh)
    window.removeEventListener('online', refresh)
    window.removeEventListener('storage', onStorage)
  })
  return {
    stats,
    user,
    configured,
    storageWarning,
    syncState,
    hasGuest,
    mergeGuest,
    sync,
    auth,
    saveFile,
    reset,
    record,
    pref: (key, value) => record('pref', { key, value }),
    bookmark: (topic) => record('bookmark', { topic, value: !stats.value.books.has(topic) }),
    visit: (topic, node = false) => record('visit', { topic, node }),
  }
}
