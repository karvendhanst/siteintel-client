import VisitChart from './VisitChart';
import Language from '@mui/icons-material/Language';
import { Box, Paper, Stack, Typography } from '@mui/material';

const reports = ['Analytics', 'Site Audit', 'SEO Reports'];
import { findings } from '../demo/previewData';

export default function ReportPreview({index,setIndex}) {
  return (
    <Paper variant="outlined" className="si-preview">
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
        <Stack direction="row" alignItems="center" gap={1}><Language color="primary" sx={{fontSize:17}}/><Typography fontWeight={500}>store.example</Typography></Stack>
      </Stack>
      <Box role="group" aria-label="Report preview" className="si-switch" sx={{ borderColor: 'divider', color: 'primary.main' }}>
        {reports.map((name,i) => <button key={name} type="button" aria-pressed={index === i}
          onClick={() => setIndex(i)}>{name}</button>)}
      </Box>
      <Box key={index} className="si-report" sx={{ '& svg': { color: 'primary.main' } }}>
        {index === 0 ? <VisitChart /> : <>
          <Typography variant="body1" fontWeight={500}>
            {index === 1 ? '48 pages scanned' : 'Google Search · Top queries'}
          </Typography>
          {(index === 1 ? findings : [['linen throw','252 clicks','Search results · Web'],['ceramic mug','308 clicks','Search results · Web'],['oak desk','364 clicks','Search results · Web']]).map(([name,value,action]) => (
            <Box key={name} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.25, mt: 1.25 }}>
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography fontWeight={500}>{name}</Typography>
                <Typography sx={{ whiteSpace: 'nowrap' }} color="primary">{value}</Typography>
              </Stack>
              <Typography variant="body2" mt={.5}>{action}</Typography>
            </Box>
          ))}
        </>}
      </Box>
    </Paper>
  );
}
