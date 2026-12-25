import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Avatar, Box, Button, Divider, Menu, MenuItem, Stack, Typography } from '@mui/material';
import { useAuth } from '../auth/AuthContext';
import SiteIntelBrand from '../../components/SiteIntelBrand';
import { ModeToggle } from '../../theme/Appearance';
import Pricing from './Pricing';
import ReportPreview from './ReportPreview';
import NdeCommonLoader from '../../loader/NdeCommonLoader';
import './public.css';

const DemoPage = lazy(() => import('../demo/DemoPage'));

const steps = [
  ['Verify your domain', 'Register your website and verify ownership using DNS, a meta tag or a verification file.'],
  ['Measure traffic', 'Install the tracking script to see how visitors find your site and which pages lead to conversions.'],
  ['Prioritize fixes', 'Run an audit, review critical issues and use mobile and desktop Lighthouse reports to guide your changes.'],
];
const questions = [
  ['Can I try SiteIntel without an account?', 'Yes. Open the demo to explore sample analytics, audit findings and Lighthouse results. You only need an account to connect your own website.'],
  ['Do I need to install a script for a site audit?', 'No. After verifying ownership, you can run a site audit. The tracking script is only needed to collect visitor analytics.'],
  ['Will my access renew automatically?', 'No. Renew manually whenever you need access.'],
];
const titles = { home: 'Website analytics and audits', pricing: 'Pricing', demo: 'Sample reports' };

function AccountMenu() {
  const { user, loading, logout } = useAuth();
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);
  if (loading) return <Box aria-hidden sx={{ width: 72, height: 36 }} />;
  if (!user) return <Button component={Link} to="/sign-in" variant="outlined">Sign in</Button>;

  const label = user.name || user.email;
  return (
    <>
      <Button
        aria-label={`Account menu for ${label}`}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? 'account-menu' : undefined}
        onClick={event => setAnchor(event.currentTarget)}
        sx={{ gap: 1, minWidth: 36, px: { xs: 0.5, md: 1 }, color: 'text.primary' }}
      >
        <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 14 }}>
          {label.charAt(0).toUpperCase()}
        </Avatar>
        <Typography variant="body2" noWrap sx={{ maxWidth: 128, display: { xs: 'none', md: 'block' } }}>
          {label}
        </Typography>
      </Button>
      <Menu id="account-menu" anchorEl={anchor} open={Boolean(anchor)} onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ px: 2, py: 1, minWidth: 210, maxWidth: 'min(290px, 85vw)', overflowWrap: 'anywhere' }}>
          {user.name && <Typography variant="body2" fontWeight={500}>{user.name}</Typography>}
          <Typography variant="caption" color="text.secondary">{user.email}</Typography>
        </Box>
        <Divider />
        <MenuItem component={Link} to="/overview" onClick={close}>Dashboard</MenuItem>
        <MenuItem component={Link} to="/billing" onClick={close}>Billing &amp; Usage</MenuItem>
        <Divider />
        <MenuItem onClick={() => { close(); logout().catch(() => {}); }}>Sign out</MenuItem>
      </Menu>
    </>
  );
}

function Hero() {
  const { user, loading } = useAuth();
  return (
    <section className="si-hero">
      <div className="si-copy">
        <Typography component="h1">
          <>See where visits start.<Box component="span" color="primary.main" display="block">Find what slows them down.</Box></>
        </Typography>
        <Typography component="p" color="text.secondary">
          Track traffic and conversions, find broken pages and check website speed with Lighthouse. Verify your domain once to use all three tools.
        </Typography>
        <Stack direction="row" gap={1.5} flexWrap="wrap">
          {!loading && <Button component={Link} variant="contained" to={user ? '/overview' : '/register'}>
            {user ? 'Open dashboard' : 'Create account'}
          </Button>}
          <Button component={Link} variant="outlined" to="/demo">
            Explore demo
          </Button>
        </Stack>
        {!loading && !user && <Typography variant="caption" display="block" mt={2}>No signup needed for sample reports.</Typography>}
      </div>
      <ReportPreview />
    </section>
  );
}

export default function PublicSite({ page }) {
  useEffect(() => {
    document.title = titles[page] + ' | SiteIntel';
    window.scrollTo(0, 0);
    return () => { document.title = 'SiteIntel | Website analytics and audits'; };
  }, [page]);
  return (
    <Box className="si-public" sx={{ '--line': theme => theme.palette.divider }}>
      <header>
        <Link to="/" aria-label="SiteIntel home"><SiteIntelBrand /></Link>
        <nav aria-label="Public navigation">
          <NavLink to="/" end>Product</NavLink>
          <NavLink to="/demo">Demo</NavLink>
          <NavLink to="/pricing">Pricing</NavLink>
        </nav>
        <Stack direction="row" alignItems="center" gap={1}>
          <ModeToggle />
          <AccountMenu />
        </Stack>
      </header>
      <main key={page}>
        {page === 'home' && <Hero />}
        {page === 'demo' && <Suspense fallback={<NdeCommonLoader />}><DemoPage /></Suspense>}
        {page === 'home' && (
          <section className="si-section">
            <Typography component="h2" className="si-heading">From setup to your first report</Typography>
            <div className="si-steps">
              {steps.map(([name, text], i) => <div key={name}>
                <Typography color="primary" variant="caption">0{i + 1}</Typography>
                <Typography component="h3" my={1} fontWeight={500}>{name}</Typography>
                <Typography variant="body2">{text}</Typography>
              </div>)}
            </div>
          </section>
        )}
        {page !== 'demo' && <Pricing full={page === 'pricing'} />}
        {page !== 'demo' && (
          <section className="si-section">
            <Typography component="h2" className="si-heading">Common questions</Typography>
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>{question}</summary>
                <Typography variant="body2" maxWidth={680} mb={2}>{answer}</Typography>
              </details>
            ))}
          </section>
        )}
      </main>
      <footer>
        <Typography variant="body2">SiteIntel</Typography>
        <Button component={Link} to="/overview">Open dashboard</Button>
      </footer>
    </Box>
  );
}
