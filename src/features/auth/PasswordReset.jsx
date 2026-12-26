import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Button } from '@mui/material';
import OtpInput from '../../components/OtpInput';
import { authApi } from '../../services/authApi';

const titles = ['Forgot password?', 'Check your email', 'Create a new password', 'Password updated'];
const actions = ['Send reset code', 'Verify code', 'Update password'];

export default function PasswordReset({from}) {
  const {state}=useLocation();
  const [email,setEmail]=useState(state?.email || '');
  const [code,setCode]=useState('');
  const [password,setPassword]=useState('');
  const [repeat,setRepeat]=useState('');
  const [visible,setVisible]=useState(false);
  const [step,setStep]=useState(0);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [remaining,setRemaining]=useState(0);
  const token=useRef(null);
  const title=useRef(null);
  useEffect(()=>{title.current?.focus();},[step]);
  useEffect(()=>{
    if(!remaining) return;
    const timer=setTimeout(()=>setRemaining(n=>n-1),1000);
    return ()=>clearTimeout(timer);
  },[remaining]);

  function restart() {
    token.current=null;
    setPassword(''); setRepeat(''); setVisible(false);
    setStep(0); setError(''); setCode('');
  }

  async function submit(event,resend=false) {
    event.preventDefault();
    if(busy) return;
    setError('');
    if(step===2 && password!==repeat) return setError('The passwords do not match.');
    setBusy(true);
    try {
      if(step===0 || resend) {
        const {data}=await authApi.requestReset(email.trim());
        setRemaining(data.retryAfter);
        setStep(1);
        setCode('');
      } else if(step===1) {
        const {data}=await authApi.verifyReset(email.trim(),code);
        token.current=data.token;
        setCode('');
        setStep(2);
      } else if(step===2) {
        await authApi.finishReset(token.current,password);
        token.current=null;
        setPassword(''); setRepeat(''); setStep(3);
      }
    } catch(err) {
      if(step===2 && err.response?.status===403) restart();
      setError(err.response?.data?.message || 'Unable to connect. Please try again.');
    } finally {setBusy(false);}
  }

  return <form className="auth-form" onSubmit={submit} aria-labelledby="reset-title">
    <header>
      {step<3 && <small style={{color:'var(--link)'}}>Step {step+1} of 3</small>}
      <h1 id="reset-title" tabIndex={-1} ref={title}>{titles[step]}</h1>
      <p>{[
        'Enter your account email to request a six-digit reset code.',
        'If an account exists for '+email.trim()+', you’ll receive a code valid for 10 minutes. Check your spam folder too.',
        'Use 12 to 128 characters. Complete this step within five minutes.',
        'Previous sessions have been signed out. Sign in with your new password.'
      ][step]}</p>
    </header>
    {step===0 && <label className="auth-field">Email address
      <input required type="email" autoComplete="email" placeholder="you@company.com" maxLength={200}
        value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/>
    </label>}
    {step===1 && <OtpInput value={code} onChange={setCode} disabled={busy}/>}
    {step===2 && <>
      <input hidden readOnly autoComplete="username" value={email}/>
      <div className="auth-field">
        <label htmlFor="new-password">New password</label>
        <div className="auth-password">
          <input id="new-password" required minLength={12} maxLength={128} disabled={busy}
            type={visible?'text':'password'} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/>
          <button type="button" aria-controls="new-password repeat-password" onClick={()=>setVisible(!visible)}>{visible?'Hide':'Show'}</button>
        </div>
      </div>
      <label className="auth-field">Confirm new password
        <input id="repeat-password" required minLength={12} maxLength={128} disabled={busy}
          type={visible?'text':'password'} autoComplete="new-password" value={repeat} onChange={e=>setRepeat(e.target.value)}/>
      </label>
    </>}
    {error && <Alert severity="error">{error}</Alert>}
    {step<3 && <Button type="submit" variant="contained" className="auth-submit" loading={busy}
      disabled={step===1 && !/^\d{6}$/.test(code)}>{actions[step]}</Button>}
    {step===1 && <div className="auth-actions">
      <Button disabled={busy} onClick={restart}>Edit email</Button>
      <Button disabled={busy || remaining>0} onClick={e=>submit(e,true)}>
        {remaining?'Resend in '+remaining+'s':'Resend code'}
      </Button>
    </div>}
    <Button component={Link} to="/sign-in" replace state={{from}} disabled={busy}
      variant={step===3?'contained':'text'}>Back to sign in</Button>
  </form>;
}
