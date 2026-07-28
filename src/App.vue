<script setup>
import { computed, onMounted, ref } from 'vue'
const route = ref(location.pathname), authenticated = ref(false), loading = ref(true), forms = ref([]), error = ref('')
const templates = { membership: ['Membership application', 'Find the next builders for the E-Cell community.'], event: ['Event registration', 'A frictionless signup for an E-Cell event.'], mentor: ['Mentor application', 'Invite experienced operators into the builder network.'] }
const isPublic = computed(() => route.value.startsWith('/f/')), token = computed(() => route.value.split('/')[2])
const api = async (path, options = {}) => { const res = await fetch(`/api${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options }); const body = res.status === 204 ? null : await res.json(); if (!res.ok) throw new Error(body?.error || 'Something went wrong.'); return body }
async function loadAdmin() { try { const me = await api('/auth/me'); authenticated.value = me.authenticated; if (me.authenticated) { email.value = me.email; forms.value = await api('/forms') } } finally { loading.value = false } }
onMounted(async () => { if (isPublic.value) await loadPublic(); else await loadAdmin() })
const email = ref(''), password = ref('')
async function login() { error.value = ''; try { await api('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.value, password: password.value }) }); authenticated.value = true; forms.value = await api('/forms') } catch (e) { error.value = e.message } }
async function logout() { error.value = ''; try { await api('/auth/logout', { method: 'POST' }); authenticated.value = false; forms.value = []; email.value = ''; password.value = '' } catch (e) { error.value = e.message } }
const settingsOpen = ref(false), currentPassword = ref(''), newAdminEmail = ref(''), newAdminPassword = ref(''), savingCredentials = ref(false)
async function changeCredentials() { error.value = ''; savingCredentials.value = true; try { await api('/auth/credentials', { method: 'PATCH', body: JSON.stringify({ email: newAdminEmail.value, currentPassword: currentPassword.value, newPassword: newAdminPassword.value }) }); notice.value = 'Admin credentials updated.'; settingsOpen.value = false; currentPassword.value = ''; newAdminPassword.value = ''; email.value = newAdminEmail.value } catch (e) { error.value = e.message } finally { savingCredentials.value = false } }
const type = ref('membership'), title = ref(''), creating = ref(false)
async function createForm() { error.value = ''; creating.value = true; try { const created = await api('/forms', { method: 'POST', body: JSON.stringify({ type: type.value, title: title.value }) }); forms.value.unshift(created); title.value = '' } catch (e) { error.value = e.message } finally { creating.value = false } }
async function toggle(form) { try { const changed = await api(`/forms/${form.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: form.status === 'open' ? 'closed' : 'open' }) }); Object.assign(form, changed) } catch (e) { error.value = e.message } }
const notice = ref('')
async function copy(link) {
  error.value = ''; notice.value = ''
  try {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable')
      await navigator.clipboard.writeText(link)
    } catch {
      const area = document.createElement('textarea'); area.value = link; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.appendChild(area); area.select()
      if (!document.execCommand('copy')) throw new Error('Your browser blocked clipboard access.')
      area.remove()
    }
    notice.value = 'Public link copied.'
  } catch (e) { error.value = `Could not copy the link. Open it directly instead. (${e.message})` }
}
const publicForm = ref(null), answers = ref({}), submitted = ref(false), submitting = ref(false)
async function loadPublic() { loading.value = true; try { publicForm.value = await api(`/public/forms/${token.value}`); } catch (e) { error.value = e.message } finally { loading.value = false } }
async function submit() { error.value = ''; submitting.value = true; try { await api(`/public/forms/${token.value}/submit`, { method: 'POST', body: JSON.stringify({ answers: answers.value, website: answers.value.website || '' }) }); submitted.value = true } catch (e) { error.value = e.message } finally { submitting.value = false } }
</script>

<template>
  <main v-if="isPublic" class="public-shell"><div class="public-brand"><span class="brand-mark">E</span><b>E-CELL</b><i>FORM</i></div>
    <section v-if="loading" class="form-card">Loading your form…</section>
    <section v-else-if="error" class="form-card error-state"><span class="kicker">Unavailable</span><h1>{{ error }}</h1><p>The link may be closed or no longer active.</p></section>
    <form v-else-if="!submitted" class="form-card" @submit.prevent="submit"><span class="kicker">E-Cell NIET</span><h1>{{ publicForm.title }}</h1><p>{{ publicForm.description }}</p><label v-for="field in publicForm.fields" :key="field.key">{{ field.label }} <em v-if="field.required">*</em><select v-if="field.type === 'select'" v-model="answers[field.key]" :required="field.required"><option value="" disabled>Select one</option><option v-for="item in field.options" :key="item">{{ item }}</option></select><textarea v-else-if="field.type === 'textarea'" v-model="answers[field.key]" :required="field.required" rows="4" /><input v-else v-model="answers[field.key]" :type="field.type" :required="field.required" /></label><input v-model="answers.website" class="honeypot" tabindex="-1" autocomplete="off" /><button class="primary" :disabled="submitting">{{ submitting ? 'Sending…' : 'Submit response' }} <span>→</span></button><small>Your response is sent directly to the E-Cell team.</small></form>
    <section v-else class="form-card success"><span class="kicker">Received</span><h1>Thanks for sharing.</h1><p>Your response has been safely recorded. We’ll be in touch if there’s a next step.</p></section>
  </main>
  <main v-else class="admin-shell"><header><a class="brand" href="/">FORM<span>FORGE</span><small>ECELL / INTERNAL</small></a><div v-if="authenticated" class="header-actions"><div class="secure"><span></span> SECURE ADMIN</div><button class="logout" @click="settingsOpen = true; newAdminEmail = email">Account</button><button class="logout" @click="logout">Log out</button></div></header>
    <section v-if="loading" class="loading">Loading workspace…</section>
    <section v-else-if="!authenticated" class="login-panel"><div class="login-copy"><span class="kicker">Private workspace</span><h1>Build forms that <i>move</i> ideas forward.</h1><p>Create focused public forms and route every verified response into its own Google Sheet.</p><div class="line"></div><small>Only authorised E-Cell administrators can enter this workspace.</small></div><form class="login-form" @submit.prevent="login"><span class="kicker">Administrator sign in</span><label>Work email<input v-model="email" type="email" required autocomplete="email" /></label><label>Password<input v-model="password" type="password" required autocomplete="current-password" /></label><p v-if="error" class="error">{{ error }}</p><button class="primary">Enter workspace <span>→</span></button></form></section>
    <template v-else><section class="hero"><span class="kicker">Form operations / 2026</span><h1>One link. <i>Zero</i> spreadsheet<br />wrangling.</h1><p>Create a focused form in seconds. Every response lands safely in a dedicated Excel workbook.</p></section><section class="composer"><div><span class="kicker">New public form</span><h2>Choose a starting point.</h2></div><div class="controls"><label>Template<select v-model="type"><option v-for="([label], key) in templates" :key="key" :value="key">{{ label }}</option></select></label><label>Internal title <input v-model="title" :placeholder="templates[type][0]" /></label><button class="primary" :disabled="creating" @click="createForm">{{ creating ? 'Creating…' : 'Generate link' }} <span>→</span></button></div><p class="template-note">{{ templates[type][1] }} A new Excel workbook is created automatically.</p></section><p v-if="error" class="error">{{ error }}</p><p v-if="notice" style="color:#248438;font-size:.8rem">{{ notice }}</p><section class="form-list"><div class="list-heading"><span class="kicker">Active inventory</span><h2>Forms in circulation <b>{{ forms.filter(f => f.status === 'open').length }}</b></h2></div><article v-for="form in forms" :key="form.id" class="form-row"><div class="form-number">{{ String(forms.indexOf(form)+1).padStart(2,'0') }}</div><div><h3>{{ form.title }}</h3><p>{{ form.type }} · Created {{ new Date(form.createdAt).toLocaleDateString() }}</p></div><div class="form-actions"><span :class="['status', form.status]">{{ form.status }}</span><a class="link-btn" :href="`/f/${form.token}`" target="_blank" rel="noopener">Open form ↗</a><button class="link-btn" @click="copy(`${location.origin}/f/${form.token}`)">Copy link</button><a class="link-btn" :href="`/api/forms/${form.id}/export`">Excel ↓</a><button class="link-btn" @click="toggle(form)">{{ form.status === 'open' ? 'Close' : 'Reopen' }}</button></div></article><p v-if="!forms.length" class="empty">No forms yet. Choose a template above to launch your first one.</p></section><div v-if="settingsOpen" class="settings-backdrop"><form class="settings-card" @submit.prevent="changeCredentials"><span class="kicker">Account security</span><h2>Change admin login</h2><p>Confirm your current password, then set the new email and password.</p><label>New email<input v-model="newAdminEmail" type="email" required /></label><label>Current password<input v-model="currentPassword" type="password" required autocomplete="current-password" /></label><label>New password <small>At least 10 characters</small><input v-model="newAdminPassword" type="password" minlength="10" required autocomplete="new-password" /></label><div class="settings-actions"><button class="link-btn" type="button" @click="settingsOpen = false">Cancel</button><button class="primary" :disabled="savingCredentials">{{ savingCredentials ? 'Saving…' : 'Update login' }}</button></div></form></div></template>
  </main>
</template>

<style scoped>
.header-actions { display: flex; align-items: center; gap: 1rem; }
.logout { border: 1px solid #e7e0d8; background: transparent; border-radius: 3px; color: #17130f; padding: .45rem .65rem; text-transform: uppercase; font: 500 .62rem 'DM Mono', monospace; letter-spacing: .08em; }
.logout:hover { border-color: #e01e2b; color: #e01e2b; }
.settings-backdrop { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center; padding: 1.5rem; background: rgba(23, 19, 15, .45); }
.settings-card { width: min(100%, 480px); display: grid; gap: 1rem; background: #fff; border: 1px solid #e7e0d8; padding: 2rem; box-shadow: 0 24px 60px -20px rgba(0,0,0,.45); }
.settings-card p { color: #665f58; font-size: .84rem; margin: 0; }.settings-card label { display: grid; gap: .4rem; font-size: .78rem; font-weight: 600; }.settings-card label small { color: #665f58; font-weight: 400; }.settings-actions { display: flex; justify-content: flex-end; gap: 1rem; align-items: center; margin-top: .5rem; }
</style>
