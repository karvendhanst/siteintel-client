// Preserve the table and its controls. Show field labels beside each value on narrow screens.
export const responsiveTable = (labels, breakpoint = 'sm') => theme => ({
  [theme.breakpoints.down(breakpoint)]: {
    display: 'block', position: 'relative',
    '& thead': { display: 'block', position: 'absolute', top: 0, left: 0, width: '1px', height: '1px', clipPath: 'inset(50%)', overflow: 'hidden' },
    '& tbody': { display: 'block' },
    '& tbody tr': {
      display: 'grid', gap: 1, p: 1.5, gridTemplateColumns: 'minmax(0, 1fr)',
      borderTop: '1px solid', borderColor: 'divider',
    },
    '& tbody td:not([colspan])': {
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      minWidth: 0, maxWidth: '100%', width: 'auto', whiteSpace: 'normal',
      overflowWrap: 'anywhere', border: 0, p: 0, gap: 1, textAlign: 'right',
      '& > *': { minWidth: 0, maxWidth: '100%' },
      '&:first-of-type': { justifyContent: 'flex-start', textAlign: 'left', fontWeight: 500 },
      '&:last-of-type': { justifyContent: labels.at(-1) ? 'space-between' : 'flex-end' },
      '& .MuiTypography-noWrap': { whiteSpace: 'normal', overflowWrap: 'anywhere' },
    },
    ...Object.fromEntries(labels.map((label, i) => [
      '& tbody td:nth-of-type(' + (i + 1) + '):not([colspan])::before',
      label ? { content: JSON.stringify(label), color: 'text.secondary', typography: 'caption', flexShrink: 0, maxWidth: '44%', textAlign: 'left' } : {},
    ])),
  },
});
