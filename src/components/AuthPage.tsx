import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Activity, ArrowLeft, ArrowRight, ArrowUpRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  systemRole: string;
  status: string;
  organizationId: string;
  organizationName: string;
  organizationRole: string;
}

interface AuthPageProps {
  onAuthenticated: (user: AuthUser) => void;
  onBack: () => void;
}


export const AuthPage: React.FC<AuthPageProps> = ({ onAuthenticated, onBack }) => {
  const invitationToken = new URLSearchParams(window.location.search).get('invite') || '';
  const [mode, setMode] = useState<'login' | 'register'>(invitationToken ? 'register' : 'login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (mode === 'register' && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ fullName, email, password, ...(mode === 'register' && invitationToken ? { inviteToken: invitationToken } : {}) })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Your request could not be completed.');
      if (mode === 'login' && invitationToken) {
        const accepted = await fetch('/api/org/invitations/accept', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ inviteToken: invitationToken })
        });
        const acceptedPayload = await accepted.json();
        if (!accepted.ok) throw new Error(acceptedPayload.error || 'Unable to accept this invitation.');
        const sessionResponse = await fetch('/api/auth/session', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        const sessionPayload = await sessionResponse.json();
        if (sessionResponse.ok && sessionPayload.user) {
          window.history.replaceState(null, '', window.location.pathname + window.location.hash);
          onAuthenticated(sessionPayload.user as AuthUser);
          return;
        }
      }
      if (invitationToken) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
      onAuthenticated(payload.user as AuthUser);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="vx-auth">
      <section className="vx-auth-story">
        <div className="vx-auth-story-top">
          <a className="vx-auth-brand" href="#" onClick={event => { event.preventDefault(); onBack(); }}>
            <span><Activity size={17}/></span> VELTRIX
          </a>
          <button className="vx-auth-back" onClick={onBack}><ArrowLeft size={14}/> Back to site</button>
        </div>

        <div className="vx-auth-story-main">
          <span className="vx-auth-kicker"><i/> PRIVATE WORKSPACE / ACCESS PORTAL</span>
          <motion.h1 initial={{opacity:0,y:24}} animate={{opacity:1,y:0}} transition={{duration:.7}}>
            The next move<br/>starts with<br/><em>knowing.</em>
          </motion.h1>
          <motion.p initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.6,delay:.14}}>
            Your competitive landscape, research history and market signals—brought into one focused workspace.
          </motion.p>
        </div>

        <div className="vx-auth-visual" aria-hidden="true">
          <div className="vx-auth-visual-cross vx-auth-cross-a"/>
          <div className="vx-auth-visual-cross vx-auth-cross-b"/>
          <div className="vx-auth-visual-ring vx-auth-ring-one"/>
          <div className="vx-auth-visual-ring vx-auth-ring-two"/>
          <div className="vx-auth-visual-ring vx-auth-ring-three"/>
          <motion.div className="vx-auth-sweep" animate={{rotate:360}} transition={{duration:34,repeat:Infinity,ease:"linear"}}/>
          <motion.span className="vx-auth-pulse vx-auth-pulse-one" animate={{scale:[.8,1.4,.8],opacity:[.35,1,.35]}} transition={{duration:2.8,repeat:Infinity}}/>
          <motion.span className="vx-auth-pulse vx-auth-pulse-two" animate={{scale:[.8,1.4,.8],opacity:[.25,.9,.25]}} transition={{duration:3.4,repeat:Infinity,delay:1}}/>
          <motion.div className="vx-auth-signal-scan" animate={{x:["-20%","120%"]}} transition={{duration:5.5,repeat:Infinity,ease:"linear"}}/>
          <motion.div className="vx-auth-data-chip vx-auth-chip-a" animate={{y:[0,-8,0],opacity:[.7,1,.7]}} transition={{duration:5,repeat:Infinity}}><small>MARKET PULSE / 01</small><b>New signal registered</b></motion.div>
          <motion.div className="vx-auth-data-chip vx-auth-chip-b" animate={{y:[0,7,0],opacity:[.65,1,.65]}} transition={{duration:6,repeat:Infinity,delay:1}}><small>NETWORK STATUS</small><b>Connected / 04</b></motion.div>
          <div className="vx-auth-visual-label"><small>FIELD / 001</small><b>Signal detected</b><span>Market movement observed</span></div>
          <div className="vx-auth-visual-coordinate">V / INTELLIGENCE SYSTEMS</div>
        </div>

        <div className="vx-auth-story-foot"><ShieldCheck size={14}/> PRIVATE SESSION <i/> ENCRYPTED CREDENTIALS</div>
      </section>

      <section className="vx-auth-panel">
        <div className="vx-auth-panel-head">
          <span className="vx-auth-panel-kicker">VELTRIX / WORKSPACE ACCESS</span>
          <div className="vx-auth-switch">
            <motion.button whileHover={{y:-2}} whileTap={{scale:.97}} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</motion.button>
            <motion.button whileHover={{y:-2}} whileTap={{scale:.97}} className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError(''); }}>Create account</motion.button>
          </div>
        </div>

        <motion.div key={mode} className="vx-auth-form-wrap" initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.32}}>
          <div className="vx-auth-form-heading">
            <span className="vx-auth-panel-kicker">{mode === 'login' ? 'RETURN TO YOUR DESK' : 'CREATE YOUR ACCESS'}</span>
            <h2>{mode === 'login' ? 'Welcome back.' : 'Start with VELTRIX.'}</h2>
            <p>{mode === 'login' ? 'Enter your credentials to continue.' : 'Create an account to enter the preview workspace.'}</p>
          </div>

          <form className="vx-auth-form" onSubmit={submit}>
            {mode === 'register' ? (
              <label><span>FULL NAME</span><div className="vx-auth-input"><input value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" placeholder="Your name" minLength={2} maxLength={100} required/><Activity size={15}/></div></label>
            ) : null}
            <label><span>EMAIL ADDRESS</span><div className="vx-auth-input"><Mail size={15}/><input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="you@company.com" maxLength={254} required/></div></label>
            <label><span>PASSWORD</span><div className="vx-auth-input"><LockKeyhole size={15}/><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'login' ? 'Enter your password' : 'At least 10 characters'} minLength={mode === 'login' ? 1 : 10} maxLength={128} required/><button type="button" className="vx-auth-eye" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={15}/> : <Eye size={15}/>}</button></div></label>
            {mode === 'register' ? (
              <label><span>CONFIRM PASSWORD</span><div className="vx-auth-input"><LockKeyhole size={15}/><input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Re-enter your password" minLength={10} maxLength={128} required/></div></label>
            ) : null}
            {error ? <div className="vx-auth-error" role="alert">{error}</div> : null}
            <motion.button className="vx-auth-submit" type="submit" disabled={busy} whileHover={{y:-3}} whileTap={{scale:.985}}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Continue to workspace' : 'Create account'}
              <ArrowUpRight size={15}/>
            </motion.button>
          </form>

          <div className="vx-auth-switch-copy">
            {mode === 'login' ? <>New to VELTRIX? <button onClick={() => { setMode('register'); setError(''); }}>Create an account <ArrowRight size={13}/></button></> : <>Already have access? <button onClick={() => { setMode('login'); setError(''); }}>Sign in <ArrowRight size={13}/></button></>}
          </div>
        </motion.div>

        <div className="vx-auth-panel-foot"><span>VELTRIX / PREVIEW ACCESS</span><span>YOUR MARKET. IN FOCUS.</span></div>
      </section>
    </div>
  );
};
