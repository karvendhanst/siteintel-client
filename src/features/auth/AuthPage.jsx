import { Link, useLocation } from 'react-router-dom';
import { ModeToggle } from '../../theme/Appearance';
import SiteIntelBrand from '../../components/SiteIntelBrand';
import { useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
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

  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState('');
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => setRemaining(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);

  const sendCode = async () => {
    const { data } = await authApi.requestSignupCode(email.trim());
    setCode('');
    setVerifying(true);
    setRemaining(data.retryAfter);
    toast.success('Verification code sent');
  };

  const resend = async () => {
    setSubmitting(true);
    try { await sendCode(); }
    catch { /* API client shows delivery errors. */ }
    finally { setSubmitting(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (!signup) {
        await login({ email, password });
        toast.success('Signed in');
      } else if (!verifying) {
        await sendCode();
      } else {
        await register({
          code,
          name,
          email: email.trim(),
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
          <Typography component="h1" variant="body1" fontWeight={500}>{verifying ? 'Verify your email' : signup ? 'Create your account' : 'Sign in to SiteIntel'}</Typography>
          {verifying ? <>
            <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
              Enter the six-digit code sent to <strong>{email}</strong>. It expires in 10 minutes.
            </Typography>
            <TextField required autoFocus label="Verification code" autoComplete="one-time-code"
              value={code} onChange={e => setCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 6, pattern: '[0-9]{6}' } }} />
          </> : <>
          {signup && <TextField required label="Full name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />}
          <TextField required type="email" label="Email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <TextField required type="password" label="Password" autoComplete={signup ? 'new-password' : 'current-password'}
            helperText={signup ? 'Use 6 to 128 characters.' : undefined}
            slotProps={{ htmlInput: signup ? { minLength: 6, maxLength: 128 } : {} }}
            value={password} onChange={e => setPassword(e.target.value)} />
          </>}
          <Button variant="contained" type="submit" loading={submitting} disabled={verifying && code.length !== 6}>
            {verifying ? 'Verify and create account' : signup ? 'Send verification code' : 'Sign in'}
          </Button>
          {verifying && <Stack direction="row" justifyContent="space-between">
            <Button type="button" disabled={submitting} onClick={() => { setVerifying(false); setCode(''); }}>Edit details</Button>
            <Button type="button" disabled={submitting || remaining > 0} onClick={resend}>
              {remaining > 0 ? 'Resend in ' + remaining + 's' : 'Resend code'}
            </Button>
          </Stack>}
          <Button component={Link} to={signup ? '/sign-in' : '/register'} state={{ from }} disabled={submitting}>
            {signup ? 'Already registered? Sign in' : 'New to SiteIntel? Create an account'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
};
export default AuthPage;
