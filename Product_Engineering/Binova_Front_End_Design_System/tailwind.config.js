/** @type {import('tailwindcss').Config} */
const colorVar = (name) => ({ opacityValue }) => {
  if (opacityValue === undefined) return `var(${name})`
  const alpha = String(opacityValue)
  const percentage = alpha.endsWith('%')
    ? alpha
    : Number.isFinite(Number(alpha))
      ? `${Number(alpha) * 100}%`
      : `calc(${alpha} * 100%)`
  return `color-mix(in srgb, var(${name}) ${percentage}, transparent)`
}

const withOpacitySupport = (colors) =>
  Object.fromEntries(
    Object.entries(colors).map(([key, value]) => {
      if (typeof value === 'string') {
        const match = value.match(/^var\((--[^)]+)\)$/)
        return [key, match ? colorVar(match[1]) : value]
      }
      return [key, withOpacitySupport(value)]
    }),
  )

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: withOpacitySupport({
        brand: 'var(--brand)',
        'brand-hover': 'var(--brand-hover)',
        'brand-soft': 'var(--brand-soft)',
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: 'var(--card)',
        'card-foreground': 'var(--card-foreground)',
        popover: 'var(--popover)',
        'popover-foreground': 'var(--popover-foreground)',
        primary: 'var(--primary)',
        'primary-foreground': 'var(--primary-foreground)',
        secondary: 'var(--secondary)',
        'secondary-foreground': 'var(--secondary-foreground)',
        muted: 'var(--muted)',
        'muted-foreground': 'var(--muted-foreground)',
        accent: 'var(--accent)',
        'accent-foreground': 'var(--accent-foreground)',
        destructive: 'var(--destructive)',
        'destructive-foreground': 'var(--destructive-foreground)',
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        chart: {
          1: 'var(--chart-1)',
          2: 'var(--chart-2)',
          3: 'var(--chart-3)',
          4: 'var(--chart-4)',
          5: 'var(--chart-5)',
        },
        sidebar: {
          DEFAULT: 'var(--sidebar-background)',
          foreground: 'var(--sidebar-foreground)',
          primary: 'var(--sidebar-primary)',
          'primary-foreground': 'var(--sidebar-primary-foreground)',
          accent: 'var(--sidebar-accent)',
          'accent-foreground': 'var(--sidebar-accent-foreground)',
          border: 'var(--sidebar-border)',
          ring: 'var(--sidebar-ring)',
        },
        hj: {
          bg: 'var(--hj-bg)',
          sidebar: 'var(--hj-sidebar)',
          'sidebar-border': 'var(--hj-sidebar-border)',
          card: 'var(--hj-card)',
          elevated: 'var(--hj-elevated)',
          input: 'var(--hj-input)',
          'calendar-empty': 'var(--hj-calendar-empty)',
          border: 'var(--hj-border)',
          'border-soft': 'var(--hj-border-soft)',
          'border-mid': 'var(--hj-border-mid)',
          'border-strong': 'var(--hj-border-strong)',
          'border-stronger': 'var(--hj-border-stronger)',
          text: 'var(--hj-text)',
          'text-soft': 'var(--hj-text-soft)',
          muted: 'var(--hj-muted)',
          'muted-2': 'var(--hj-muted-2)',
          'muted-3': 'var(--hj-muted-3)',
          'muted-4': 'var(--hj-muted-4)',
          nav: 'var(--hj-nav)',
          'nav-icon': 'var(--hj-nav-icon)',
          brand: 'var(--hj-brand)',
          'brand-hover': 'var(--hj-brand-hover)',
          'brand-soft': 'var(--hj-brand-soft)',
          eyebrow: 'var(--hj-eyebrow)',
          success: 'var(--hj-success)',
          danger: 'var(--hj-danger)',
          'danger-hover': 'var(--hj-danger-hover)',
          'danger-soft': 'var(--hj-danger-soft)',
          'brand-tint-text': 'var(--hj-brand-tint-text)',
          overlay: 'var(--hj-overlay)',
          'success-bg': 'var(--hj-success-bg)',
          'success-border': 'var(--hj-success-border)',
          'danger-bg': 'var(--hj-danger-bg)',
          'danger-border': 'var(--hj-danger-border)',
          'brand-bg': 'var(--hj-brand-bg)',
          'brand-border': 'var(--hj-brand-border)',
          'brand-soft-bg': 'var(--hj-brand-soft-bg)',
          paper: 'var(--hj-paper)',
          'paper-via': 'var(--hj-paper-via)',
          'paper-to': 'var(--hj-paper-to)',
          'paper-ink': 'var(--hj-paper-ink)',
          'paper-ink-soft': 'var(--hj-paper-ink-soft)',
          'paper-muted': 'var(--hj-paper-muted)',
          'paper-muted-2': 'var(--hj-paper-muted-2)',
          'paper-brand': 'var(--hj-paper-brand)',
          'paper-brand-deep': 'var(--hj-paper-brand-deep)',
          'on-media': 'var(--hj-on-media)',
          'on-media-soft': 'var(--hj-on-media-soft)',
          'on-media-muted': 'var(--hj-on-media-muted)',
          'ink-surface': 'var(--hj-ink-surface)',
          'on-ink': 'var(--hj-on-ink)',
          'on-ink-soft': 'var(--hj-on-ink-soft)',
          'on-ink-muted': 'var(--hj-on-ink-muted)',
          'ink-accent': 'var(--hj-ink-accent)',
          'ink-card': 'var(--hj-ink-card)',
        },
      }),
      fontFamily: {
        sans: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
        serif: ['var(--font-serif)'],
      },
      borderRadius: {
        DEFAULT: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
      },
      boxShadow: {
        menu: 'var(--hj-menu-shadow)',
      },
      animation: {
        progress: 'progress 1.1s ease-in-out infinite',
      },
      keyframes: {
        progress: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(300%)' },
        },
      },
    },
  },
  plugins: [],
}
