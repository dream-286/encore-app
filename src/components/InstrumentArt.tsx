import Svg, { Path } from 'react-native-svg'
import type { InstrumentId } from '@/data/types'
import { color } from '@/theme'

const ART: Record<InstrumentId, string> = {
  ukulele:
    'M28 6h8v9h-8zM30 15v15M34 15v15M26 8h-3M26 12h-3M38 8h3M38 12h3M32 30c-7 0-9 5-7 9-5 2-6 11 0 15 4 3 10 3 14 0 6-4 5-13 0-15 2-4 0-9-7-9zM28.6 45a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0-6.8 0M28 54h8',
  guitar:
    'M28 2h8v10h-8zM30 12v14M34 12v14M32 26c-8 0-10 5-8 10-7 2-8 13-1 18 5 3 13 3 18 0 7-5 6-16-1-18 2-5 0-10-8-10zM28.4 42a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0M27 55h10',
  piano:
    'M9 20h46a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V23a3 3 0 0 1 3-3zM13.4 20v28M20.8 20v28M28.2 20v28M35.6 20v28M43 20v28M50.4 20v28M11 20v15h4V20M18 20v15h4V20M33 20v15h4V20M40 20v15h4V20M47 20v15h4V20',
  drums: 'M12 34a20 6 0 1 0 40 0a20 6 0 1 0-40 0M12 34v14c0 3 9 6 20 6s20-3 20-6V34M18 12l12 18M46 12L34 30',
}

/** Line drawing of an instrument, for onboarding and the profile. */
export function InstrumentArt({ id, size = 56, stroke = color.ink }: { id: InstrumentId; size?: number; stroke?: string }) {
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" viewBox="0 0 64 64" width={size} height={size} fill="none" stroke={stroke} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d={ART[id]} />
    </Svg>
  )
}
