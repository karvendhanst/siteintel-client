import { FormControl, MenuItem, Select } from '@mui/material';

const PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7days', label: 'Last 7 days' },
  { value: '28days', label: 'Last 28 days' },
  { value: '90days', label: 'Last 90 days' },
];

const AnalyticsDateRangePicker = ({ value, onChange }) => {
  const preset = value?.preset || '28days';
  return (
    <FormControl size="small" sx={{ minWidth: 150 }}>
      <Select
        value={preset}
        onChange={(e) => onChange({ ...value, preset: e.target.value })}
      >
        {PRESETS.map((item) => (
          <MenuItem key={item.value} value={item.value}>
            {item.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default AnalyticsDateRangePicker;
