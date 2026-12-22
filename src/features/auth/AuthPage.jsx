import { Link, useLocation } from 'react-router-dom';
import { ModeToggle } from '../../theme/Appearance';
import SiteIntelBrand from '../../components/SiteIntelBrand';
import { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';

const AuthPage = ({ signup }) => {
  const { login, register } = useAuth();
  const { pathname, search, state } = useLocation();
  const from = state?.from || pathname + search;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!signup) {
        await login({ email, password });
        toast.success('Signed in');
      } else {
        await register({
          name,
          email,
          password,
        });
        toast.success('Account created');
      }
    } catch {
      // Toast is already displayed by analyticsHttp
    } finally {
      setSubmitting(false);
    }
  };



  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 408, p: { xs: 3, sm: 4 } }}>
        <Stack component="form" onSubmit={handleSubmit} spacing={2.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Link to="/" aria-label="SiteIntel home"><SiteIntelBrand /></Link>
            <ModeToggle />
          </Stack>
          <Typography component="h1" variant="body1" fontWeight={500}>{signup ? 'Create your account' : 'Sign in to SiteIntel'}</Typography>
          {signup && <TextField required label="Full name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />}
          <TextField required type="email" label="Email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <TextField required type="password" label="Password" autoComplete={signup ? 'new-password' : 'current-password'}
            helperText={signup ? 'Use 6 to 128 characters.' : undefined}
            slotProps={{ htmlInput: signup ? { minLength: 6, maxLength: 128 } : {} }}
            value={password} onChange={e => setPassword(e.target.value)} />
          <Button variant="contained" type="submit" loading={submitting}>
            {signup ? 'Create account' : 'Sign in'}
          </Button>
          <Button component={Link} to={signup ? '/sign-in' : '/register'} state={{ from }} disabled={submitting}>
            {signup ? 'Already registered? Sign in' : 'New to SiteIntel? Create an account'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};
export default AuthPage;
