<template>
  <div class="success-page">
    <div class="success-card card card-light fade-in-up">
      <div class="checkmark-wrapper mb-6">
        <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle class="checkmark-circle" cx="26" cy="26" r="25" fill="none"/>
          <path class="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
      </div>

      <h1 class="success-title mb-2">Response Submitted!</h1>
      <p class="success-desc text-muted mb-8">
        Thank you! Your information has been recorded successfully.
      </p>

      <button @click="submitAnother" class="btn btn-ghost btn-sm text-light">
        Submit another response
      </button>

      <footer class="mt-8 text-xs text-muted">
        <span>FormForge</span>
      </footer>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const formId = route.params.id

function submitAnother() {
  router.push(`/form/${formId}`)
}
</script>

<style scoped>
.success-page {
  min-height: 100vh;
  background: var(--color-bg-light);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
}

.success-card {
  max-width: 480px;
  width: 100%;
  text-align: center;
  padding: var(--space-10) var(--space-8);
  border-radius: var(--radius-xl);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
}

.success-title {
  font-size: var(--font-size-2xl);
  font-weight: 800;
  color: var(--color-text-light);
}

.success-desc {
  font-size: var(--font-size-base);
  color: var(--color-text-light-secondary);
}

/* SVG Checkmark Animation */
.checkmark-wrapper {
  display: inline-block;
}

.checkmark {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  display: block;
  stroke-width: 3;
  stroke: var(--color-success);
  stroke-miterlimit: 10;
  box-shadow: inset 0px 0px 0px var(--color-success);
  animation: fill .4s ease-in-out .4s forwards, scale .3s ease-in-out .9s both;
}

.checkmark-circle {
  stroke-dasharray: 166;
  stroke-dashoffset: 166;
  stroke-width: 3;
  stroke-miterlimit: 10;
  stroke: var(--color-success);
  fill: none;
  animation: stroke 0.6s cubic-bezier(0.65, 0, 0.45, 1) forwards;
}

.checkmark-check {
  transform-origin: 50% 50%;
  stroke-dasharray: 48;
  stroke-dashoffset: 48;
  animation: stroke 0.3s cubic-bezier(0.65, 0, 0.45, 1) 0.8s forwards;
}

@keyframes stroke {
  100% {
    stroke-dashoffset: 0;
  }
}

@keyframes scale {
  0%, 100% {
    transform: none;
  }
  50% {
    transform: scale3d(1.1, 1.1, 1);
  }
}

@keyframes fill {
  100% {
    box-shadow: inset 0px 0px 0px 36px rgba(34, 197, 94, 0.1);
  }
}
</style>
