/**
 * v-ripple - Google 风格水波纹效果指令
 * 点击时从点击位置扩散出墨水波纹
 */

import type { Directive, DirectiveBinding } from 'vue';

interface RippleElement extends HTMLElement {
  _rippleHandler?: (event: MouseEvent) => void;
}

interface RippleOptions {
  color?: string;
  center?: boolean;
}

class Ripple {
  private static createRipple(
    element: RippleElement,
    event: MouseEvent,
    options: RippleOptions = {}
  ): void {
    const rect = element.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = options.center 
      ? rect.width / 2 - size / 2 
      : event.clientX - rect.left - size / 2;
    const y = options.center 
      ? rect.height / 2 - size / 2 
      : event.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-wave';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    
    if (options.color) {
      ripple.style.backgroundColor = options.color;
    }

    element.appendChild(ripple);

    // 动画结束后移除波纹
    setTimeout(() => {
      ripple.remove();
    }, 600);
  }

  public static show(
    element: RippleElement,
    event: MouseEvent,
    options: RippleOptions = {}
  ): void {
    this.createRipple(element, event, options);
  }
}

const vRipple: Directive<RippleElement, RippleOptions> = {
  mounted(el, binding: DirectiveBinding<RippleOptions>) {
    const options = binding.value || {};
    
    el._rippleHandler = (event: MouseEvent) => {
      // 只处理左键点击
      if (event.button !== 0) return;
      
      Ripple.show(el, event, options);
    };

    el.addEventListener('click', el._rippleHandler);
    el.style.position = 'relative';
    el.style.overflow = 'hidden';
  },

  updated(el, binding: DirectiveBinding<RippleOptions>) {
    if (JSON.stringify(binding.oldValue) !== JSON.stringify(binding.value)) {
      if (el._rippleHandler) {
        el.removeEventListener('click', el._rippleHandler);
      }
      
      const options = binding.value || {};
      el._rippleHandler = (event: MouseEvent) => {
        if (event.button !== 0) return;
        Ripple.show(el, event, options);
      };
      el.addEventListener('click', el._rippleHandler);
    }
  },

  beforeUnmount(el) {
    if (el._rippleHandler) {
      el.removeEventListener('click', el._rippleHandler);
      delete el._rippleHandler;
    }
  },
};

export default vRipple;
export { Ripple };
