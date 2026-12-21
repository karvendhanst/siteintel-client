import { useState } from 'react';
import {
  Box,
  Button,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import BarChartIcon from '@mui/icons-material/BarChart';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';

const AuthPage = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
        toast.success('Signed in');
      } else {
        await register({
          name,
          email,
          password,
          ...(workspaceName.trim() ? { workspaceName: workspaceName.trim() } : {}),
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
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2,
      }}
    >
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 420, p: 3.5, borderRadius: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={2}>
          <BarChartIcon color="primary" />
          <Typography variant="h6" fontWeight={700}>
            Website Analytics
          </Typography>
        </Stack>

        <Tabs
          value={mode}
          onChange={(_e, next) => setMode(next)}
          variant="fullWidth"
          sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab value="login" label="Sign In" />
          <Tab value="register" label="Create Account" />
        </Tabs>

        <form onSubmit={handleSubmit}>
          <Stack spacing={2}>
            {mode === 'register' && (
              <>
                <TextField
                  label="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Workspace Name (optional)"
                  placeholder="My Company"
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  fullWidth
                />
              </>
            )}
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              helperText={mode === 'register' ? 'Minimum 6 characters' : undefined}
            />
            <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </Button>
          </Stack>
        </form>
      </Paper>
    </Box>
  );
};

export default AuthPage;
