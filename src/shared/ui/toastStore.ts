import { memoryValue } from '@/shared/lib/index.ts';

export interface ToastMessage {
  text: string;
  undo?: () => void;
}

export const toastStore = memoryValue<ToastMessage | null>(null);

export const showToast = (text: string, undo?: () => void) =>
  toastStore.set({ text, undo });

export const hideToast = () => toastStore.set(null);
