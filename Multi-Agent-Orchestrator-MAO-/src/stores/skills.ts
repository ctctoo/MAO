import { defineStore } from "pinia";
import { ref, computed } from "vue";

export interface Skill {
  id: string;
  name: string;
  description: string;
  content: string;
  type: "prompt" | "code";
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = "mao-skills";

function createId(): string {
  return `skill-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadFromStorage(): Skill[] {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error("Failed to load skills from storage:", error);
  }
  return [];
}

function saveToStorage(skills: Skill[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(skills));
  } catch (error) {
    console.error("Failed to save skills to storage:", error);
  }
}

export const useSkillStore = defineStore("skills", () => {
  const skills = ref<Skill[]>(loadFromStorage());
  const editingSkill = ref<Skill | null>(null);
  const isModalOpen = ref(false);

  const skillCount = computed(() => skills.value.length);

  const sortedSkills = computed(() =>
    [...skills.value].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
  );

  function addSkill(skill: Omit<Skill, "id" | "createdAt" | "updatedAt">): Skill {
    const now = new Date().toISOString();
    const newSkill: Skill = {
      ...skill,
      id: createId(),
      createdAt: now,
      updatedAt: now,
    };
    skills.value.push(newSkill);
    saveToStorage(skills.value);
    return newSkill;
  }

  function updateSkill(id: string, updates: Partial<Omit<Skill, "id" | "createdAt">>): void {
    const index = skills.value.findIndex((s) => s.id === id);
    if (index !== -1) {
      skills.value[index] = {
        ...skills.value[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      saveToStorage(skills.value);
    }
  }

  function removeSkill(id: string): void {
    const index = skills.value.findIndex((s) => s.id === id);
    if (index !== -1) {
      skills.value.splice(index, 1);
      saveToStorage(skills.value);
    }
  }

  function importSkills(newSkills: Omit<Skill, "id" | "createdAt" | "updatedAt">[]): number {
    let count = 0;
    for (const skill of newSkills) {
      if (skill.name && skill.content) {
        addSkill(skill);
        count++;
      }
    }
    return count;
  }

  function getSkillById(id: string): Skill | undefined {
    return skills.value.find((s) => s.id === id);
  }

  function openModal(skill?: Skill): void {
    editingSkill.value = skill || null;
    isModalOpen.value = true;
  }

  function closeModal(): void {
    editingSkill.value = null;
    isModalOpen.value = false;
  }

  return {
    skills,
    sortedSkills,
    skillCount,
    editingSkill,
    isModalOpen,
    addSkill,
    updateSkill,
    removeSkill,
    importSkills,
    getSkillById,
    openModal,
    closeModal,
  };
});
