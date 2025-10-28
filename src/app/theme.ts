import { createTheme } from '@mui/material/styles';
import type { ThemeOptions } from '@mui/material/styles';

const baseTheme: ThemeOptions = {
  palette: {
    primary: { main: '#1565C0' },
    secondary: { main: '#2E2E2E' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: { fontWeight: 600, fontSize: '2.125rem' },
    h2: { fontWeight: 600, fontSize: '1.75rem' },
    h3: { fontWeight: 600, fontSize: '1.5rem' },
    button: { fontWeight: 600, letterSpacing: '0.02em' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          textTransform: 'none',
          padding: '0.65rem 1.5rem',
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { borderRadius: 16 } },
    },
    MuiCard: {
      styleOverrides: { root: { borderRadius: 16 } },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: '1px solid',
          borderColor: 'divider',
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': {
          height: '100%',
          backgroundColor: '#FFFFFF',
        },
        body: {
          margin: 0,
        },
      },
    },
  },
};

export const lightTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'light',
    primary: baseTheme.palette?.primary,
    secondary: baseTheme.palette?.secondary,
    background: { default: '#FFFFFF', paper: '#FFFFFF' },
    text: {
      primary: '#2E2E2E',
      secondary: 'rgba(46,46,46,0.7)',
    },
  },
});

export const darkTheme = createTheme({
  ...baseTheme,
  palette: {
    mode: 'dark',
    primary: baseTheme.palette?.primary,
    secondary: baseTheme.palette?.secondary,
    background: { default: '#121212', paper: '#1E1E1E' },
    text: {
      primary: '#FFFFFF',
      secondary: 'rgba(255,255,255,0.7)',
    },
  },
  components: {
    ...baseTheme.components,
    MuiCssBaseline: {
      styleOverrides: {
        'html, body, #root': {
          height: '100%',
          backgroundColor: '#121212',
        },
        body: {
          margin: 0,
        },
      },
    },
  },
});
