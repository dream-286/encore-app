/**
 * Android home screen widget. The app saves a small progress snapshot after
 * every change and asks the widget to redraw; the widget's background task
 * reads the same snapshot when Android wakes it (on add, resize, and every
 * 30 minutes so the mood follows the clock past midnight).
 */
import '@/lib/storage'
import { safeLocalStorage } from '@/lib/progress/store'
import type { ProgressState } from '@/lib/progress/types'
import { widgetLib } from './native'
import { snapshotFrom, STREAK_WIDGET, widgetView, WIDGET_SNAPSHOT_KEY, type WidgetSnapshot } from './state'

// The widget's view imports the native widget library, which throws where it
// isn't linked (Expo Go), so it's loaded only after widgetLib() finds it.
const view = () => (require('./StreakWidget') as typeof import('./StreakWidget')).StreakWidget

export function readSnapshot(): WidgetSnapshot | null {
  try {
    const raw = safeLocalStorage()?.getItem(WIDGET_SNAPSHOT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as WidgetSnapshot
    return parsed.version === 1 ? parsed : null
  } catch {
    return null
  }
}

let lastWritten = ''

/** Save the snapshot and redraw any Streak widgets on the home screen. Android builds only. */
export function updateWidget(state: ProgressState) {
  const lib = widgetLib()
  if (!lib) return
  const raw = JSON.stringify(snapshotFrom(state))
  if (raw === lastWritten) return
  lastWritten = raw
  try {
    safeLocalStorage()?.setItem(WIDGET_SNAPSHOT_KEY, raw)
  } catch {
    return
  }
  void lib
    .requestWidgetUpdate({
      widgetName: STREAK_WIDGET,
      renderWidget: ({ width, height }) => {
        const StreakWidget = view()
        return <StreakWidget view={widgetView(readSnapshot())} width={width} height={height} />
      },
    })
    .catch(() => {})
}

/** Registers the background task Android runs for widget events. Call once from the entry file. */
export function registerWidget() {
  const lib = widgetLib()
  if (!lib) return
  lib.registerWidgetTaskHandler(async ({ widgetInfo, widgetAction, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetInfo.widgetName !== STREAK_WIDGET) return
    const StreakWidget = view()
    // Clicks use OPEN_APP, which Android handles without waking this task.
    renderWidget(<StreakWidget view={widgetView(readSnapshot())} width={widgetInfo.width} height={widgetInfo.height} />)
  })
}
