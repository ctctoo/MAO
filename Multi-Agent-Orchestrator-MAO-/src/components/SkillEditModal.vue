<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { useSkillStore } from "../stores/skills";
import { useToast } from "../composables/useToast";

const skillStore = useSkillStore();
const toast = useToast();

const formData = ref({
  name: "",
  description: "",
  content: "",
  type: "prompt" as "prompt" | "code",
});

const isEditing = computed(() => !!skillStore.editingSkill);

watch(
  () => skillStore.isModalOpen,
  (isOpen) => {
    if (isOpen && skillStore.editingSkill) {
      formData.value = {
        name: skillStore.editingSkill.name,
        description: skillStore.editingSkill.description,
        content: skillStore.editingSkill.content,
        type: skillStore.editingSkill.type,
      };
    } else if (isOpen) {
      formData.value = {
        name: "",
        description: "",
        content: "",
        type: "prompt",
      };
    }
  }
);

function closeModal(): void {
  skillStore.closeModal();
}

function onSubmit(): void {
  if (!formData.value.name.trim()) {
    toast.error("请输入技能名称");
    return;
  }

  if (!formData.value.content.trim()) {
    toast.error("请输入技能内容");
    return;
  }

  if (isEditing.value && skillStore.editingSkill) {
    skillStore.updateSkill(skillStore.editingSkill.id, {
      name: formData.value.name.trim(),
      description: formData.value.description.trim(),
      content: formData.value.content.trim(),
      type: formData.value.type,
    });
    toast.success("技能已更新");
  } else {
    skillStore.addSkill({
      name: formData.value.name.trim(),
      description: formData.value.description.trim(),
      content: formData.value.content.trim(),
      type: formData.value.type,
    });
    toast.success("技能已创建");
  }

  closeModal();
}
</script>

<template>
  <Transition name="modal">
    <div
      v-if="skillStore.isModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      @click.self="closeModal"
    >
      <div class="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <header class="flex items-center justify-between border-b border-slate-700 px-6 py-4">
          <h3 class="text-lg font-semibold text-white">
            {{ isEditing ? "编辑技能" : "新增技能" }}
          </h3>
          <button
            type="button"
            class="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            @click="closeModal"
          >
            ✕
          </button>
        </header>

        <form class="p-6" @submit.prevent="onSubmit">
          <div class="space-y-4">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-300">技能名称 *</span>
              <input
                v-model="formData.name"
                type="text"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-white outline-none transition focus:border-sky-500"
                placeholder="例如：代码审查助手"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-300">简短描述</span>
              <input
                v-model="formData.description"
                type="text"
                class="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-white outline-none transition focus:border-sky-500"
                placeholder="描述这个技能的用途"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-300">类型</span>
              <div class="flex gap-3">
                <button
                  type="button"
                  class="flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 transition"
                  :class="
                    formData.type === 'prompt'
                      ? 'border-sky-500 bg-sky-500/20 text-sky-400'
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600'
                  "
                  @click="formData.type = 'prompt'"
                >
                  📝 Prompt
                </button>
                <button
                  type="button"
                  class="flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 transition"
                  :class="
                    formData.type === 'code'
                      ? 'border-violet-500 bg-violet-500/20 text-violet-400'
                      : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-600'
                  "
                  @click="formData.type = 'code'"
                >
                  💻 Code
                </button>
              </div>
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-300">
                {{ formData.type === "prompt" ? "Prompt 内容 *" : "代码内容 *" }}
              </span>
              <textarea
                v-model="formData.content"
                class="h-48 w-full resize-none rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 font-mono text-sm text-white outline-none transition focus:border-sky-500"
                :placeholder="
                  formData.type === 'prompt'
                    ? '输入系统提示词或指令模板...'
                    : '输入代码或脚本内容...'
                "
              ></textarea>
            </label>
          </div>

          <footer class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              class="rounded-xl border border-slate-600 px-4 py-2.5 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
              @click="closeModal"
            >
              取消
            </button>
            <button
              type="submit"
              class="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-500"
            >
              {{ isEditing ? "保存修改" : "创建技能" }}
            </button>
          </footer>
        </form>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-active > div,
.modal-leave-active > div {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from > div,
.modal-leave-to > div {
  transform: scale(0.95);
  opacity: 0;
}
</style>
