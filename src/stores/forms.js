import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

export const useFormsStore = defineStore('forms', () => {
  const templates = ref([])
  const forms = ref([])
  const loading = ref(false)
  const error = ref(null)

  /**
   * Fetch all available form templates.
   */
  async function fetchTemplates() {
    try {
      const res = await axios.get('/api/templates')
      templates.value = res.data
    } catch (err) {
      console.error('Failed to fetch templates:', err)
      error.value = 'Failed to load form templates'
    }
  }

  /**
   * Fetch all created forms (admin).
   */
  async function fetchForms() {
    loading.value = true
    error.value = null
    try {
      const res = await axios.get('/api/forms')
      forms.value = res.data
    } catch (err) {
      console.error('Failed to fetch forms:', err)
      error.value = 'Failed to load forms'
    } finally {
      loading.value = false
    }
  }

  /**
   * Create a new form from a template.
   */
  async function createForm(templateId, name) {
    const res = await axios.post('/api/forms', { template_id: templateId, name })
    forms.value.unshift(res.data)
    return res.data
  }

  /**
   * Get form details by ID (admin).
   */
  async function getForm(id) {
    const res = await axios.get(`/api/forms/${id}`)
    return res.data
  }

  /**
   * Get public form structure (no auth).
   */
  async function getPublicForm(id) {
    const res = await axios.get(`/api/forms/${id}/public`)
    return res.data
  }

  /**
   * Submit form data (public).
   */
  async function submitForm(id, data) {
    const res = await axios.post(`/api/forms/${id}/submit`, { data })
    return res.data
  }

  /**
   * Get submissions for a form (admin).
   */
  async function getSubmissions(id, page = 1, limit = 50) {
    const res = await axios.get(`/api/forms/${id}/submissions`, {
      params: { page, limit },
    })
    return res.data
  }

  /**
   * Toggle form active/inactive.
   */
  async function toggleForm(id) {
    const res = await axios.patch(`/api/forms/${id}/toggle`)
    const idx = forms.value.findIndex(f => f.id === id)
    if (idx !== -1) {
      forms.value[idx].is_active = res.data.is_active
    }
    return res.data
  }

  /**
   * Delete a form.
   */
  async function deleteForm(id) {
    await axios.delete(`/api/forms/${id}`)
    forms.value = forms.value.filter(f => f.id !== id)
  }

  /**
   * Export form submissions as Excel (.xlsx).
   */
  async function exportExcel(id) {
    const res = await axios.get(`/api/forms/${id}/export/excel`, {
      responseType: 'blob',
    })
    return res.data
  }

  /**
   * Export form submissions to Google Sheets.
   */
  async function exportSheets(id) {
    const res = await axios.post(`/api/forms/${id}/export/sheets`)
    return res.data
  }

  return {
    templates,
    forms,
    loading,
    error,
    fetchTemplates,
    fetchForms,
    createForm,
    getForm,
    getPublicForm,
    submitForm,
    getSubmissions,
    toggleForm,
    deleteForm,
    exportExcel,
    exportSheets,
  }
})
