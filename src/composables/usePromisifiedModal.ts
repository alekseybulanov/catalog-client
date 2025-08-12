import { ref, markRaw, type Component } from 'vue';

const isVisible = ref(false);
const component = ref<Component | null>(null);
const componentProps = ref<Record<string, unknown>>({});

let resolvePromise: (value: any) => void;
let rejectPromise: (reason?: any) => void;

export function usePromiseModal() {

  const open = <T,>(modalComponent: Component, props: Record<string, unknown> = {}): Promise<T> => {
    component.value = markRaw(modalComponent);
    componentProps.value = props;
    isVisible.value = true;

    return new Promise<T>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });
  };

  const confirm = (payload: unknown) => {
    if (resolvePromise) {
      resolvePromise(payload);
    }
    close();
  };

  const cancel = () => {
    if (rejectPromise) {
      rejectPromise(new Error('Modal cancelled by user.'));
    }
    close();
  };

  const close = () => {
    isVisible.value = false;
    component.value = null;
    componentProps.value = {};
  };

  return {
    isVisible,
    component,
    componentProps,
    open,
    confirm,
    cancel,
  };
}
