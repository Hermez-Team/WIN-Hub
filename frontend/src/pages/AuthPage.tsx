import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { LanguageToggle } from '../components/common/LanguageToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  isValidEmail,
  isValidEmailOrPhone,
  isValidEgyptPhone,
  validatePassword,
} from '../utils/validation';
import type { UserRole } from '../types/models';

export const AuthPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, register, changeSubscription } = useAuth();
  const { showToast } = useToast();

  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const requestedPlan = searchParams.get('plan') as 'BRONZE' | 'SILVER' | 'GOLD' | null;
  const redirectTo = searchParams.get('redirect');

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Register fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);

  const routeAfterAuth = async (role: UserRole) => {
    if (requestedPlan && role === 'MEMBER') {
      await changeSubscription(requestedPlan);
    }
    if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
      navigate(redirectTo, { replace: true });
      return;
    }
    if (role === 'ADMIN' || role === 'STAFF') {
      navigate('/admin', { replace: true });
    } else {
      navigate('/member', { replace: true });
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmailOrPhone(identifier)) {
      setErrorMsg(
        isAr
          ? 'يرجى إدخال بريد إلكتروني أو رقم هاتف مصري صحيح.'
          : 'Please enter a valid email or Egyptian phone number.',
      );
      return;
    }
    if (!validatePassword(password)) {
      setErrorMsg(
        isAr
          ? 'كلمة المرور يجب ألا تقل عن 6 أحرف.'
          : 'Password must be at least 6 characters.',
      );
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const logged = await login(identifier, password);
      showToast(
        isAr ? `أهلاً بعودتك، ${logged.fullName.split(' ')[0]}!` : `Welcome back, ${logged.fullNameEn.split(' ')[0]}!`,
        'success',
      );
      await routeAfterAuth(logged.role);
    } catch (err) {
      setErrorMsg((err as { message?: string }).message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 3) {
      setErrorMsg(isAr ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg(isAr ? 'البريد الإلكتروني غير صحيح.' : 'Please enter a valid email address.');
      return;
    }
    if (!isValidEgyptPhone(phone)) {
      setErrorMsg(
        isAr ? 'يرجى إدخال رقم هاتف مصري صحيح.' : 'Please enter a valid Egyptian phone number.',
      );
      return;
    }
    if (!validatePassword(regPassword)) {
      setErrorMsg(
        isAr ? 'كلمة المرور يجب ألا تقل عن 6 أحرف.' : 'Password must be at least 6 characters.',
      );
      return;
    }
    if (regPassword !== confirmPassword) {
      setErrorMsg(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    if (!agreeTerms) {
      setErrorMsg(
        isAr ? 'يرجى الموافقة على الشروط والأحكام.' : 'Please agree to the terms and conditions.',
      );
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const created = await register({
        fullName,
        email,
        phone,
        affiliation: affiliation || (isAr ? 'طالب / عضو مجتمع' : 'Student / Community Member'),
        password: regPassword,
      });
      showToast(
        isAr ? 'تم إنشاء حسابك وإصدار بطاقة Special ID!' : 'Account created and Special ID issued!',
        'success',
      );
      await routeAfterAuth(created.role);
    } catch (err) {
      setErrorMsg((err as { message?: string }).message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFD] bg-dot-grid relative overflow-hidden flex flex-col">
      {/* Subtle Ambient Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 -start-32 w-[480px] h-[480px] rounded-full bg-[#F49A38]/14 blur-3xl animate-orb-drift"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -end-32 w-[460px] h-[460px] rounded-full bg-[#202648]/12 blur-3xl animate-orb-drift"
        style={{ animationDelay: '-6s' }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#202648] hover:text-[#F49A38] transition-colors"
        >
          <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
          <span>{t('common.backHome')}</span>
        </Link>
        <LanguageToggle variant="light" />
      </header>

      {/* Centered Elevated Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 pb-12 pt-2">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[460px] bg-white rounded-3xl border border-[#E5E7EB] shadow-2xl p-6 sm:p-8"
        >
          <div className="flex flex-col items-center text-center mb-6">
            <Link to="/" className="mb-4">
              <BrandLogo size="lg" variant="dark" />
            </Link>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#202648]">
              {tab === 'login' ? t('auth.welcomeBack') : t('auth.createAccountTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              {tab === 'login' ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
            </p>
          </div>

          {/* Segmented Tabs with shared layoutId */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F4F5F9] mb-6 relative">
            {(['login', 'register'] as const).map((mode) => {
              const active = tab === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setTab(mode);
                    setErrorMsg('');
                  }}
                  className={`relative z-10 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                    active ? 'text-[#202648]' : 'text-[#64748B] hover:text-[#1A1E36]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white shadow-sm -z-10"
                    />
                  )}
                  {mode === 'login' ? t('auth.loginTab') : t('auth.registerTab')}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] text-xs font-bold border border-[#FECACA]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </motion.div>
          )}

          <div className="min-h-[380px] transition-[min-height] duration-300 ease-out">
          <AnimatePresence mode="wait">
          {tab === 'login' ? (
            <motion.form
              key="login-form"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleLoginSubmit}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {t('auth.identifier')}
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t('auth.identifierPlaceholder')}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#E5E7EB] ps-4 pe-11 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                  <button
                    type="button"
                    aria-label={showPwd ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowPwd((p) => !p)}
                    className="absolute inset-y-0 end-3 flex items-center text-[#64748B] hover:text-[#1A1E36] cursor-pointer"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-[#64748B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#CBD5E1] text-[#F49A38] focus:ring-[#F49A38]"
                  />
                  <span>{t('auth.rememberMe')}</span>
                </label>
                <button
                  type="button"
                  onClick={() => showToast(t('auth.forgotNotice'), 'info')}
                  className="font-bold text-[#F49A38] hover:underline cursor-pointer"
                >
                  {t('auth.forgotPassword')}
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-shimmer w-full py-3.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? t('common.loading') : t('auth.loginTab')}
              </button>
            </motion.form>
          ) : (
            <motion.form
              key="register-form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleRegisterSubmit}
              className="space-y-3.5"
            >
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                  {t('auth.fullName')}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t('auth.fullNamePlaceholder')}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@mail.com"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                    {t('auth.phone')}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm font-num focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                  {t('auth.affiliation')}
                </label>
                <input
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  placeholder={t('auth.affiliationPlaceholder')}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                    {t('auth.password')}
                  </label>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                    {t('auth.confirmPassword')}
                  </label>
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#64748B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#F49A38]"
                />
                <span>{t('auth.agreeTerms')}</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="btn-shimmer w-full py-3.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? t('common.loading') : t('auth.registerTab')}
              </button>
            </motion.form>
          )}
          </AnimatePresence>
          </div>

          <p className="text-center text-xs text-[#64748B] mt-5">
            {tab === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
            <button
              type="button"
              onClick={() => {
                setTab(tab === 'login' ? 'register' : 'login');
                setErrorMsg('');
              }}
              className="font-bold text-[#F49A38] hover:underline cursor-pointer"
            >
              {tab === 'login' ? t('auth.createNow') : t('auth.loginNow')}
            </button>
          </p>
        </motion.div>
      </main>
    </div>
  );
};
