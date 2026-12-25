<script setup>
import { inject, ref } from 'vue'
import { Download, RotateCcw, LogOut, Moon, Bookmark, ArrowLeft } from '@lucide/vue'
const { progress: p, show, theme } = inject('atlas')
const emit = defineEmits(['close'])
const confirm = ref(false),
  email = ref(''),
  code = ref(''),
  sent = ref(false),
  busy = ref(false),
  msg = ref('')
async function run(fn) {
  busy.value = true
  msg.value = ''
  try {
    await fn()
  } catch (e) {
    msg.value = e.message
  } finally {
    busy.value = false
  }
}
function login() {
  run(async () => {
    if (!sent.value) {
      await p.auth('signInWithOtp', { email: email.value.trim() })
      sent.value = true
    } else {
      await p.auth('verifyOtp', {
        email: email.value.trim(),
        token: code.value.trim(),
        type: 'email',
      })
      sent.value = false
      code.value = ''
    }
  })
}
</script>
<template>
  <h3>{{ p.user ? 'Account' : 'Guest mode' }}</h3>
  <template v-if="p.user">
    <p>{{ p.user.email }}</p>
    <button class="secondary" @click="p.sync">Sync now</button>
    <button
      class="secondary"
      :disabled="busy"
      @click="run(() => p.auth('signOut', { scope: 'local' }))"
    >
      <LogOut /> Sign out
    </button>
    <button
      v-if="p.hasGuest"
      class="primary full"
      :disabled="busy || p.syncState === 'Syncing…'"
      @click="run(p.mergeGuest)"
    >
      Merge this device’s guest progress
    </button>
  </template>
  <template v-else>
    <p>Guest progress stays in this browser.</p>
    <template v-if="p.configured">
      <p>
        {{
          sent ? 'Enter the code sent to ' + email : 'Sign in or create an account to sync devices.'
        }}
      </p>
      <form @submit.prevent="login">
        <input
          v-if="sent"
          aria-label="Email code"
          inputmode="numeric"
          autocomplete="one-time-code"
          v-model="code"
          required
          placeholder="Email code"
        />
        <input
          v-else
          type="email"
          autocomplete="email"
          aria-label="Email"
          v-model="email"
          required
          placeholder="Email address"
        />
        <button class="primary" :disabled="busy">{{ sent ? 'Verify' : 'Send code' }}</button>
      </form>
      <button v-if="sent" @click="sent = false">Change email</button>
    </template>
    <p v-else>
      Account sync is off. The site owner can enable it with the Supabase setup in the project guide.
    </p>
  </template>
  <p role="status">{{ msg || p.syncState }}</p>
  <h3>Preferences</h3>
  <div class="divider line">
    <button @click="p.pref('theme', theme === 'dark' ? 'light' : 'dark')">
      <Moon /> Switch to {{ theme === 'dark' ? 'light' : 'dark' }} mode</button
    ><button @click="show('Bookmarks')"><Bookmark />Bookmarks</button>
  </div>
  <label class="divider line"
    >Daily questions<select
      :value="p.stats.prefs.goal"
      @change="p.pref('goal', +$event.target.value)"
    >
      <option v-for="n in [3, 5, 10, 15, 20, 50]" :key="n">{{ n }}</option>
    </select></label
  >
  <button class="secondary full" @click="p.saveFile"><Download />Export progress</button>
  <button class="secondary full" @click="confirm = !confirm"><RotateCcw />Reset progress</button>
  <template v-if="confirm">
    <p>
      This clears
      {{
        p.user
          ? 'all progress and preferences on this account across devices'
          : 'all guest progress and preferences in this browser'
      }}. This cannot be undone.
    </p>
    <div class="line">
      <button @click="confirm = false">Cancel</button
      ><button
        class="primary"
        @click="
          () => {
            p.reset()
            confirm = false
            emit('close')
          }
        "
      >
        Confirm reset
      </button>
    </div>
  </template>
  <div class="divider line">
    <button @click="show('Sources')">Sources & licenses</button><a href="#"><ArrowLeft />Portfolio</a>
  </div>
</template>
