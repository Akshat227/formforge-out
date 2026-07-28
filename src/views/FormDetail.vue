<template>
  <div class="form-detail-layout">
    <AppHeader />

    <main class="detail-main">
      <div class="detail-container">
        <!-- Back Link -->
        <router-link to="/admin/dashboard" class="back-link mb-4 inline-flex items-center gap-2 text-sm">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          <span>Back to Dashboard</span>
        </router-link>

        <!-- Loading State -->
        <div v-if="loading" class="empty-state">
          <div class="spinner spinner-lg" style="margin: 0 auto;"></div>
          <p class="mt-4">Loading form details & submissions...</p>
        </div>

        <!-- Form Details & Submissions Header -->
        <div v-else-if="form" class="content-wrapper">
          <div class="detail-header card mb-6 fade-in-up">
            <div class="header-top flex justify-between items-start flex-wrap gap-4">
              <div>
                <div class="flex items-center gap-3">
                  <h1 class="form-name">{{ form.name }}</h1>
                  <span :class="['badge', form.is_active ? 'badge-active' : 'badge-inactive']">
                    {{ form.is_active ? 'Active' : 'Closed' }}
                  </span>
                </div>
                <p class="form-desc text-muted text-sm mt-1">{{ form.description }}</p>
                <div class="meta-row flex gap-4 text-xs text-muted mt-3">
                  <span>Created: {{ formatDate(form.created_at) }}</span>
                  <span>•</span>
                  <span>Form ID: <code>{{ form.id }}</code></span>
                </div>
              </div>

              <!-- Export Actions -->
              <div class="export-actions flex gap-2 flex-wrap">
                <!-- Download Excel Sheet -->
                <button
                  @click="handleExportExcel"
                  class="btn btn-ghost"
                  :disabled="exportingExcel || submissions.length === 0"
                  title="Download .xlsx Excel file"
                >
                  <span v-if="exportingExcel" class="spinner"></span>
                  <template v-else>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                      <polyline points="14 2 14 8 20 8"></polyline>
                      <line x1="16" y1="13" x2="8" y2="13"></line>
                      <line x1="16" y1="17" x2="8" y2="17"></line>
                      <polyline points="10 9 9 9 8 9"></polyline>
                    </svg>
                    <span>Download Excel (.xlsx)</span>
                  </template>
                </button>

                <!-- Push to Google Sheets -->
                <button
                  @click="handleExportSheets"
                  class="btn btn-primary"
                  :disabled="exportingSheets || submissions.length === 0"
                  title="Export data to Google Spreadsheet"
                >
                  <span v-if="exportingSheets" class="spinner"></span>
                  <template v-else>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="3" y1="9" x2="21" y2="9"></line>
                      <line x1="3" y1="15" x2="21" y2="15"></line>
                      <line x1="9" y1="3" x2="9" y2="21"></line>
                      <line x1="15" y1="3" x2="15" y2="21"></line>
                    </svg>
                    <span>Sync Google Sheet</span>
                  </template>
                </button>
              </div>
            </div>

            <!-- Google Sheet Link Banner if exists -->
            <div v-if="googleSheetUrl" class="sheets-banner mt-4 p-3 rounded-md flex items-center justify-between text-sm">
              <span class="flex items-center gap-2">
                🟢 Google Sheet Connected:
                <a :href="googleSheetUrl" target="_blank" class="font-semibold underline">
                  Open Spreadsheet ↗
                </a>
              </span>
            </div>
          </div>

          <!-- Submissions Table Section -->
          <div class="submissions-section card fade-in-up fade-in-up-delay-1">
            <div class="section-header flex justify-between items-center mb-4">
              <h3 class="section-title">
                Submissions Collected
                <span class="badge-count ml-2">{{ pagination.total }}</span>
              </h3>
              <button @click="loadSubmissions" class="btn btn-ghost btn-sm">Refresh Data</button>
            </div>

            <!-- Empty Submissions -->
            <div v-if="submissions.length === 0" class="empty-state py-12">
              <div class="empty-state-icon">📥</div>
              <h4 class="empty-state-title">No Submissions Recorded Yet</h4>
              <p class="text-sm">Share the public link to start collecting responses.</p>
              <div class="mt-4">
                <input
                  type="text"
                  readonly
                  :value="publicUrl"
                  class="input input-sm link-input text-center inline-block"
                  style="max-width: 360px;"
                  @click="$event.target.select()"
                />
              </div>
            </div>

            <!-- Submissions Table -->
            <div v-else class="table-wrapper">
              <table class="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th v-for="field in form.fields" :key="field.id">
                      {{ field.field_label }}
                    </th>
                    <th>Submitted At</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(sub, idx) in submissions" :key="sub.id">
                    <td class="text-muted text-xs font-mono">{{ (pagination.page - 1) * pagination.limit + idx + 1 }}</td>
                    <td v-for="field in form.fields" :key="field.id">
                      <div class="cell-content">
                        {{ formatFieldValue(sub.data[field.field_name]) }}
                      </div>
                    </td>
                    <td class="text-muted text-xs whitespace-nowrap">
                      {{ formatDateTime(sub.submitted_at) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Pagination Controls -->
            <div v-if="pagination.totalPages > 1" class="pagination-controls flex justify-between items-center mt-4 text-sm">
              <span class="text-muted">
                Showing page {{ pagination.page }} of {{ pagination.totalPages }} ({{ pagination.total }} total)
              </span>
              <div class="flex gap-2">
                <button
                  class="btn btn-ghost btn-sm"
                  :disabled="pagination.page === 1"
                  @click="changePage(pagination.page - 1)"
                >
                  Previous
                </button>
                <button
                  class="btn btn-ghost btn-sm"
                  :disabled="pagination.page === pagination.totalPages"
                  @click="changePage(pagination.page + 1)"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import { useFormsStore } from '../stores/forms.js'

const route = useRoute()
const formsStore = useFormsStore()

const formId = route.params.id
const form = ref(null)
const submissions = ref([])
const pagination = ref({ page: 1, limit: 50, total: 0, totalPages: 1 })
const loading = ref(true)
const exportingExcel = ref(false)
const exportingSheets = ref(false)
const googleSheetUrl = ref(null)

const publicUrl = computed(() => `${window.location.origin}/form/${formId}`)

onMounted(async () => {
  await loadFormDetails()
  await loadSubmissions()
})

async function loadFormDetails() {
  try {
    form.value = await formsStore.getForm(formId)
    if (form.value.google_sheet_id) {
      googleSheetUrl.value = `https://docs.google.com/spreadsheets/d/${form.value.google_sheet_id}`
    }
  } catch (err) {
    notify('Failed to load form details', 'error')
  }
}

async function loadSubmissions(page = 1) {
  loading.value = true
  try {
    const res = await formsStore.getSubmissions(formId, page)
    submissions.value = res.submissions
    pagination.value = res.pagination
  } catch (err) {
    notify('Failed to load submissions', 'error')
  } finally {
    loading.value = false
  }
}

function changePage(newPage) {
  loadSubmissions(newPage)
}

async function handleExportExcel() {
  exportingExcel.value = true
  try {
    const blob = await formsStore.exportExcel(formId)
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${form.value.name.replace(/[^a-zA-Z0-9]/g, '_')}_submissions.xlsx`
    a.click()
    window.URL.revokeObjectURL(url)
    notify('Excel sheet downloaded successfully!')
  } catch (err) {
    notify('Failed to export Excel file', 'error')
  } finally {
    exportingExcel.value = false
  }
}

async function handleExportSheets() {
  exportingSheets.value = true
  try {
    const res = await formsStore.exportSheets(formId)
    googleSheetUrl.value = res.sheetUrl
    notify('Submissions successfully synced to Google Sheets!')
  } catch (err) {
    notify(err.response?.data?.error || 'Failed to export to Google Sheets', 'error')
  } finally {
    exportingSheets.value = false
  }
}

function formatFieldValue(val) {
  if (val === undefined || val === null || val === '') return '-'
  if (Array.isArray(val)) return val.join(', ')
  return String(val)
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString()
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString()
}

function notify(msg, type = 'success') {
  if (window.__formforge_toast) {
    window.__formforge_toast.addToast(msg, type)
  }
}
</script>

<style scoped>
.form-detail-layout {
  min-height: 100vh;
  background: var(--color-bg-dark);
}

.detail-main {
  padding: var(--space-8) var(--space-6);
}

.detail-container {
  max-width: 1280px;
  margin: 0 auto;
}

.form-name {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text-dark);
}

.sheets-banner {
  background: rgba(34, 197, 94, 0.1);
  border: 1px solid rgba(34, 197, 94, 0.3);
  color: var(--color-success);
}

.cell-content {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
