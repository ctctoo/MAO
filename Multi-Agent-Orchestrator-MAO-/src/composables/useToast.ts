import { ref, readonly } from 'vue';

export type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

const state = ref<ToastState>({
  message: '',
  type: 'success',
  visible: false,
});

let timer: ReturnType<typeof setTimeout> | null = null;

export function useToast() {
  function show(message: string, type: ToastType = 'success', duration = 3000): void {
    if (timer) {
      clearTimeout(timer);
    }

    state.value = {
      message,
      type,
      visible: true,
    };

    timer = setTimeout(() => {
      state.value.visible = false;
    }, duration);
  }

  function success(message: string, duration?: number): void {
    show(message, 'success', duration);
  }

  function error(message: string, duration?: number): void {
    show(message, 'error', duration);
  }

  function info(message: string, duration?: number): void {
    show(message, 'info', duration);
  }

  function hide(): void {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    state.value.visible = false;
  }

  return {
    state: readonly(state),
    show,
    success,
    error,
    info,
    hide,
  };
}
