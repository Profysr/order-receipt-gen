import { createTheme } from '@mantine/core'

// Deep pine green — the single accent used for primary actions, active
// navigation and focus rings.
const pine = [
  '#eef4f1',
  '#dce8e3',
  '#b8d1c7',
  '#91b7a8',
  '#6f9e8c',
  '#588c77',
  '#2f5d50',
  '#285046',
  '#20443b',
  '#193830'
]

// Muted, warm versions of the semantic colours so nothing screams on screen.
const brick = [
  '#f7ecea',
  '#ecd3cf',
  '#d8aca4',
  '#c1847a',
  '#ad675c',
  '#9f564a',
  '#9b3b32',
  '#822f28',
  '#6d2822',
  '#5a211c'
]

const moss = [
  '#eaf1ec',
  '#d5e4da',
  '#b2cbb9',
  '#8db096',
  '#6f9a7a',
  '#5a8b68',
  '#4a7b59',
  '#3f6b4d',
  '#355b42',
  '#2b4c38'
]

const sand = [
  '#faf1e3',
  '#f2e1c4',
  '#e5cb9b',
  '#d8b570',
  '#cda357',
  '#c69a4d',
  '#a87c33',
  '#946b2c',
  '#805d26',
  '#6d4f20'
]

// Warm greys replace Mantine's cool defaults, so borders and muted text
// belong to the same palette as the canvas.
const warmGray = [
  '#fbfaf8',
  '#f5f3ef',
  '#ebe7e0',
  '#e2ddd5',
  '#d6d0c6',
  '#b8b1a5',
  '#948d82',
  '#6e675e',
  '#4a453f',
  '#2b2724'
]

const fontFamily =
  '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif'

const theme = createTheme({
  primaryColor: 'pine',
  primaryShade: 6,
  fontFamily,
  headings: { fontFamily, fontWeight: '600' },
  // Small, restrained radii — a desktop utility, not a web app.
  radius: {
    xs: '3px',
    sm: '5px',
    md: '6px',
    lg: '8px',
    xl: '12px'
  },
  defaultRadius: 'sm',
  colors: {
    pine,
    red: brick,
    green: moss,
    yellow: sand,
    gray: warmGray
  },
  components: {
    Button: {
      defaultProps: { size: 'sm', radius: 'xs' },
      styles: { root: { fontWeight: 500 } }
    },
    Input: {
      defaultProps: { size: 'sm', radius: 'xs' }
    },
    InputLabel: {
      styles: {
        label: {
          color: 'var(--mantine-color-dimmed)',
          marginBottom: 4
        },
        required: { color: 'var(--mantine-color-error)' }
      }
    },
    Select: {
      defaultProps: { size: 'sm', radius: 'xs' }
    },
    Paper: {
      defaultProps: { radius: 'md' }
    },
    Modal: {
      defaultProps: { radius: 'md' }
    },
    Table: {
      defaultProps: { verticalSpacing: 'xs', horizontalSpacing: 'sm' }
    }
  }
})

export default theme
