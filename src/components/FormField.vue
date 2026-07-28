<template>
  <div class="form-field" :class="{ 'form-field-light': light }">
    <label :for="fieldId" class="label" :class="{ 'label-light': light }">
      {{ field.field_label }}
      <span v-if="field.is_required" class="required">*</span>
    </label>

    <!-- Text / Email / Tel / Number -->
    <input
      v-if="isInputType"
      :id="fieldId"
      :type="field.field_type"
      :placeholder="field.placeholder"
      :required="!!field.is_required"
      :value="modelValue"
      class="input"
      :class="{ 'input-light': light }"
      @input="$emit('update:modelValue', $event.target.value)"
    />

    <!-- Textarea -->
    <textarea
      v-else-if="field.field_type === 'textarea'"
      :id="fieldId"
      :placeholder="field.placeholder"
      :required="!!field.is_required"
      :value="modelValue"
      class="textarea"
      :class="{ 'textarea-light': light }"
      rows="4"
      @input="$emit('update:modelValue', $event.target.value)"
    ></textarea>

    <!-- Select -->
    <select
      v-else-if="field.field_type === 'select'"
      :id="fieldId"
      :required="!!field.is_required"
      :value="modelValue"
      class="select"
      :class="{ 'select-light': light }"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option value="" disabled>Select an option</option>
      <option v-for="opt in parsedOptions" :key="opt" :value="opt">{{ opt }}</option>
    </select>

    <!-- Multi-select (checkboxes) -->
    <div v-else-if="field.field_type === 'multiselect'" class="multiselect-group">
      <label
        v-for="opt in parsedOptions"
        :key="opt"
        class="multiselect-item"
        :class="{ 'multiselect-item-light': light, 'multiselect-item-checked': (modelValue || []).includes(opt) }"
      >
        <input
          type="checkbox"
          :value="opt"
          :checked="(modelValue || []).includes(opt)"
          @change="handleMultiSelect(opt, $event.target.checked)"
          class="multiselect-checkbox"
        />
        <span class="multiselect-label">{{ opt }}</span>
      </label>
    </div>

    <!-- Rating (star buttons) -->
    <div v-else-if="field.field_type === 'rating'" class="rating-group">
      <button
        v-for="star in 5"
        :key="star"
        type="button"
        class="rating-star"
        :class="{ 'rating-star-active': star <= (modelValue || 0), 'rating-star-light': light }"
        @click="$emit('update:modelValue', star)"
        :aria-label="`Rate ${star} out of 5`"
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" stroke="none">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      </button>
    </div>

    <!-- Validation error -->
    <p v-if="error" class="field-error">{{ error }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  field: { type: Object, required: true },
  modelValue: { default: '' },
  light: { type: Boolean, default: false },
  error: { type: String, default: null },
})

const emit = defineEmits(['update:modelValue'])

const fieldId = computed(() => `field-${props.field.field_name}`)

const isInputType = computed(() =>
  ['text', 'email', 'tel', 'number', 'url'].includes(props.field.field_type)
)

const parsedOptions = computed(() => {
  if (!props.field.field_options) return []
  if (Array.isArray(props.field.field_options)) return props.field.field_options
  try {
    return JSON.parse(props.field.field_options)
  } catch {
    return []
  }
})

function handleMultiSelect(opt, checked) {
  const current = Array.isArray(props.modelValue) ? [...props.modelValue] : []
  if (checked) {
    current.push(opt)
  } else {
    const idx = current.indexOf(opt)
    if (idx > -1) current.splice(idx, 1)
  }
  emit('update:modelValue', current)
}
</script>

<style scoped>
.form-field {
  margin-bottom: var(--space-5);
}

/* ─── Multiselect ───── */
.multiselect-group {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.multiselect-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border-dark);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-fast);
  font-size: var(--font-size-sm);
  background: var(--color-surface-dark);
  color: var(--color-text-dark-secondary);
  user-select: none;
}

.multiselect-item:hover {
  border-color: var(--color-border-dark-2);
  background: var(--color-surface-dark-2);
}

.multiselect-item-checked {
  border-color: var(--color-primary) !important;
  background: rgba(220, 38, 38, 0.1) !important;
  color: var(--color-primary) !important;
}

.multiselect-item-light {
  background: var(--color-surface-light);
  border-color: var(--color-border-light);
  color: var(--color-text-light-secondary);
}

.multiselect-item-light:hover {
  border-color: var(--color-border-light-2);
}

.multiselect-checkbox {
  accent-color: var(--color-primary);
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* ─── Rating Stars ───── */
.rating-group {
  display: flex;
  gap: var(--space-1);
}

.rating-star {
  background: none;
  border: none;
  cursor: pointer;
  color: var(--color-border-dark-2);
  transition: all var(--transition-fast);
  padding: var(--space-1);
  border-radius: var(--radius-sm);
}

.rating-star:hover {
  transform: scale(1.2);
}

.rating-star-active {
  color: #F59E0B;
}

.rating-star-light {
  color: var(--color-border-light-2);
}

/* ─── Error ───── */
.field-error {
  margin-top: var(--space-1);
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  font-weight: 500;
}
</style>
