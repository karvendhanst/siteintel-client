import { Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import { EmptyState } from '../components/common/DashboardPrimitives';

export const IssuesPage = () => {
  const navigate = useNavigate();
  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Issues</Typography>
      <EmptyState
        title="Cross-website issue tracking"
        description="View and prioritize issues detected in your Site Audits. Open any audit to inspect and export its full issue breakdown."
        action={
          <Button variant="contained" onClick={() => navigate('/audit')}>
            Go to Site Audit
          </Button>
        }
      />
    </Stack>
  );
};

export const ReportsPage = () => {
  const navigate = useNavigate();
  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Reports</Typography>
      <EmptyState
        title="Audit & Analytics reports"
        description="CSV issue exports and Lighthouse HTML/JSON reports are available inside each completed audit, and breakdown exports inside Website Analytics."
        action={
          <Stack direction="row" spacing={1.5} justifyContent="center">
            <Button variant="outlined" onClick={() => navigate('/analytics')}>
              Open Analytics
            </Button>
            <Button variant="contained" onClick={() => navigate('/audit')}>
              Open Site Audit
            </Button>
          </Stack>
        }
      />
    </Stack>
  );
};

export const WorkspacePage = () => {
  const { user } = useAuth();
  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Team / Workspace</Typography>
      <Card>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>
            {user?.workspace?.name || 'Default Workspace'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Role: {user?.role || 'owner'} • Account: {user?.email}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
            Multi-member invitations and RBAC permissions will be enabled in the workspace collaboration phase.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};

const PLANS = [
  { name: 'Free', price: '₹0/mo', details: '1 website • 2 audits/mo • 7-day analytics history' },
  { name: 'Starter', price: '₹199/mo', details: '2 websites • 10 audits/mo • 30-day history' },
  { name: 'Growth', price: '₹499/mo', details: '5 websites • 50 audits/mo • 90-day history • Events & Conversions' },
  { name: 'Agency', price: '₹999/mo', details: '15 websites • 150 audits/mo • Client workspaces • White-label' },
];

export const BillingPage = () => (
  <Stack spacing={2.5}>
    <Typography variant="h4">Billing & Plans</Typography>
    <Typography variant="body2" color="text.secondary">
      Introductory SiteIntel pricing plans. Centralized usage enforcement will be connected in Phase 6.
    </Typography>
    <Grid container spacing={2}>
      {PLANS.map((plan) => (
        <Grid item xs={12} sm={6} lg={3} key={plan.name}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={700}>
                {plan.name}
              </Typography>
              <Typography variant="h5" sx={{ my: 1 }}>
                {plan.price}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {plan.details}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  </Stack>
);

export const SettingsPage = () => {
  const { user } = useAuth();
  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Settings</Typography>
      <Card>
        <CardContent>
          <Typography variant="subtitle1" gutterBottom>
            Profile
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Name: {user?.name || '—'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Email: {user?.email || '—'}
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
};
