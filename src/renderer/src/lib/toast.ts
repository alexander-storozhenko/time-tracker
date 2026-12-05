import { toast as kitToast } from '@morze/ui'

/**
 * In-app notifications: a thin wording layer over the kit's own `toast()`,
 * which any module can fire without a context. The kit's `Toaster`, mounted
 * once in the shell, renders the stack.
 */

export type ToastTone = 'info' | 'warning' | 'danger' | 'success'

export interface ToastInput {
  title: string
  body?: string
  tone?: ToastTone
  /** Milliseconds until auto-dismiss; `null` sticks until closed by hand. */
  duration?: number | null
  onClose?: () => void
}

export function toast(input: ToastInput): void {
  kitToast({
    title: input.title,
    description: input.body,
    tone: input.tone ?? 'info',
    duration: input.duration === null ? Infinity : input.duration,
    onOpenChange: (open) => {
      if (!open) input.onClose?.()
    }
  })
}
