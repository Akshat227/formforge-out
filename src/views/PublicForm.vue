<template>
  <div class="public-form-page">
    <div class="form-wrapper">
      <!-- Loading State -->
      <div v-if="loading" class="empty-state py-16 text-center">
        <div class="spinner spinner-lg" style="margin: 0 auto; color: var(--color-primary);"></div>
        <p class="mt-4 text-muted">Loading form...</p>
      </div>

      <!-- Closed Form Error -->
      <div v-else-if="error" class="card card-light error-card text-center py-12 fade-in-up">
        <div class="error-icon mb-4">🚫</div>
        <h2 class="error-title mb-2">Form Unavailable</h2>
        <p class="error-desc text-muted">{{ error }}</p>
      </div>

      <!-- Form Card -->
      <div v-else-if="form" class="public-card card card-light fade-in-up">
        <!-- Header -->
        <header class="public-header">
          <h1 class="public-title">{{ form.name }}</h1>
          <p v-if="form.description" class="public-desc">{{ form.description }}</p>
        </header>

        <hr class="header-divider" />

        <!-- Form Body -->
        <form @submit.prevent="handleSubmit" class="public-form-body">
          <FormField
            v-for="field in form.fields"
            :key="field.field_name"
            :field="field"
            v-model="formData[field.field_name]"
            :error="fieldErrors[field.field_name]"
            :light="true"
          />

          <!-- Form Actions -->
          <div class="form-footer mt-8">
            <button
              type="submit"
              class="btn btn-primary btn-lg w-full submit-btn"
              :disabled="submitting"
            >
              <span v-if="submitting" class="spinner"></span>
              <span v-else>Submit Response</span>
            </button>
          </div>
        </form>

        <footer class="public-footer text-center mt-6">
          <span class="powered-by">Powered by <strong>FormForge</strong></span>
        </footer>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FormField from '../components/FormField.vue'
import { useFormsStore } from '../stores/forms.js'

const route = useRoute()
const router = useRouter()
const formsStore = useFormsStore()

const formId = route.params.id
const form = ref(null)
const formData = reactive({})
const fieldErrors = reactive({})
const loading = ref(true)
const submitting = ref(false)
const error = ref(null)

onMounted(async () => {
  try {
    form.value = await formsStore.getPublicForm(formId)
    // Initialize form data fields
    if (form.value && form.value.fields) {
      form.value.fields.forEach(field => {
        if (field.field_type === 'multiselect') {
          formData[field.field_name] = []
        } else {
          formData[field.field_name] = ''
        }
      })
    }
  } catch (err) {
    if (err.response && err.response.status === 410) {
      error.value = 'This form is no longer accepting responses.'
    } else {
      error.value = 'The requested form could not be found.'
    }
  } finally {
    loading.value = false
  }
})

function validateForm() {
  let isValid = true
  // Clear previous errors
  Object.keys(fieldErrors).forEach(key => delete fieldErrors[key])

  if (!form.value || !form.value.fields) return isValid

  for (const field of form.value.fields) {
    const val = formData[field.field_name]
    
    // Required check
    if (field.is_required) {
      if (
        val === undefined ||
        val === null ||
        val === '' ||
        (Array.isArray(val) && val.length === 0)
      ) {
        fieldErrors[field.field_name] = `${field.field_label} is required`
        isValid = false
        continue
      }
    }

    // Email format check
    if (field.field_type === 'email' && val) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(val)) {
        fieldErrors[field.field_name] = 'Please enter a valid email address'
        isValid = false
      }
    }
  }

  return isValid
}

async function handleSubmit() {
  if (!validateForm()) return

  submitting.value = true
  try {
    await formsStore.submitForm(formId, formData)
    router.push(`/form/${formId}/success`)
  } catch (err) {
    const apiError = err.response?.data?.error || 'Submission failed. Please try again.'
    if (window.__formforge_toast) {
      window.__formforge_toast.addToast(apiError, 'error')
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.public-form-page {
  min-height: 100vh;
  background: var(--color-bg-light);
  color: var(--color-text-light);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: var(--space-8) var(--space-4);
}

.form-wrapper {
  width: 100%;
  max-width: 640px;
}

.public-card {
  border-radius: var(--radius-xl);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
  padding: var(--space-8);
}

.public-header {
  margin-bottom: var(--space-4);
}

.public-title {
  font-size: var(--font-size-3xl);
  font-weight: 800;
  color: var(--color-text-light);
  letter-spacing: -0.02em;
}

.public-desc {
  font-size: var(--font-size-base);
  color: var(--color-text-light-secondary);
  margin-top: var(--space-2);
  line-height: 1.6;
}

.header-divider {
  border: none;
  border-top: 1px solid var(--color-border-light);
  margin-bottom: var(--space-6);
}

.error-card {
  border-radius: var(--radius-xl);
}

.error-icon {
  font-size: 3rem;
}

.error-title {
  font-size: var(--font-size-xl);
  font-weight: 700;
  color: var(--color-text-light);
}

.powered-by {
  font-size: var(--font-size-xs);
  color: var(--color-text-light-muted);
}

.submit-btn {
  border-radius: var(--radius-lg);
  font-size: var(--font-size-base);
  padding: var(--space-4) var(--space-6);
}
</style>
