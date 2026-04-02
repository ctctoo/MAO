<script setup lang="ts">
import { computed } from "vue";
import { useToast } from "../composables/useToast";

const { state } = useToast();

const isVisible = computed(() => state.value.visible);
const message = computed(() => state.value.message);
const type = computed(() => state.value.type);
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="transform -translate-y-2 opacity-0"
      enter-to-class="transform translate-y-0 opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="transform translate-y-0 opacity-100"
      leave-to-class="transform -translate-y-2 opacity-0"
    >
      <div
        v-if="isVisible && message"
        class="fixed top-4 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg ring-1"
        :class="{
          'bg-emerald-500 text-white ring-emerald-400': type === 'success',
          'bg-rose-500 text-white ring-rose-400': type === 'error',
          'bg-blue-500 text-white ring-blue-400': type === 'info',
        }"
      >
        <span class="text-lg">
          {{ type === 'success' ? '🎉' : type === 'error' ? '⚠️' : 'ℹ️' }}
        </span>
        <span>{{ message }}</span>
      </div>
    </Transition>
  </Teleport>
</template>
