import { demoMode } from '../../../demoMode';
import { responsiveTable } from '../../../components/responsiveTable';
import NdeCommonLoader from '../../../loader/NdeCommonLoader';
import { useEffect, useState } from 'react';
import {
  Alert,
  Card,
  Chip,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import ComputerIcon from '@mui/icons-material/Computer';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import { siteAuditApi } from '../api/siteAuditApi.js';
                  import KeyboardArrowRightOutlinedIcon from '@mui/icons-material/KeyboardArrowRightOutlined';


export default function LighthouseTab({ auditId, onOpenReport }) {
  const [strategy, setStrategy] = useState('all');
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoading(true);
      setError(null);

      try {
        const res = await siteAuditApi.listLighthouse(auditId, {
          strategy: strategy === 'all' ? undefined : strategy,
          pageSize: 100,
        });
        if (active) setRuns(res.items || []);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load Lighthouse runs.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [auditId, strategy]);

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <ToggleButtonGroup
          sx={{ flexWrap: "wrap" }}
          size="small"
          exclusive
          value={strategy}
          onChange={(_e, val) => val && setStrategy(val)}
        >
          <ToggleButton value="all">All Devices</ToggleButton>
          <ToggleButton value="mobile">
            Mobile
          </ToggleButton>
          <ToggleButton value="desktop">
            Desktop
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      {loading && !runs.length && <NdeCommonLoader title="Loading reports" />}
      {!loading && runs.length === 0 && (
        <Alert severity="info">
          No Lighthouse runs recorded for this audit yet.
        </Alert>
      )}

      {runs.length > 0 && (
        <Card>
          <TableContainer>
            <Table sx={responsiveTable(["",""], 'sm')} size="small">
              <TableHead>
                <TableRow>
                  <TableCell>URL</TableCell>
                  <TableCell align="right" sx={{ width: 120 }}>
                    Report
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {runs.map((run) => {
                  const runId = run.id || run._id;
                  const reportHref = (demoMode ? "/demo" : "") + `/audit/${encodeURIComponent(auditId)}/lighthouse/${encodeURIComponent(runId)}`;
                  return (
                    <TableRow key={runId} hover>
                      <TableCell>
                        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minWidth: 0 }}>
                          <Typography variant="body2" noWrap title={run.url}>
                            {run.url}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <Link
                          href={reportHref}
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenReport?.(runId);
                          }}
                          underline="hover"
                          sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.5,
                            fontWeight: 500,
                           
                          }}
                        >
                          View
                                            <KeyboardArrowRightOutlinedIcon sx={{textAlign: 'center' }} />

                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </Stack>
  );
}
