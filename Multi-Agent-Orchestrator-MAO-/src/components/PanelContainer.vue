<script setup lang="ts">
import { computed } from "vue";
import { useUIStore } from "../stores/ui";
import ApiSettings from "./ApiSettings.vue";
import SkillManager from "./SkillManager.vue";
import GlobalSettings from "./GlobalSettings.vue";

const uiStore = useUIStore();

const panelTitle = computed(() => {
  switch (uiStore.activePanel) {
    case "api-config":
      return "API 配置";
    case "skills":
      return "技能中心";
    case "settings":
      return "全局设置";
    default:
      return "";
  }
});

const showPanel = computed(() => uiStore.activePanel !== null);

function closePanel(): void {
  uiStore.closePanel();
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="showPanel"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      @click.self="closePanel"
    >
      <section
        class="relative h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl ring-1 ring-slate-700 animate-fade-in-up"
      >
        <header class="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 class="text-xl font-semibold text-white">{{ panelTitle }}</h2>
          <button
            type="button"
            class="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            @click="closePanel"
          >
            <span class="text-xl">×</span>
          </button>
        </header>

        <main class="h-[calc(100%-72px)] overflow-y-auto p-6">
          <ApiSettings v-if="uiStore.activePanel === 'api-config'" :model-value="showPanel" @update:model-value="closePanel" />
          <SkillManager v-else-if="uiStore.activePanel === 'skills'" />
          <GlobalSettings v-else-if="uiStore.activePanel === 'settings'" />
        </main>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.animate-fade-in-up {
  animation: fade-in-up 0.3s ease-out;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
