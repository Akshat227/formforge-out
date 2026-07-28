<template>
  <div class="admin-dashboard-layout">
    <AppHeader />

    <main class="dashboard-main">
      <div class="dashboard-container">
        <!-- Hero / Generator Section -->
        <section class="generator-section card fade-in-up">
          <div class="generator-header">
            <div>
              <h2 class="section-title">Create New Public Form</h2>
              <p class="section-subtitle">Select a form template type to generate an isolated, shareable public link.</p>
            </div>
            <span class="badge badge-active">Secure Internal Tool</span>
          </div>

          <form @submit.prevent="handleCreateForm" class="generator-form mt-6">
            <div class="form-row">
              <div class="form-col flex-1">
                <label for="template-select" class="label">Select Form Template</label>
                <select
                  id="template-select"
                  v-model="selectedTemplateId"
                  class="select animated-select"
                  required
                >
                  <option value="" disabled>-- Select predefined form template --</option>
                  <option
                    v-for="tpl in formsStore.templates"
                    :key="tpl.id"
                    :value="tpl.id"
                  >
                    {{ tpl.icon }} {{ tpl.name }} ({{ tpl.fieldCount }} fields)
                  </option>
                </select>
              </div>

              <div class="form-col flex-1">
                <label for="custom-name" class="label">Custom Form Title (Optional)</label>
                <input
                  id="custom-name"
                  v-model="customName"
                  type="text"
                  class="input"
                  placeholder="e.g. Annual Tech Symposium Registration"
                />
              </div>

              <div class="form-col flex-initial flex items-end">
                <button type="submit" class="btn btn-primary btn-lg" :disabled="creating || !selectedTemplateId">
                  <span v-if="creating" class="spinner"></span>
                  <template v-else>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    <span>Generate Link</span>
                  </template>
                </button>
              </div>
            </div>

            <!-- Preview Card for Selected Template -->
            <div v-if="selectedTemplate" class="template-preview mt-4 fade-in-up">
              <div class="preview-header">
                <span class="preview-icon">{{ selectedTemplate.icon }}</span>
                <div>
                  <h4 class="preview-title">{{ selectedTemplate.name }}</h4>
                  <p class="preview-desc">{{ selectedTemplate.description }}</p>
                </div>
              </div>
            </div>
          </form>
        </section>

        <!-- Active Forms List Section -->
        <section class="forms-section mt-8 fade-in-up fade-in-up-delay-1">
          <div class="section-top flex justify-between items-center mb-4">
            <div>
              <h3 class="section-title">Generated Public Forms</h3>
              <p class="section-subtitle">Manage form status, view submissions, and export data.</p>
            </div>
            <button @click="formsStore.fetchForms()" class="btn btn-ghost btn-sm" title="Refresh forms list">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
              </svg>
              <span>Refresh</span>
            </button>
          </div>

          <!-- Loading state -->
          <div v-if="formsStore.loading" class="empty-state">
            <div class="spinner spinner-lg" style="margin: 0 auto;"></div>
            <p class="mt-4">Loading active forms...</p>
          </div>

          <!-- Empty state -->
          <div v-else-if="formsStore.forms.length === 0" class="empty-state card">
            <div class="empty-state-icon">📋</div>
            <h4 class="empty-state-title">No Forms Created Yet</h4>
            <p>Select a template above and click "Generate Link" to create your first public form.</p>
          </div>

          <!-- Forms Table -->
          <div v-else class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Form Title & Template</th>
                  <th>Status</th>
                  <th>Submissions</th>
                  <th>Created Date</th>
                  <th>Public Share Link</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="form in formsStore.forms" :key="form.id">
                  <td>
                    <div class="form-info flex flex-col">
                      <router-link :to="`/admin/forms/${form.id}`" class="form-title-link">
                        {{ form.name }}
                      </router-link>
                      <span class="text-xs text-muted">ID: {{ form.id }}</span>
                    </div>
                  </td>
                  <td>
                    <span :class="['badge', form.is_active ? 'badge-active' : 'badge-inactive']">
                      {{ form.is_active ? 'Active' : 'Closed' }}
                    </span>
                  </td>
                  <td>
                    <span class="badge-count">{{ form.submission_count || 0 }}</span>
                  </td>
                  <td class="text-muted text-xs">
                    {{ formatDate(form.created_at) }}
                  </td>
                  <td>
                    <div class="link-box">
                      <input
                        type="text"
                        readonly
                        :value="getPublicUrl(form.id)"
                        class="input input-sm link-input"
                        @click="$event.target.select()"
                      />
                      <button
                        @click="copyPublicUrl(form.id)"
                        class="btn btn-ghost btn-sm"
                        title="Copy link to clipboard"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                  <td class="text-right">
                    <div class="actions-group justify-end flex gap-2">
                      <!-- View Submissions -->
                      <router-link
                        :to="`/admin/forms/${form.id}`"
                        class="btn btn-ghost btn-sm"
                        title="View submissions"
                      >
                        Submissions
                      </router-link>

                      <!-- Toggle Active -->
                      <button
                        @click="handleToggle(form)"
                        class="btn btn-ghost btn-sm"
                        :title="form.is_active ? 'Disable Form' : 'Enable Form'"
                      >
                        {{ form.is_active ? 'Pause' : 'Resume' }}
                      </button>

                      <!-- Delete -->
                      <button
                        @click="promptDelete(form)"
                        class="btn btn-danger btn-sm"
                        title="Delete form"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>

    <!-- Delete Confirmation Modal -->
    <ConfirmDialog
      :show="showDeleteDialog"
      title="Delete Form?"
      :message="`Are you sure you want to delete '${formToDelete?.name}'? This will permanently delete all submissions collected for this form.`"
      confirmText="Delete Form"
      type="danger"
      @confirm="confirmDelete"
      @cancel="showDeleteDialog = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppHeader from '../components/AppHeader.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { useFormsStore } from '../stores/forms.js'

const formsStore = useFormsStore()

const selectedTemplateId = ref('')
const customName = ref('')
const creating = ref(false)

const showDeleteDialog = ref(false)
const formToDelete = ref(null)

onMounted(() => {
  formsStore.fetchTemplates()
  formsStore.fetchForms()
})

const selectedTemplate = computed(() => {
  return formsStore.templates.find(t => t.id === selectedTemplateId.value)
})

async function handleCreateForm() {
  if (!selectedTemplateId.value) return

  creating.value = true
  try {
    const newForm = await formsStore.createForm(selectedTemplateId.value, customName.value.trim() || undefined)
    notify(`Form '${newForm.name}' generated successfully!`)
    customName.value = ''
    selectedTemplateId.value = ''
  } catch (err) {
    notify(err.response?.data?.error || 'Failed to create form', 'error')
  } finally {
    creating.value = false
  }
}

async function handleToggle(form) {
  try {
    const updated = await formsStore.toggleForm(form.id)
    const statusText = updated.is_active ? 'enabled' : 'disabled'
    notify(`Form '${form.name}' is now ${statusText}.`)
  } catch (err) {
    notify('Failed to update form status', 'error')
  }
}

function promptDelete(form) {
  formToDelete.value = form
  showDeleteDialog.value = true
}

async function confirmDelete() {
  if (!formToDelete.value) return
  const name = formToDelete.value.name
  try {
    await formsStore.deleteForm(formToDelete.value.id)
    notify(`Form '${name}' deleted successfully.`)
  } catch (err) {
    notify('Failed to delete form', 'error')
  } finally {
    showDeleteDialog.value = false
    formToDelete.value = null
  }
}

function getPublicUrl(id) {
  return `${window.location.origin}/form/${id}`
}

function copyPublicUrl(id) {
  const url = getPublicUrl(id)
  navigator.clipboard.writeText(url)
  notify('Public form URL copied to clipboard!')
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function notify(msg, type = 'success') {
  if (window.__formforge_toast) {
    window.__formforge_toast.addToast(msg, type)
  }
}
</script>

<style scoped>
.admin-dashboard-layout {
  min-height: 100vh;
  background: var(--color-bg-dark);
}

.dashboard-main {
  padding: var(--space-8) var(--space-6);
}

.dashboard-container {
  max-width: 1280px;
  margin: 0 auto;
}

.section-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--color-text-dark);
}

.section-subtitle {
  font-size: var(--font-size-sm);
  color: var(--color-text-dark-muted);
}

.generator-section {
  border-color: var(--color-border-dark-2);
}

.generator-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.form-row {
  display: flex;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.form-col {
  display: flex;
  flex-direction: column;
}

.flex-1 { flex: 1; min-width: 260px; }

.template-preview {
  background: var(--color-surface-dark-2);
  border: 1px solid var(--color-border-dark);
  border-radius: var(--radius-md);
  padding: var(--space-4);
}

.preview-header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.preview-icon {
  font-size: 1.5rem;
}

.preview-title {
  font-weight: 600;
  font-size: var(--font-size-base);
  color: var(--color-text-dark);
}

.preview-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-dark-secondary);
}

.form-title-link {
  font-weight: 600;
  color: var(--color-text-dark);
  font-size: var(--font-size-base);
}

.form-title-link:hover {
  color: var(--color-primary);
}

.link-box {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 260px;
}

.link-input {
  font-size: var(--font-size-xs);
  padding: var(--space-1) var(--space-2);
  background: var(--color-surface-dark-2);
  border-color: var(--color-border-dark);
}
</style>
