import PasswordReset from './PasswordReset';
import OtpInput from '../../components/OtpInput';
import { Link, useLocation } from 'react-router-dom';
import darkLogo from '../../assets/siteintel-logo-dark.svg';
import './auth.css';
import { useEffect, useState } from 'react';
import { authApi } from '../../services/authApi';
import { Button, useTheme } from '@mui/material';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';

function BrandOrbit() {
  return (
    <svg className="auth-orbit" viewBox="0 0 300 300" aria-hidden="true">
      <g fill="none" stroke="#aecaff" strokeOpacity=".16" strokeWidth="1.3">
        <circle cx="150" cy="150" r="142" />
        <circle cx="150" cy="150" r="104" />
      </g>
      <g className="auth-orbit-outer">
        <circle cx="50" cy="49" r="4" fill="#a8bce3" />
      </g>
      <g className="auth-orbit-inner">
        <path d="M150 46a104 104 0 0 1 104 104" fill="none" stroke="#80aaff" strokeWidth="3" strokeLinecap="round" />
        <circle cx="254" cy="150" r="7.5" fill="#80aaff" />
        <circle cx="60" cy="202" r="5" fill="white" />
      </g>
      <g className="auth-orbit-mark">
        <g transform="translate(60 60) scale(2.8125)" strokeLinejoin="round" strokeWidth="2.4">
          <path d="M54.78 34.87 A24.8 24.8 0 1 1 29.13 9.22 L29.50 19.81 A14.2 14.2 0 1 0 44.19 34.50 Z" fill="#fff" stroke="#fff" />
          <path d="M35.87 4.22 A24.8 24.8 0 0 1 59.74 27.27 L49.17 28.01 A14.2 14.2 0 0 0 35.50 14.81 Z" fill="#80aaff" stroke="#80aaff" />
        </g>
      </g>
    </svg>
  );
}

const AuthPage = ({ signup, reset }) => {
  const { palette, shape } = useTheme();
  const [visible, setVisible] = useState(false);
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
    setVisible(false);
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
    <main className="auth-page" data-mode={palette.mode} style={{'--radius': shape.borderRadius + 'px'}}>
      <div className="auth-card">
      <aside className="auth-brand">
        <Link to="/" aria-label="SiteIntel home"><img src={darkLogo} alt="SiteIntel" /></Link>
        <BrandOrbit />
        <div className="auth-message">
          <strong>The full picture<br />of every site.</strong>
          <p>{reset ? 'Recover access to your SiteIntel account.' : signup ? 'Set up your account and bring your site insights into one place.' :
            'Sign in to review your traffic, site health and search performance.'}</p>
        </div>
      </aside>
      <section className="auth-panel">
        {reset ? <PasswordReset from={state?.from}/> : <>
        <div className="auth-tools">
          <span>{signup ? 'Already registered?' : 'New to SiteIntel?'}{' '}
            <Link to={signup ? '/sign-in' : '/register'} state={{ from }}>{signup ? 'Sign in' : 'Create an account'}</Link>
          </span>

        </div>
        <form className="auth-form" onSubmit={handleSubmit} aria-labelledby="auth-title">
          <header>
            <h1 id="auth-title">{verifying ? 'Verify your email' : signup ? 'Create your account' : 'Sign in to SiteIntel'}</h1>
            <p>{verifying ? <>Enter the six-digit code sent to <strong>{email}</strong>. It expires in 10 minutes.</> :
              signup ? 'All fields are required.' : 'Enter your email address and password to continue.'}</p>
          </header>
          {verifying ? (
            <OtpInput value={code} onChange={setCode} disabled={submitting} />
          ) : <>
            {signup && <label className="auth-field">Full name
              <input required autoComplete="name" placeholder="Your name" maxLength={120}
                value={name} onChange={e=>setName(e.target.value)} />
            </label>}
            <label className="auth-field">Email address
              <input required type="email" autoComplete="email" placeholder="you@company.com"
                value={email} onChange={e=>setEmail(e.target.value)} />
            </label>
            <div className="auth-field">
              <div style={{display:'flex',justifyContent:'space-between',gap:8}}>
                <label htmlFor="auth-password">Password</label>
                {!signup && <Link style={{color:'var(--link)'}} to="/forgot-password" state={{from,email}}>Forgot password?</Link>}
              </div>
              <div className="auth-password">
                <input id="auth-password" required type={visible ? 'text' : 'password'}
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  minLength={signup ? 6 : undefined} maxLength={128}
                  placeholder={signup ? 'Choose a password' : 'Enter your password'}
                  aria-describedby={signup ? 'auth-hint' : undefined}
                  value={password} onChange={e=>setPassword(e.target.value)} />
                <button type="button" aria-controls="auth-password" aria-label={visible?'Hide password':'Show password'}
                  onClick={()=>setVisible(v=>!v)}>{visible?'Hide':'Show'}</button>
              </div>
              {signup && <small id="auth-hint"><span aria-hidden="true"><i style={{width: Math.min(password.length/6,1)*100+'%'}} /></span>Use 6 to 128 characters.</small>}
            </div>
          </>}
          <Button className="auth-submit" variant="contained" type="submit" loading={submitting}
            disabled={verifying && !/^\d{6}$/.test(code)}>
            {verifying ? 'Verify and create account' : signup ? 'Create account' : 'Sign in'}
          </Button>
          {verifying && <div className="auth-actions">
            <Button type="button" disabled={submitting} onClick={()=>{setVerifying(false);setCode('');}}>Edit details</Button>
            <Button type="button" disabled={submitting || remaining>0} onClick={resend}>
              {remaining>0 ? 'Resend in '+remaining+'s' : 'Resend code'}
            </Button>
          </div>}
        </form>
        </>}
      </section>
      </div>
    </main>
  );
};

export default AuthPage;
