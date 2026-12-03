/**
 * Stage lights design tokens, named for what they mean (same as the web app's
 * styles.css). Display type is Anton, reading type is Space Grotesk.
 */
export const color = {
  stage: '#0B0910',
  card: '#17121D',
  ink: '#F4EEE6',
  ink2: '#A79FB1',
  line: 'rgba(255,255,255,0.11)',
  lineStrong: 'rgba(255,255,255,0.2)',
  raised: 'rgba(255,255,255,0.03)',
  spot: '#FF3D7F',
  spotSoft: '#FF6B9C',
  spotTint: 'rgba(255,61,127,0.15)',
  amber: '#FFB13D',
  amberTint: 'rgba(255,177,61,0.11)',
  gel: '#4CC9F0',
  gelSoft: '#7FDBF7',
  gelTint: 'rgba(76,201,240,0.13)',
  pip: '#F4DDB0',
  pipInk: '#2A2320',
} as const

/** Finger colours: fretted 1 index … 4 little; piano 1 thumb … 5 little. Index 0 is "none". */
export const fingerColor = ['transparent', '#4CC9F0', '#FF3D7F', '#FFB13D', '#7BE0A0', '#B79CFF'] as const

export const font = {
  display: 'Anton_400Regular',
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
} as const

export const radius = { card: 20, opt: 14, pill: 999 } as const

export const space = { gutter: 18 } as const
