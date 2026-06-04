import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { AppDispatch, RootState } from '../app/store';
import { login, clearError } from '../features/auth/authSlice';
import {
  Tractor,
  Globe,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  User,
  Lock,
} from 'lucide-react';

// ─── Inline styles as constants for clarity ──────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    fontFamily: "'Georgia', 'Times New Roman', serif",
    backgroundColor: '#F5F0E8',
  },
  leftPanel: {
    width: '45%',
    background: 'linear-gradient(160deg, #1B3A0F 0%, #2D5016 50%, #3B6B1A 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 48px',
    position: 'relative',
    overflow: 'hidden',
  },
  leftPanelPattern: {
    position: 'absolute',
    inset: 0,
    opacity: 0.06,
    backgroundImage: `radial-gradient(circle at 20% 20%, #A8D060 0%, transparent 50%),
                      radial-gradient(circle at 80% 80%, #6B8E23 0%, transparent 50%)`,
    backgroundSize: '400px 400px',
  },
  brandIcon: {
    width: 72,
    height: 72,
    background: 'rgba(255,255,255,0.12)',
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
    border: '2px solid rgba(255,255,255,0.2)',
    color: '#E8F5D0',
  },
  brandTitle: {
    color: '#E8F5D0',
    fontSize: 38,
    fontWeight: 700,
    letterSpacing: '-0.5px',
    marginBottom: 12,
    textAlign: 'center',
    lineHeight: 1.1,
  },
  brandTagline: {
    color: 'rgba(232, 245, 208, 0.7)',
    fontSize: 15,
    lineHeight: 1.7,
    textAlign: 'center',
    maxWidth: 280,
    fontFamily: "'Georgia', serif",
    fontStyle: 'italic',
  },
  divider: {
    width: 48,
    height: 2,
    background: 'rgba(168, 208, 96, 0.5)',
    margin: '28px auto',
    borderRadius: 2,
  },
  statsRow: {
    display: 'flex',
    gap: 32,
    marginTop: 8,
  },
  stat: {
    textAlign: 'center',
  },
  statNumber: {
    color: '#A8D060',
    fontSize: 24,
    fontWeight: 700,
    display: 'block',
    lineHeight: 1,
    marginBottom: 4,
  },
  statLabel: {
    color: 'rgba(232, 245, 208, 0.6)',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '1px',
  },
  rightPanel: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '60px 48px',
    backgroundColor: '#FAF6EE',
  },
  formCard: {
    width: '100%',
    maxWidth: 420,
  },
  formHeading: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1B3A0F',
    marginBottom: 6,
    fontFamily: "'Georgia', serif",
  },
  formSubheading: {
    fontSize: 14,
    color: '#7A8C6E',
    marginBottom: 36,
    fontFamily: "'Georgia', serif",
    fontStyle: 'italic',
  },
  errorBox: {
    background: '#FEF2F2',
    border: '1px solid #FECACA',
    borderLeft: '4px solid #DC2626',
    borderRadius: 8,
    padding: '12px 16px',
    marginBottom: 20,
    color: '#991B1B',
    fontSize: 14,
    lineHeight: 1.5,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    display: 'block',
    fontSize: 13,
    fontWeight: 600,
    color: '#2D4A1E',
    marginBottom: 8,
    letterSpacing: '0.3px',
    textTransform: 'uppercase',
    fontFamily: "'Georgia', serif",
  },
  input: {
    width: '100%',
    padding: '13px 16px',
    border: '2px solid #D4C9B0',
    borderRadius: 10,
    fontSize: 15,
    color: '#1A1A0F',
    backgroundColor: '#FFFEF9',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    boxSizing: 'border-box',
    fontFamily: "'Georgia', serif",
  },
  passwordWrapper: {
    position: 'relative',
  },
  eyeButton: {
    position: 'absolute',
    right: 14,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#7A8C6E',
    fontSize: 18,
    padding: 0,
    lineHeight: 1,
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    background: 'linear-gradient(135deg, #2D5016 0%, #3B6B1A 100%)',
    color: '#E8F5D0',
    border: 'none',
    borderRadius: 10,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'opacity 0.2s, transform 0.1s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
    letterSpacing: '0.5px',
    fontFamily: "'Georgia', serif",
  },
  submitBtnDisabled: {
    opacity: 0.7,
    cursor: 'not-allowed',
  },
  signupPrompt: {
    textAlign: 'center',
    marginTop: 28,
    fontSize: 14,
    color: '#7A8C6E',
    fontFamily: "'Georgia', serif",
  },
  signupLink: {
    color: '#2D5016',
    fontWeight: 700,
    textDecoration: 'none',
    borderBottom: '2px solid #A8D060',
    paddingBottom: 1,
  },
  
};

// ─── Inject keyframe animation ────────────────────────────────────────────────
const injectStyles = () => {
  if (document.getElementById('agripulse-login-styles')) return;
  const style = document.createElement('style');
  style.id = 'agripulse-login-styles';
  style.textContent = `
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(16px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .ap-input:focus {
      border-color: #3B6B1A !important;
      box-shadow: 0 0 0 3px rgba(59, 107, 26, 0.15) !important;
    }
    .ap-submit:hover:not(:disabled) {
      opacity: 0.92;
      transform: translateY(-1px);
    }
    .ap-submit:active:not(:disabled) {
      transform: translateY(0);
    }
    .ap-form-card {
      animation: fadeUp 0.4s ease both;
    }
    @media (max-width: 768px) {
      .ap-left-panel { display: none !important; }
      .ap-right-panel { padding: 40px 24px !important; }
    }
  `;
  document.head.appendChild(style);
};

// ─── Component ────────────────────────────────────────────────────────────────
const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const dispatch = useDispatch<AppDispatch>();
  const navigate  = useNavigate();
  const { isLoading, error, token } = useSelector((state: RootState) => state.auth);

  // ✅ FIX 1: Local ref — locked the moment submit fires, never unlocks until
  //    navigation completes. Survives React re-renders unlike useState.
  const submittingRef = React.useRef(false);

  useEffect(() => {
    injectStyles();
    return () => { dispatch(clearError()); };
  }, [dispatch]);

  // ✅ FIX 2: If a valid token already exists (e.g. user hits Back after login),
  //    redirect immediately — don't even show the login form.
  useEffect(() => {
    if (token) navigate('/', { replace: true });
  }, [token, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // ✅ FIX 3: Hard gate — if already submitting, ignore every subsequent click
    if (submittingRef.current) return;
    if (!username.trim() || !password) return;

    submittingRef.current = true;           // lock immediately on first click
    try {
      await dispatch(login({ username: username.trim(), password })).unwrap();
      navigate('/', { replace: true });     // replace so Back button doesn't return to /login
    } catch {
      // Error is already in Redux state — no alert needed
      submittingRef.current = false;        // unlock only on failure so user can retry
    }
  };

  return (
    <div style={styles.page}>
      {/* ── Left branding panel ── */}
      <div className="ap-left-panel" style={styles.leftPanel}>
        <div style={styles.leftPanelPattern} />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={styles.brandIcon}>
  <Tractor size={36} color="#E8F5D0" />
</div>
          <div style={styles.brandTitle}>AgriPulse</div>
          <div style={styles.divider} />
          <div style={styles.brandTagline}>
            Integrated livestock management for pastoralist communities across Kajiado County
          </div>
          <div style={styles.statsRow}>
            <div style={styles.stat}>
              <span style={styles.statNumber}>5</span>
              <span style={styles.statLabel}>Roles</span>
            </div>
            <div style={styles.stat}>
              <span style={styles.statNumber}>∞</span>
              <span style={styles.statLabel}>Offline</span>
            </div>
            <div style={styles.stat}>
  <span style={styles.statNumber}>
    <Globe size={22} />
  </span>
  <span style={styles.statLabel}>Kenya</span>
</div>
          </div>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="ap-right-panel" style={styles.rightPanel}>
        <div className="ap-form-card" style={styles.formCard}>
          <h1 style={styles.formHeading}>Welcome back</h1>
          <p style={styles.formSubheading}>Sign in to manage your livestock and logistics</p>

          {/* Error message */}
          {error && (
            <div style={styles.errorBox}>
              <strong>Sign-in failed</strong><br />{error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Username */}
            <div style={styles.fieldGroup}>
              <label style={styles.label}>
  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
    <User size={14} />
    <span>Username</span>
  </div>
</label>
              <input
                className="ap-input"
                style={styles.input}
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                disabled={isLoading}
              />
            </div>

            {/* Password */}
            <div style={styles.fieldGroup}>
              <label style={styles.label}>
  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
    <Lock size={14} />
    <span>Password</span>
  </div>
</label>
              <div style={styles.passwordWrapper}>
                <input
                  className="ap-input"
                  style={styles.input}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  style={styles.eyeButton}
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              className="ap-submit"
              type="submit"
              style={{
                ...styles.submitBtn,
                ...(isLoading || submittingRef.current ? styles.submitBtnDisabled : {}),
              }}
              disabled={isLoading || submittingRef.current || !username.trim() || !password}
            >
            {isLoading ? (
  <>
    <Loader2 size={18} className="animate-spin" />
    Signing in…
  </>
) : (
  <>
    <LogIn size={18} />
    Sign In
  </>
)}
            </button>
          </form>

          <p style={styles.signupPrompt}>
            New to AgriPulse?{' '}
            <Link to="/signup" style={styles.signupLink}>
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;