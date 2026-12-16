import Svg, { Path } from 'react-native-svg'
import { color as c } from '@/theme'

/** Line icons from the Stage lights design, drawn on a 24px grid. */
export const ICONS = {
  today: 'M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-5h-6v5H5a1 1 0 0 1-1-1z',
  path: 'M6 19c0-4 12-3 12-8S8 9 8 5M6 19h.01M8 5h.01',
  theory: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0zM19 16a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0z',
  reference: 'M6 3h12v18H6zM6 8h12M6 13h12M10 3v18M14 3v18',
  songs: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21h15M8 7h7',
  studio: 'M9 3h6l4 18H5L9 3zM12 16l5-8',
  journal: 'M5 3h11l3 3v15H5zM9 8h6M9 12h6M9 16h3',
  check: 'M5 12l5 5 9-10',
  play: 'M7 4l13 8-13 8z',
  stop: 'M6 6h12v12H6z',
  ear: 'M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0',
  tuner: 'M9 3v7a3 3 0 0 0 6 0V3M12 13v8',
  metronome: 'M9 3h6l4 18H5L9 3zM12 16l5-8',
  user: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5',
  flame: 'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5c0 2 1 3 2 3c0-3-1-5 1-8.5z',
  star: 'M12 4l2.4 5 5.4.7-4 3.7 1 5.4-4.8-2.6-4.8 2.6 1-5.4-4-3.7 5.4-.7z',
  chevron: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  signout: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  signin: 'M14 4h5v16h-5M10 8l4 4-4 4M14 12H4',
  cloud: 'M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5A4.25 4.25 0 0 0 7 18z',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  dice: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',
  clock: 'M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18zM12 7v5l3 2',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  note: 'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0a3 3 0 1 1 6 0z',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0',
} as const

export type IconName = keyof typeof ICONS

export function Icon({ name, size = 20, color = c.ink, strokeWidth = 1.6 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <Path d={ICONS[name]} />
    </Svg>
  )
}
