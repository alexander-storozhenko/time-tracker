import { Toaster } from '@morze/ui'
import { t } from '@/lib/i18n'

/** Bottom-right notification stack — the kit's own; mounted once in the shell. */
export function ToastHost(): React.JSX.Element {
  return <Toaster position="bottom-right" duration={6000} closeLabel={t().close} />
}
