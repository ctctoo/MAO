<script setup lang="ts">
import { ref } from "vue";
import { useSkillStore, type Skill } from "../stores/skills";
import { useToast } from "../composables/useToast";

const skillStore = useSkillStore();
const toast = useToast();

const fileInputRef = ref<HTMLInputElement | null>(null);

function onCreateSkill(): void {
  skillStore.openModal();
}

function onEditSkill(skill: Skill): void {
  skillStore.openModal(skill);
}

function onDeleteSkill(skill: Skill): void {
  if (confirm(`确定删除技能「${skill.name}」吗？`)) {
    skillStore.removeSkill(skill.id);
    toast.success(`已删除技能：${skill.name}`);
  }
}

function onImportClick(): void {
  fileInputRef.value?.click();
}

async function onFileChange(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const data = JSON.parse(text);

    let skillsToImport: Array<Omit<Skill, "id" | "createdAt" | "updatedAt">> = [];

    if (Array.isArray(data)) {
      skillsToImport = data.map((item) => ({
        name: item.name || "未命名技能",
        description: item.description || "",
        content: item.content || "",
        type: item.type || "prompt",
      }));
    } else if (data.name && data.content) {
      skillsToImport = [
        {
          name: data.name,
          description: data.description || "",
          content: data.content,
          type: data.type || "prompt",
        },
      ];
    }

    if (skillsToImport.length === 0) {
      toast.error("未找到有效的技能数据");
      return;
    }

    const count = skillStore.importSkills(skillsToImport);
    toast.success(`成功导入 ${count} 个技能`);
  } catch (error) {
    toast.error("导入失败：JSON 格式不正确");
    console.error("Import error:", error);
  } finally {
    target.value = "";
  }
}

function onExportSkill(skill: Skill): void {
  const data = JSON.stringify(skill, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${skill.name}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("zh-CN", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
</script>

<template>
  <div class="skill-manager flex h-full flex-col">
    <header class="flex items-center justify-between border-b border-slate-700 px-6 py-4">
      <div>
        <h2 class="text-lg font-semibold text-white">技能中心</h2>
        <p class="text-sm text-slate-400">管理和配置 Agent 技能</p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          @click="onImportClick"
        >
          📥 导入 Skill
        </button>
        <input
          ref="fileInputRef"
          type="file"
          accept=".json"
          class="hidden"
          @change="onFileChange"
        />
        <button
          type="button"
          class="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
          @click="onCreateSkill"
        >
          ➕ 新增技能
        </button>
      </div>
    </header>

    <div class="flex-1 overflow-y-auto p-6">
      <div v-if="skillStore.skillCount === 0" class="flex flex-col items-center justify-center py-16">
        <div class="text-6xl">📦</div>
        <div class="mt-4 text-lg text-slate-400">暂无技能</div>
        <div class="mt-2 text-sm text-slate-500">点击「新增技能」或导入 JSON 文件</div>
      </div>

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="skill in skillStore.sortedSkills"
          :key="skill.id"
          class="skill-card group relative overflow-hidden rounded-xl border border-slate-700 bg-slate-800/50 p-4 transition hover:border-slate-600"
        >
          <div class="flex items-start justify-between">
            <div class="flex-1">
              <div class="flex items-center gap-2">
                <span class="text-lg">{{ skill.type === "prompt" ? "📝" : "💻" }}</span>
                <h3 class="font-medium text-white">{{ skill.name }}</h3>
              </div>
              <p class="mt-1 text-sm text-slate-400 line-clamp-2">
                {{ skill.description || "暂无描述" }}
              </p>
            </div>
          </div>

          <div class="mt-3 flex items-center justify-between">
            <span class="text-xs text-slate-500">
              {{ formatDate(skill.updatedAt) }}
            </span>
            <div class="flex gap-1 opacity-0 transition group-hover:opacity-100">
              <button
                type="button"
                class="rounded p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                title="编辑"
                @click="onEditSkill(skill)"
              >
                ✏️
              </button>
              <button
                type="button"
                class="rounded p-1 text-slate-400 transition hover:bg-slate-700 hover:text-white"
                title="导出"
                @click="onExportSkill(skill)"
              >
                📤
              </button>
              <button
                type="button"
                class="rounded p-1 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-400"
                title="删除"
                @click="onDeleteSkill(skill)"
              >
                🗑️
              </button>
            </div>
          </div>

          <div
            class="absolute inset-x-0 bottom-0 h-1 transition"
            :class="skill.type === 'prompt' ? 'bg-gradient-to-r from-sky-500 to-cyan-500' : 'bg-gradient-to-r from-violet-500 to-purple-500'"
          ></div>
        </article>
      </div>
    </div>

    <Teleport to="body">
      <SkillEditModal />
    </Teleport>
  </div>
</template>

<style scoped>
.skill-card {
  min-height: 120px;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
