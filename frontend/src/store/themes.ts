// Catálogo de temas de Kalen.
// Cada tema define 2 variantes: 'dark' y 'light'.
// Existe además un tema dedicado 'Monocromo' (blanco/negro/gris) con sus
// propias variantes oscuro y claro, como estilo propio.

export type ThemeMode = 'dark' | 'light'

export interface ThemeTokens {
  bgBase: string
  bgSurface: string
  bgSurface2: string
  bgRaised: string
  textPrimary: string
  textMuted: string
  textDim: string
  textFaint: string
  accent: string
  accentLight: string
  accentDark: string
  accent2: string
  accent2Light: string
  accent2Dark: string
  accent3: string
  accent3Dark: string
  border: string
  borderStrong: string
  glassBg: string
  glassLight: string
  ink: string
  paper: string
  noiseOpacity: number
  eventRed: string
  eventOrange: string
  eventYellow: string
  eventGreen: string
  eventBlue: string
  eventPurple: string
  eventPink: string
}

export interface ThemeDef {
  id: string
  name: string
  description: string
  dark: ThemeTokens
  light: ThemeTokens
}

// Construye tokens con valores por defecto sensatos a partir de unos pocos
// colores clave. Reduce el boilerplate de cada tema.
function tokens(base: {
  bg: string; surface: string; surface2: string; raised: string
  text: string; muted: string; dim: string; faint: string
  accent: string; accentLight: string; accentDark: string
  accent2: string; accent2Light: string; accent2Dark: string
  accent3: string; accent3Dark: string
  ink: string; paper: string
  noiseOpacity?: number
  events?: { red: string; orange: string; yellow: string; green: string; blue: string; purple: string; pink: string }
}): ThemeTokens {
  return {
    bgBase: base.bg, bgSurface: base.surface, bgSurface2: base.surface2, bgRaised: base.raised,
    textPrimary: base.text, textMuted: base.muted, textDim: base.dim, textFaint: base.faint,
    accent: base.accent, accentLight: base.accentLight, accentDark: base.accentDark,
    accent2: base.accent2, accent2Light: base.accent2Light, accent2Dark: base.accent2Dark,
    accent3: base.accent3, accent3Dark: base.accent3Dark,
    border: 'color-mix(in srgb, ' + base.text + ' 16%, transparent)',
    borderStrong: 'color-mix(in srgb, ' + base.text + ' 50%, transparent)',
    glassBg: 'color-mix(in srgb, ' + base.bg + ' 82%, transparent)',
    glassLight: 'color-mix(in srgb, ' + base.surface + ' 70%, transparent)',
    ink: base.ink, paper: base.paper,
    noiseOpacity: base.noiseOpacity ?? 0.07,
    eventRed: base.events?.red ?? '#ff4d4d',
    eventOrange: base.events?.orange ?? '#ff9a3d',
    eventYellow: base.events?.yellow ?? '#ffe23d',
    eventGreen: base.events?.green ?? '#3dff9a',
    eventBlue: base.events?.blue ?? '#2ee6ff',
    eventPurple: base.events?.purple ?? '#b06bff',
    eventPink: base.events?.pink ?? '#ff3d8b',
  }
}

export const THEMES: ThemeDef[] = [
  {
    id: 'kalen',
    name: 'Kalen Original',
    description: 'Tinta + neón rosa/cian',
    dark: tokens({
      bg: '#0a0a0a', surface: '#141414', surface2: '#1e1e1e', raised: '#2a2a2a',
      text: '#f5f5f0', muted: '#c9c9c0', dim: '#8f8f88', faint: '#5c5c58',
      accent: '#ff3d8b', accentLight: '#ff7ab0', accentDark: '#d42a6e',
      accent2: '#2ee6ff', accent2Light: '#7af0ff', accent2Dark: '#12b8d4',
      accent3: '#ffe23d', accent3Dark: '#d4b800', ink: '#0a0a0a', paper: '#f5f5f0',
    }),
    light: tokens({
      bg: '#f5f5f0', surface: '#ffffff', surface2: '#ececdf', raised: '#e0e0d0',
      text: '#0a0a0a', muted: '#2e2e2e', dim: '#5c5c58', faint: '#8f8f88',
      accent: '#e5006d', accentLight: '#ff3d8b', accentDark: '#b30055',
      accent2: '#00a8c4', accent2Light: '#2ee6ff', accent2Dark: '#007a8f',
      accent3: '#d4b800', accent3Dark: '#a68f00', ink: '#0a0a0a', paper: '#f5f5f0',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'pastel',
    name: 'Rosa Pastel',
    description: 'Rosados suaves, dulce y cálido',
    dark: tokens({
      bg: '#2a1f27', surface: '#3a2a35', surface2: '#4d3646', raised: '#6b4a5e',
      text: '#fdeef4', muted: '#f5d3e2', dim: '#dcb0c8', faint: '#b88aa6',
      accent: '#ffa6c9', accentLight: '#ffd3e6', accentDark: '#e07ba8',
      accent2: '#c9a8f0', accent2Light: '#e6d4fb', accent2Dark: '#9a78d4',
      accent3: '#ffe0b2', accent3Dark: '#e0b478', ink: '#2a1f27', paper: '#fdeef4',
      noiseOpacity: 0.07,
    }),
    light: tokens({
      bg: '#fff4f8', surface: '#ffffff', surface2: '#ffe4ee', raised: '#ffd0e2',
      text: '#3a1f2e', muted: '#7a4a63', dim: '#b07a96', faint: '#d8aec4',
      accent: '#f06ba3', accentLight: '#ffa6c9', accentDark: '#c94a86',
      accent2: '#a888e0', accent2Light: '#c9a8f0', accent2Dark: '#8068c4',
      accent3: '#e0b478', accent3Dark: '#c09458', ink: '#3a1f2e', paper: '#fff4f8',
      noiseOpacity: 0.04,
    }),
  },
  {
    id: 'mono',
    name: 'Monocromo',
    description: 'Blanco, negro y gris',
    dark: tokens({
      bg: '#0a0a0a', surface: '#151515', surface2: '#202020', raised: '#2e2e2e',
      text: '#f5f5f5', muted: '#cfcfcf', dim: '#9c9c9c', faint: '#6e6e6e',
      accent: '#ffffff', accentLight: '#e0e0e0', accentDark: '#bdbdbd',
      accent2: '#a8a8a8', accent2Light: '#c8c8c8', accent2Dark: '#8a8a8a',
      accent3: '#d9d9d9', accent3Dark: '#b0b0b0', ink: '#0a0a0a', paper: '#f5f5f5',
      noiseOpacity: 0.06,
      events: {
        red: '#f5f5f5', orange: '#e6e6e6', yellow: '#d9d9d9', green: '#c8c8c8',
        blue: '#cfcfcf', purple: '#bcbcbc', pink: '#e0e0e0',
      },
    }),
    light: tokens({
      bg: '#f5f5f5', surface: '#ffffff', surface2: '#e8e8e8', raised: '#dcdcdc',
      text: '#0a0a0a', muted: '#3a3a3a', dim: '#5e5e5e', faint: '#8a8a8a',
      accent: '#0a0a0a', accentLight: '#2e2e2e', accentDark: '#000000',
      accent2: '#5e5e5e', accent2Light: '#7a7a7a', accent2Dark: '#3a3a3a',
      accent3: '#7a7a7a', accent3Dark: '#4a4a4a', ink: '#f5f5f5', paper: '#0a0a0a',
      noiseOpacity: 0.04,
      events: {
        red: '#0a0a0a', orange: '#3a3a3a', yellow: '#5e5e5e', green: '#4a4a4a',
        blue: '#2e2e2e', purple: '#6e6e6e', pink: '#7a7a7a',
      },
    }),
  },
  {
    id: 'reef',
    name: 'Reef Escape',
    description: 'Océano profundo, alto contraste',
    dark: tokens({
      bg: '#010e42', surface: '#022169', surface2: '#023c83', raised: '#035997',
      text: '#c0e0f2', muted: '#a9d0e8', dim: '#7fb4d4', faint: '#4f8ab4',
      accent: '#3796bd', accentLight: '#7ac4e2', accentDark: '#0377ac',
      accent2: '#00c3d6', accent2Light: '#7ae6f2', accent2Dark: '#0089b5',
      accent3: '#c0e0f2', accent3Dark: '#83c7d7', ink: '#010e42', paper: '#c0e0f2',
      noiseOpacity: 0.08,
    }),
    light: tokens({
      bg: '#eaf6fc', surface: '#ffffff', surface2: '#d3ecf7', raised: '#b9dff0',
      text: '#022169', muted: '#034a8a', dim: '#035997', faint: '#3796bd',
      accent: '#0377ac', accentLight: '#3796bd', accentDark: '#023c83',
      accent2: '#0089b5', accent2Light: '#00c3d6', accent2Dark: '#035997',
      accent3: '#8be0df', accent3Dark: '#0089b5', ink: '#010e42', paper: '#eaf6fc',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'teal',
    name: 'True Teal',
    description: 'Turquesa costero, fresco',
    dark: tokens({
      bg: '#024557', surface: '#046677', surface2: '#098495', raised: '#20a0b2',
      text: '#e6f6f9', muted: '#c2e6ec', dim: '#8fcbd6', faint: '#5aa5b5',
      accent: '#57b6c7', accentLight: '#83c7d7', accentDark: '#098495',
      accent2: '#a9d9e5', accent2Light: '#d3eef4', accent2Dark: '#57b6c7',
      accent3: '#f0e6a0', accent3Dark: '#d4b800', ink: '#024557', paper: '#e6f6f9',
    }),
    light: tokens({
      bg: '#f0fafc', surface: '#ffffff', surface2: '#d7eff4', raised: '#bce6ee',
      text: '#024557', muted: '#046677', dim: '#098495', faint: '#20a0b2',
      accent: '#098495', accentLight: '#20a0b2', accentDark: '#046677',
      accent2: '#046677', accent2Light: '#57b6c7', accent2Dark: '#024557',
      accent3: '#d4b800', accent3Dark: '#a68f00', ink: '#024557', paper: '#f0fafc',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'sandbanks',
    name: 'Sandbanks',
    description: 'Aguas someras, luminoso',
    dark: tokens({
      bg: '#003a5a', surface: '#005a87', surface2: '#0077a3', raised: '#0089b5',
      text: '#eafcfb', muted: '#c4f0ef', dim: '#8fdedd', faint: '#5ec4c8',
      accent: '#00c3d6', accentLight: '#8be0df', accentDark: '#0089b5',
      accent2: '#8be0df', accent2Light: '#d9f7ed', accent2Dark: '#00c3d6',
      accent3: '#d9f7ed', accent3Dark: '#8be0df', ink: '#003a5a', paper: '#eafcfb',
    }),
    light: tokens({
      bg: '#eafdfb', surface: '#ffffff', surface2: '#cff4f1', raised: '#aeeae6',
      text: '#003a5a', muted: '#005a87', dim: '#0089b5', faint: '#00b3c4',
      accent: '#00b3c4', accentLight: '#00c3d6', accentDark: '#0089b5',
      accent2: '#0089b5', accent2Light: '#00c3d6', accent2Dark: '#005a87',
      accent3: '#8be0df', accent3Dark: '#00b3c4', ink: '#003a5a', paper: '#eafdfb',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'ocean',
    name: 'Océano',
    description: 'Azul saturado, limpio, moderno',
    dark: tokens({
      bg: '#03045e', surface: '#0a0f7a', surface2: '#0d3a99', raised: '#0077b6',
      text: '#eaf8ff', muted: '#c2e6f7', dim: '#8fd0ee', faint: '#5cb0d6',
      accent: '#00b4d8', accentLight: '#90e0ef', accentDark: '#0077b6',
      accent2: '#90e0ef', accent2Light: '#caf0f8', accent2Dark: '#00b4d8',
      accent3: '#caf0f8', accent3Dark: '#90e0ef', ink: '#03045e', paper: '#eaf8ff',
      noiseOpacity: 0.08,
    }),
    light: tokens({
      bg: '#e6f7fd', surface: '#ffffff', surface2: '#caf0f8', raised: '#a8e6f4',
      text: '#03045e', muted: '#0a2a7a', dim: '#0077b6', faint: '#00a0c8',
      accent: '#0077b6', accentLight: '#00b4d8', accentDark: '#03045e',
      accent2: '#00b4d8', accent2Light: '#90e0ef', accent2Dark: '#0077b6',
      accent3: '#90e0ef', accent3Dark: '#00b4d8', ink: '#03045e', paper: '#e6f7fd',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'neon',
    name: 'Futuristic Neon',
    description: 'Cyberpunk, neón vibrante',
    dark: tokens({
      bg: '#0b0f3b', surface: '#141a52', surface2: '#1d2468', raised: '#7c3aed',
      text: '#e0e7ff', muted: '#c0c8f0', dim: '#9aa0d8', faint: '#6b70b8',
      accent: '#ff00e6', accentLight: '#ff6bf0', accentDark: '#c400b3',
      accent2: '#00e5ff', accent2Light: '#7af0ff', accent2Dark: '#00b8cc',
      accent3: '#7c3aed', accent3Dark: '#5a20c8', ink: '#0b0f3b', paper: '#e0e7ff',
      noiseOpacity: 0.08,
    }),
    light: tokens({
      bg: '#f3f4ff', surface: '#ffffff', surface2: '#e6e9ff', raised: '#d3d8fb',
      text: '#0b0f3b', muted: '#2a3078', dim: '#5a60b0', faint: '#9aa0d8',
      accent: '#c400b3', accentLight: '#ff00e6', accentDark: '#8a0080',
      accent2: '#0090c4', accent2Light: '#00e5ff', accent2Dark: '#006a9c',
      accent3: '#7c3aed', accent3Dark: '#5a20c8', ink: '#0b0f3b', paper: '#f3f4ff',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'orange',
    name: 'Sè Lèi Orange',
    description: 'Cálido pastel, primaveral',
    dark: tokens({
      bg: '#2a1a12', surface: '#3d2418', surface2: '#5a341f', raised: '#fa9058',
      text: '#fff6e8', muted: '#fceabc', dim: '#e8c89a', faint: '#c09a70',
      accent: '#fa9058', accentLight: '#fec464', accentDark: '#d46a38',
      accent2: '#95cafc', accent2Light: '#b5d8ff', accent2Dark: '#5a9ae0',
      accent3: '#fec464', accent3Dark: '#d4a030', ink: '#2a1a12', paper: '#fff6e8',
      noiseOpacity: 0.07,
    }),
    light: tokens({
      bg: '#fff6e8', surface: '#ffffff', surface2: '#fceabc', raised: '#f8ddb0',
      text: '#2a1a12', muted: '#5a3a24', dim: '#8a5a38', faint: '#b89070',
      accent: '#fa9058', accentLight: '#ffb080', accentDark: '#d46a38',
      accent2: '#5a9ae0', accent2Light: '#95cafc', accent2Dark: '#3a7ac4',
      accent3: '#d4a030', accent3Dark: '#a68000', ink: '#2a1a12', paper: '#fff6e8',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'acid',
    name: 'Gargantua',
    description: 'Verde ácido + azul, energético',
    dark: tokens({
      bg: '#042c8f', surface: '#0838a8', surface2: '#0a48c4', raised: '#4891e7',
      text: '#f4ffe0', muted: '#d8f0c0', dim: '#a8d090', faint: '#78a868',
      accent: '#e8f957', accentLight: '#f4ffa0', accentDark: '#bbe11a',
      accent2: '#86d0fd', accent2Light: '#c1e5fb', accent2Dark: '#4891e7',
      accent3: '#bbe11a', accent3Dark: '#88a800', ink: '#042c8f', paper: '#f4ffe0',
      noiseOpacity: 0.08,
    }),
    light: tokens({
      bg: '#f2fde8', surface: '#ffffff', surface2: '#e0f5c8', raised: '#c8eaa8',
      text: '#042c8f', muted: '#0a3aa8', dim: '#2860c0', faint: '#5a90d8',
      accent: '#4891e7', accentLight: '#86d0fd', accentDark: '#2860c0',
      accent2: '#2860c0', accent2Light: '#4891e7', accent2Dark: '#042c8f',
      accent3: '#88a800', accent3Dark: '#688000', ink: '#042c8f', paper: '#f2fde8',
      noiseOpacity: 0.05,
    }),
  },
  {
    id: 'hydrangea',
    name: 'Hydrangea',
    description: 'Floral, azul-verde bosque',
    dark: tokens({
      bg: '#0c263b', surface: '#163a52', surface2: '#1f4e6a', raised: '#4f7cbc',
      text: '#eaf2fb', muted: '#c8daf0', dim: '#9ab8d8', faint: '#6c90b8',
      accent: '#4f7cbc', accentLight: '#7aa0d8', accentDark: '#35589a',
      accent2: '#4a7123', accent2Light: '#7a9e4a', accent2Dark: '#1b4803',
      accent3: '#cadcf7', accent3Dark: '#9ab8d8', ink: '#0c263b', paper: '#eaf2fb',
      noiseOpacity: 0.08,
    }),
    light: tokens({
      bg: '#f0f5fb', surface: '#ffffff', surface2: '#dbe8f8', raised: '#c0d6f0',
      text: '#0c263b', muted: '#1f3e58', dim: '#4f7cbc', faint: '#7a9cc8',
      accent: '#4f7cbc', accentLight: '#7aa0d8', accentDark: '#35589a',
      accent2: '#4a7123', accent2Light: '#7a9e4a', accent2Dark: '#1b4803',
      accent3: '#4a7123', accent3Dark: '#355818', ink: '#0c263b', paper: '#f0f5fb',
      noiseOpacity: 0.05,
    }),
  },
]

export const DEFAULT_THEME_ID = 'kalen'

export function getThemeById(id: string): ThemeDef {
  return THEMES.find(t => t.id === id) ?? THEMES[0]
}
