export const CHANNEL_COLORS = {
  Direct: '#64748b',
  'Organic Search': '#10b981',
  'Paid Search': '#3b82f6',
  'Organic Social': '#ec4899',
  'Paid Social': '#a855f7',
  Referral: '#f59e0b',
  Email: '#06b6d4',
  'AI Assistant': '#8b5cf6',
  Display: '#f97316',
  Other: '#94a3b8',
};

export const getChannelColor = (channel) => CHANNEL_COLORS[channel] || '#94a3b8';

export const colorForChannel = getChannelColor;

export default CHANNEL_COLORS;
