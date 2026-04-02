import { defineStore } from "pinia";
import { ref, computed } from "vue";

export type ActivePanel = "agents" | "api-config" | "skills" | "settings" | null;

export const useUIStore = defineStore("ui", () => {
  const sidebarExpanded = ref(false);
  const activePanel = ref<ActivePanel>(null);

  const isPanelOpen = computed(() => activePanel.value !== null);

  function toggleSidebar(): void {
    sidebarExpanded.value = !sidebarExpanded.value;
  }

  function expandSidebar(): void {
    sidebarExpanded.value = true;
  }

  function collapseSidebar(): void {
    sidebarExpanded.value = false;
  }

  function setActivePanel(panel: ActivePanel): void {
    activePanel.value = panel;
  }

  function togglePanel(panel: ActivePanel): void {
    if (activePanel.value === panel) {
      activePanel.value = null;
    } else {
      activePanel.value = panel;
    }
  }

  function closePanel(): void {
    activePanel.value = null;
  }

  return {
    sidebarExpanded,
    activePanel,
    isPanelOpen,
    toggleSidebar,
    expandSidebar,
    collapseSidebar,
    setActivePanel,
    togglePanel,
    closePanel,
  };
});
