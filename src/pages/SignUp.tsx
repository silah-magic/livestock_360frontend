import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../app/store';
import { login } from '../features/auth/authSlice';
import publicApi from '../services/publicApi';

// ─── Types ────────────────────────────────────────────────────────────────────
interface FormData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone_number: string;
  county: string;
  sub_county: string;
  user_type: string;
}

type FieldErrors = Partial<Record<keyof FormData, string>>;

// ─── Role metadata ────────────────────────────────────────────────────────────
const ROLES = [
  { value: 'PASTORALIST', label: 'Pastoralist', icon: '🐄', desc: 'Manage your livestock & transport' },
  { value: 'VET',         label: 'Veterinarian', icon: '💉', desc: 'Record health checks & certificates' },
  { value: 'TRANSPORTER', label: 'Transporter',  icon: '🚛', desc: 'View & fulfil transport requests' },
  { value: 'BUYER',       label: 'Buyer',         icon: '🛒', desc: 'Browse & purchase marketplace animals' },
];

// ─── Inject CSS ───────────────────────────────────────────────────────────────
const injectStyles = () => {
  if (document.getElementById('agripulse-signup-styles')) return;
  const style = document.createElement('style');
  style.id = 'agripulse-signup-styles';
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
    .ap-input-error {
      border-color: #DC2626 !important;
    }
    .ap-submit:hover:not(:disabled) {
      opacity: 0.92;
      transform: translateY(-1px);
    }
    .ap-role-card:hover {
      border-color: #3B6B1A !important;
      background: #F0F7E8 !important;
    }
    .ap-role-card.selected {
      border-color: #2D5016 !important;
      background: #E8F5D0 !important;
    }
    @media (max-width: 768px) {
      .ap-signup-inner { padding: 32px 20px !important; }
      .ap-roles-grid { grid-template-columns: 1fr 1fr !important; }
      .ap-two-col { grid-template-columns: 1fr !important; }
    }
  `;
  document.head.appendChild(style);
};

// ─── Shared micro-styles ──────────────────────────────────────────────────────
const S: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#F5F0E8',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: "'Georgia', 'Times New Roman', serif",
  },
  topBar: {
    background: 'linear-gradient(135deg, #1B3A0F 0%, #2D5016 100%)',
    padding: '16px 40px',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  topBarLogo: {
    fontSize: 24,
    color: '#E8F5D0',
    fontWeight: 700,
    letterSpacing: '-0.5px',
  },
  topBarTagline: {
    fontSize: 13,
    color: 'rgba(232,245,208,0.65)',
    fontStyle: 'italic',
    marginLeft: 4,
  },
  body: {
    flex: 1,
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '48px 24px',
  },
  card: {
    width: '100%',
    maxWidth: 580,
    animation: 'fadeUp 0.4s ease both',
  },
  heading: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1B3A0F',
    marginBottom: 4,
  },
  subheading: {
    fontSize: 14,
    color: '#7A8C6E',
    marginBottom: 32,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    color: '#5A7A3E',
    textTransform: 'uppercase' as const,
    letterSpacing: '1.5px',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottom: '2px solid #D4C9B0',
  },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: '#2D4A1E',
    marginBottom: 6,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.4px',
  },
  input: {
    width: '100%',
    padding: '12px 14px',
    border: '2px solid #D4C9B0',
    borderRadius: 8,
    fontSize: 15,
    color: '#1A1A0F',
    backgroundColor: '#FFFEF9',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    boxSizing: 'border-box' as const,
    fontFamily: "'Georgia', serif",
  },
  fieldError: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 4,
    display: 'block',
  },
  passwordWrapper: { position: 'relative' as const },
  eyeBtn: {
    position: 'absolute' as const,
    right: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#7A8C6E',
    fontSize: 16,
    padding: 0,
    lineHeight: 1,
  },
  rolesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
    marginBottom: 4,
  },
  roleCard: {
    padding: '14px 16px',
    border: '2px solid #D4C9B0',
    borderRadius: 10,
    cursor: 'pointer',
    transition: 'all 0.18s',
    backgroundColor: '#FFFEF9',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    userSelect: 'none' as const,
  },
  roleIcon: { fontSize: 22, lineHeight: '1', flexShrink: 0, marginTop: 1 },
  roleLabel: { fontSize: 14, fontWeight: 700, color: '#1B3A0F', display: 'block', marginBottom: 2 },
  roleDesc: { fontSize: 12, color: '#7A8C6E', lineHeight: 1.4 },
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
  successBox: {
    background: '#F0FFF4',
    border: '1px solid #86EFAC',
    borderLeft: '4px solid #16A34A',
    borderRadius: 8,
    padding: '12px 16px',
    marginBottom: 20,
    color: '#166534',
    fontSize: 14,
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
    letterSpacing: '0.5px',
    fontFamily: "'Georgia', serif",
    marginTop: 4,
  },
  spinner: {
    width: 16,
    height: 16,
    border: '2px solid rgba(232,245,208,0.3)',
    borderTop: '2px solid #E8F5D0',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
  loginPrompt: {
    textAlign: 'center' as const,
    marginTop: 24,
    fontSize: 14,
    color: '#7A8C6E',
  },
  loginLink: {
    color: '#2D5016',
    fontWeight: 700,
    textDecoration: 'none',
    borderBottom: '2px solid #A8D060',
    paddingBottom: 1,
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
const Signup: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();

  const [formData, setFormData] = useState<FormData>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone_number: '',
    county: 'Kajiado',
    sub_county: '',
    user_type: '',
  });

  const [showPassword, setShowPassword]   = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [isLoading, setIsLoading]         = useState(false);
  const [serverError, setServerError]     = useState('');
  const [fieldErrors, setFieldErrors]     = useState<FieldErrors>({});

  // ── Password strength rules ──────────────────────────────────────────────
  const passwordRules = [
    { id: 'length',    label: 'At least 8 characters',       test: (p: string) => p.length >= 8 },
    { id: 'upper',     label: 'One uppercase letter (A–Z)',   test: (p: string) => /[A-Z]/.test(p) },
    { id: 'lower',     label: 'One lowercase letter (a–z)',   test: (p: string) => /[a-z]/.test(p) },
    { id: 'number',    label: 'One number (0–9)',             test: (p: string) => /[0-9]/.test(p) },
    { id: 'special',   label: 'One special character (!@#…)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
  ];
  const passedRules   = passwordRules.filter(r => r.test(formData.password));
  const strengthScore = passedRules.length; // 0–5
  const strengthLabel = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'][strengthScore];
  const strengthColor = ['', '#DC2626', '#F97316', '#EAB308', '#22C55E', '#16A34A'][strengthScore];

  useEffect(() => { injectStyles(); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (fieldErrors[name as keyof FormData]) {
      setFieldErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    if (!formData.username.trim())   errors.username      = 'Username is required';
    if (!formData.email.trim())      errors.email         = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errors.email = 'Enter a valid email';
    if (!formData.password) {
      errors.password = 'Password is required';
    } else {
      const failed = passwordRules.filter(r => !r.test(formData.password));
      if (failed.length > 0) errors.password = 'Password does not meet all requirements below';
    }
    if (formData.password !== formData.confirmPassword)
                                     errors.confirmPassword = 'Passwords do not match';
    if (!formData.phone_number.trim()) errors.phone_number = 'Phone number is required';
    if (!formData.user_type)         errors.user_type     = 'Please select your role';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    setIsLoading(true);
    try {
      await publicApi.post('/register/', {
        username:     formData.username.trim(),
        email:        formData.email.trim(),
        password:     formData.password,
        phone_number: formData.phone_number.trim(),
        county:       formData.county,
        sub_county:   formData.sub_county,
        user_type:    formData.user_type,
      });

      // Auto-login after successful signup
      await dispatch(login({ username: formData.username.trim(), password: formData.password })).unwrap();
      navigate('/');
    } catch (err: any) {
      const data = err.response?.data;
      const message =
        data?.error || data?.detail ||
        (typeof data === 'object' ? Object.values(data).flat().join(' ') : null) ||
        'Signup failed. Please try again.';
      setServerError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const inputClass = (field: keyof FormData) =>
    `ap-input${fieldErrors[field] ? ' ap-input-error' : ''}`;

  return (
    <div style={S.page}>
      {/* ── Top bar ── */}
      <div style={S.topBar}>
        <span style={{ fontSize: 24 }}>🐄</span>
        <span style={S.topBarLogo}>AgriPulse</span>
        <span style={S.topBarTagline}>— Kajiado County Livestock Platform</span>
      </div>

      <div style={S.body}>
        <div className="ap-signup-inner" style={{ ...S.card, padding: '0' }}>
          <h1 style={S.heading}>Create your account</h1>
          <p style={S.subheading}>Join thousands of pastoralists across Kajiado County</p>

          {serverError && (
            <div style={S.errorBox}>
              <strong>Registration failed</strong><br />{serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* ── Account Details ── */}
            <div style={S.section}>
              <div style={S.sectionTitle}>Account Details</div>
              <div className="ap-two-col" style={S.twoCol}>
                <div style={S.fieldGroup}>
                  <label style={S.label}>Username *</label>
                  <input
                    className={inputClass('username')}
                    style={S.input}
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="e.g. john_ole"
                    autoComplete="username"
                    disabled={isLoading}
                  />
                  {fieldErrors.username && <span style={S.fieldError}>{fieldErrors.username}</span>}
                </div>
                <div style={S.fieldGroup}>
                  <label style={S.label}>Email *</label>
                  <input
                    className={inputClass('email')}
                    style={S.input}
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={isLoading}
                  />
                  {fieldErrors.email && <span style={S.fieldError}>{fieldErrors.email}</span>}
                </div>
              </div>

              <div className="ap-two-col" style={S.twoCol}>
                <div style={S.fieldGroup}>
                  <label style={S.label}>Password *</label>
                  <div style={S.passwordWrapper}>
                    <input
                      className={inputClass('password')}
                      style={S.input}
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Strong password required"
                      autoComplete="new-password"
                      disabled={isLoading}
                    />
                    <button type="button" style={S.eyeBtn} onClick={() => setShowPassword(p => !p)} tabIndex={-1}>
                      {showPassword ? '🙈' : '👁️'}
                    </button>
                  </div>

                  {/* ── Strength bar ── */}
                  {formData.password.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                        {[1,2,3,4,5].map(i => (
                          <div key={i} style={{
                            flex: 1, height: 4, borderRadius: 4,
                            backgroundColor: i <= strengthScore ? strengthColor : '#E5E0D5',
                            transition: 'background-color 0.25s',
                          }} />
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: 11, color: strengthColor, fontWeight: 600 }}>
                          {strengthLabel}
                        </span>
                      </div>

                      {/* ── Rule checklist ── */}
                      <div style={{
                        marginTop: 8, padding: '10px 12px',
                        background: '#F5F0E8', borderRadius: 8,
                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px',
                      }}>
                        {passwordRules.map(rule => {
                          const passed = rule.test(formData.password);
                          return (
                            <div key={rule.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: 12, color: passed ? '#16A34A' : '#9CA3AF', lineHeight: 1 }}>
                                {passed ? '✓' : '○'}
                              </span>
                              <span style={{ fontSize: 11, color: passed ? '#166534' : '#6B7280' }}>
                                {rule.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {fieldErrors.password && <span style={S.fieldError}>{fieldErrors.password}</span>}
                </div>
                <div style={S.fieldGroup}>
                  <label style={S.label}>Confirm Password *</label>
                  <div style={S.passwordWrapper}>
                    <input
                      className={inputClass('confirmPassword')}
                      style={S.input}
                      name="confirmPassword"
                      type={showConfirm ? 'text' : 'password'}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Repeat password"
                      autoComplete="new-password"
                      disabled={isLoading}
                    />
                    <button type="button" style={S.eyeBtn} onClick={() => setShowConfirm(p => !p)} tabIndex={-1}>
                      {showConfirm ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && <span style={S.fieldError}>{fieldErrors.confirmPassword}</span>}
                </div>
              </div>
            </div>

            {/* ── Contact & Location ── */}
            <div style={S.section}>
              <div style={S.sectionTitle}>Contact & Location</div>
              <div className="ap-two-col" style={S.twoCol}>
                <div style={S.fieldGroup}>
                  <label style={S.label}>Phone Number *</label>
                  <input
                    className={inputClass('phone_number')}
                    style={S.input}
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleChange}
                    placeholder="+254712345678"
                    autoComplete="tel"
                    disabled={isLoading}
                  />
                  {fieldErrors.phone_number && <span style={S.fieldError}>{fieldErrors.phone_number}</span>}
                </div>
                <div style={S.fieldGroup}>
                  <label style={S.label}>County</label>
                  <input
                    className="ap-input"
                    style={S.input}
                    name="county"
                    value={formData.county}
                    onChange={handleChange}
                    disabled={isLoading}
                  />
                </div>
              </div>
              <div style={S.fieldGroup}>
                <label style={S.label}>Sub-County</label>
                <input
                  className="ap-input"
                  style={S.input}
                  name="sub_county"
                  value={formData.sub_county}
                  onChange={handleChange}
                  placeholder="e.g. Kajiado North"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* ── Role Selection ── */}
            <div style={S.section}>
              <div style={S.sectionTitle}>I am a… *</div>
              <div className="ap-roles-grid" style={S.rolesGrid}>
                {ROLES.map(role => (
                  <div
                    key={role.value}
                    className={`ap-role-card${formData.user_type === role.value ? ' selected' : ''}`}
                    style={S.roleCard}
                    onClick={() => {
                      setFormData(prev => ({ ...prev, user_type: role.value }));
                      setFieldErrors(prev => ({ ...prev, user_type: undefined }));
                    }}
                    role="radio"
                    aria-checked={formData.user_type === role.value}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setFormData(prev => ({ ...prev, user_type: role.value }))}
                  >
                    <span style={S.roleIcon}>{role.icon}</span>
                    <div>
                      <span style={S.roleLabel}>{role.label}</span>
                      <span style={S.roleDesc}>{role.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
              {fieldErrors.user_type && <span style={S.fieldError}>{fieldErrors.user_type}</span>}
            </div>

            <button
              className="ap-submit"
              type="submit"
              style={{
                ...S.submitBtn,
                ...(isLoading ? { opacity: 0.7, cursor: 'not-allowed' } : {}),
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <><span style={S.spinner} /> Creating account…</>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p style={S.loginPrompt}>
            Already have an account?{' '}
            <Link to="/login" style={S.loginLink}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;