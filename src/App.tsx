import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import {
  Calculator, Package, History, BarChart3, Plus, Trash2, X,
  ShoppingCart, TrendingUp, DollarSign, Users, Minus,
  AlertCircle, CheckCircle, Edit2, ChevronDown, ChevronUp,
  RotateCcw, FileText, Lock, Undo2, Archive, AlertTriangle,
  LogOut, Eye, EyeOff, Download, FileSpreadsheet, Shield, Settings,
  Save, KeyRound, Tag, Percent, BoxIcon, Mail, RefreshCw, ArrowRight,
} from 'lucide-react';
import { Product, Sale, SaleItem, SaleStatus, TabType } from './types';
import {
  getProducts, getSales, saveProducts, saveSales, generateId,
  formatNumber, formatDate, getAvailable, calculateTicketSale, buildSaleItem,
  checkAuth, isLoggedIn, setLoggedIn, verifyCurrentPassword, changePassword, getCurrentUsername,
  getAdminEmail, saveAdminEmail, generateOTP, saveOTP, verifyOTP, clearOTP,
} from './data/store';
import {
  exportSalesExcel, exportProductsExcel, exportFullReportExcel,
  exportSalesPDF, exportProductsPDF, exportFullReportPDF,
} from './data/exportUtils';
import { sendOTPEmail } from './data/emailService';

/* ════════════════════════════════════════════════════════════
   LOGIN PAGE
════════════════════════════════════════════════════════════ */
function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername]   = useState('');
  const [password, setPassword]   = useState('');
  const [showPass, setShowPass]   = useState(false);
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  if (showForgot) return <ForgotPasswordPage onBack={() => setShowForgot(false)} />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) { setError('أدخل اسم المستخدم وكلمة المرور'); return; }
    setLoading(true);
    setTimeout(() => {
      if (checkAuth(username.trim(), password)) { setLoggedIn(true); onLogin(); }
      else { setError('اسم المستخدم أو كلمة المرور غير صحيحة'); setLoading(false); }
    }, 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 login-bg" dir="rtl">
      <div className="animate-slide-up w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-indigo-500/30 rotate-3">
            <Shield size={42} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-white drop-shadow-lg">نظام إدارة المبيعات</h1>
          <p className="text-white/70 mt-2">سجّل دخولك للوصول إلى لوحة التحكم</p>
        </div>

        <div className="glass-card rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">اسم المستخدم</label>
              <div className="relative">
                <input type="text" value={username} onChange={e => { setUsername(e.target.value); setError(''); }}
                  placeholder="أدخل اسم المستخدم" autoFocus
                  className="input-field w-full pl-10" />
                <Users size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-bold text-slate-700">كلمة المرور</label>
                <button type="button" onClick={() => setShowForgot(true)}
                  className="text-xs text-indigo-500 hover:text-indigo-700 font-semibold transition-colors flex items-center gap-1">
                  <KeyRound size={11} />نسيت كلمة المرور؟
                </button>
              </div>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} value={password} onChange={e => { setPassword(e.target.value); setError(''); }}
                  placeholder="أدخل كلمة المرور" className="input-field w-full pl-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3 rounded-2xl animate-fade-in">
                <AlertCircle size={16} className="flex-shrink-0" />{error}
                {error.includes('غير صحيحة') && (
                  <button type="button" onClick={() => setShowForgot(true)}
                    className="mr-auto text-xs text-indigo-600 underline whitespace-nowrap">نسيت؟</button>
                )}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="btn-primary w-full py-4 text-base">
              {loading
                ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                : <><Lock size={18} />تسجيل الدخول</>}
            </button>
          </form>
          <p className="text-center text-xs text-slate-400 mt-4">الافتراضي: admin / admin123</p>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   FORGOT PASSWORD FLOW  (3 steps)
════════════════════════════════════════════════════════════ */
type ForgotStep = 'email' | 'otp' | 'reset' | 'done';

function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const [step, setStep]             = useState<ForgotStep>('email');
  const [email, setEmail]           = useState('');
  const [otp, setOtp]               = useState('');
  const [newPass, setNewPass]       = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPass, setShowPass]     = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [demoOTP, setDemoOTP]       = useState('');   // shown when EmailJS not configured
  const [resendTimer, setResendTimer] = useState(0);

  /* countdown for resend */
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  /* ── Step 1: send OTP ── */
  const handleSendOTP = async () => {
    setError('');
    const adminEmail = getAdminEmail();
    if (!adminEmail) {
      setError('لم يتم حفظ بريد إلكتروني بعد. اذهب للإعدادات وأضف بريدك أولاً.');
      return;
    }
    if (email.trim().toLowerCase() !== adminEmail.toLowerCase()) {
      setError('البريد الإلكتروني غير مطابق للبريد المحفوظ في الإعدادات.');
      return;
    }
    setLoading(true);
    const code   = generateOTP();
    saveOTP(code);
    const result = await sendOTPEmail(email.trim(), code);
    setLoading(false);

    if (result.success) {
      if (result.demoOTP) setDemoOTP(result.demoOTP); // demo mode
      setStep('otp');
      setResendTimer(60);
    } else {
      setError(`فشل الإرسال: ${result.error}`);
    }
  };

  /* ── Step 2: verify OTP ── */
  const handleVerifyOTP = () => {
    setError('');
    if (!otp.trim()) { setError('أدخل رمز التحقق'); return; }
    if (verifyOTP(otp.trim())) {
      setStep('reset');
    } else {
      setError('رمز التحقق غير صحيح أو انتهت صلاحيته (10 دقائق)');
    }
  };

  /* ── Step 3: set new password ── */
  const handleReset = () => {
    setError('');
    if (!newPass || newPass.length < 4) { setError('كلمة المرور يجب أن تكون 4 أحرف على الأقل'); return; }
    if (newPass !== confirmPass) { setError('كلمتا المرور غير متطابقتين'); return; }
    const username = getCurrentUsername();
    changePassword(username, newPass);
    clearOTP();
    setStep('done');
  };

  /* ── Resend OTP ── */
  const handleResend = async () => {
    if (resendTimer > 0) return;
    setError(''); setDemoOTP('');
    setLoading(true);
    const code = generateOTP();
    saveOTP(code);
    const result = await sendOTPEmail(email.trim(), code);
    setLoading(false);
    if (result.success) {
      if (result.demoOTP) setDemoOTP(result.demoOTP);
      setResendTimer(60);
    } else {
      setError(`فشل الإرسال: ${result.error}`);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 login-bg" dir="rtl">
      <div className="animate-slide-up w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-2xl shadow-orange-500/30 rotate-3">
            <KeyRound size={42} className="text-white" />
          </div>
          <h1 className="text-3xl font-black text-white drop-shadow-lg">استعادة كلمة المرور</h1>
          <p className="text-white/70 mt-2 text-sm">سيتم إرسال رمز تحقق إلى بريدك الإلكتروني</p>
        </div>

        <div className="glass-card rounded-3xl shadow-2xl overflow-hidden">
          {/* Steps indicator */}
          <div className="flex border-b border-slate-100">
            {(['email','otp','reset','done'] as ForgotStep[]).map((s, i) => {
              const labels = ['البريد','الرمز','كلمة المرور','تم'];
              const stepIdx = ['email','otp','reset','done'].indexOf(step);
              const active  = s === step;
              const done    = i < stepIdx;
              return (
                <div key={s} className={`flex-1 py-3 text-center text-[11px] font-bold transition-all ${
                  active ? 'bg-gradient-to-b from-indigo-500 to-blue-600 text-white'
                  : done  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-slate-50 text-slate-400'
                }`}>
                  <span className={`inline-flex w-5 h-5 rounded-full items-center justify-center text-[10px] font-black mb-0.5 mx-auto ${
                    active ? 'bg-white/30 text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500'
                  }`}>{done ? '✓' : i + 1}</span>
                  <div>{labels[i]}</div>
                </div>
              );
            })}
          </div>

          <div className="p-7 space-y-4">

            {/* ── STEP 1: Email ── */}
            {step === 'email' && (
              <div className="animate-fade-in space-y-4">
                <div>
                  <label className="label-text">بريدك الإلكتروني المحفوظ</label>
                  <div className="relative">
                    <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
                      placeholder="example@gmail.com" autoFocus
                      className="input-field w-full pl-10"
                      onKeyDown={e => e.key === 'Enter' && handleSendOTP()} />
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    يجب أن يكون نفس البريد المحفوظ في ⚙️ الإعدادات
                  </p>
                </div>
                {error && <ErrorBox msg={error} />}
                <button onClick={handleSendOTP} disabled={loading || !email.trim()} className="btn-primary w-full py-3.5">
                  {loading
                    ? <><RefreshCw size={16} className="animate-spin" />جاري الإرسال...</>
                    : <><Mail size={16} />إرسال رمز التحقق</>}
                </button>
              </div>
            )}

            {/* ── STEP 2: OTP ── */}
            {step === 'otp' && (
              <div className="animate-fade-in space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-center">
                  <Mail size={24} className="text-blue-500 mx-auto mb-2" />
                  <p className="text-sm text-blue-700 font-semibold">تم إرسال رمز التحقق إلى</p>
                  <p className="text-base font-black text-blue-800 mt-0.5">{email}</p>
                  <p className="text-xs text-blue-500 mt-1">الرمز صالح لمدة 10 دقائق</p>
                </div>

                {/* Demo OTP notice */}
                {demoOTP && (
                  <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-center animate-fade-in">
                    <p className="text-xs text-amber-600 font-bold mb-2">🔧 وضع تجريبي — EmailJS غير مهيأ</p>
                    <p className="text-sm text-amber-700">رمز التحقق الخاص بك:</p>
                    <p className="text-4xl font-black text-amber-700 tracking-[0.3em] mt-2">{demoOTP}</p>
                    <p className="text-[10px] text-amber-500 mt-2">
                      لإرسال رمز حقيقي، راجع تعليمات EmailJS في ملف emailService.ts
                    </p>
                  </div>
                )}

                <div>
                  <label className="label-text">رمز التحقق (6 أرقام)</label>
                  <input
                    type="text" value={otp}
                    onChange={e => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
                    placeholder="• • • • • •"
                    maxLength={6}
                    className="input-field w-full text-center text-2xl font-black tracking-widest"
                    autoFocus
                    onKeyDown={e => e.key === 'Enter' && handleVerifyOTP()}
                  />
                </div>
                {error && <ErrorBox msg={error} />}
                <button onClick={handleVerifyOTP} disabled={otp.length < 6} className="btn-primary w-full py-3.5">
                  <CheckCircle size={16} />تحقق من الرمز
                </button>
                <div className="text-center">
                  <button onClick={handleResend} disabled={resendTimer > 0 || loading}
                    className={`text-sm font-bold transition-all inline-flex items-center gap-1.5 ${resendTimer > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-indigo-600 hover:text-indigo-800'}`}>
                    {loading ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                    {resendTimer > 0 ? `إعادة الإرسال بعد ${resendTimer}ث` : 'إعادة إرسال الرمز'}
                  </button>
                </div>
              </div>
            )}

            {/* ── STEP 3: New Password ── */}
            {step === 'reset' && (
              <div className="animate-fade-in space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center">
                  <CheckCircle size={20} className="text-emerald-500 mx-auto mb-1" />
                  <p className="text-sm text-emerald-700 font-bold">تم التحقق بنجاح ✓</p>
                </div>
                <div>
                  <label className="label-text">كلمة المرور الجديدة</label>
                  <div className="relative">
                    <input type={showPass ? 'text' : 'password'} value={newPass}
                      onChange={e => { setNewPass(e.target.value); setError(''); }}
                      placeholder="4 أحرف على الأقل" autoFocus
                      className="input-field w-full pl-10"
                      onKeyDown={e => e.key === 'Enter' && handleReset()} />
                    <button type="button" onClick={() => setShowPass(!showPass)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="label-text">تأكيد كلمة المرور</label>
                  <input type="password" value={confirmPass}
                    onChange={e => { setConfirmPass(e.target.value); setError(''); }}
                    placeholder="أعد كتابة كلمة المرور"
                    className={`input-field w-full ${
                      confirmPass && confirmPass !== newPass ? 'border-red-300' :
                      confirmPass && confirmPass === newPass ? 'border-emerald-300' : ''
                    }`}
                    onKeyDown={e => e.key === 'Enter' && handleReset()} />
                  {confirmPass && confirmPass === newPass && (
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><CheckCircle size={11} />متطابقتان ✓</p>
                  )}
                  {confirmPass && confirmPass !== newPass && (
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={11} />غير متطابقتين</p>
                  )}
                </div>
                {error && <ErrorBox msg={error} />}
                <button onClick={handleReset} disabled={!newPass || !confirmPass} className="btn-success w-full py-3.5">
                  <Save size={16} />حفظ كلمة المرور الجديدة
                </button>
              </div>
            )}

            {/* ── STEP 4: Done ── */}
            {step === 'done' && (
              <div className="animate-fade-in text-center py-6 space-y-5">
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-green-600 rounded-3xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/30">
                  <CheckCircle size={48} className="text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-emerald-700">تم بنجاح! 🎉</h3>
                  <p className="text-slate-500 text-sm mt-2">تم تغيير كلمة المرور بنجاح.<br />يمكنك الآن تسجيل الدخول.</p>
                </div>
                <button onClick={onBack} className="btn-primary w-full py-3.5">
                  <ArrowRight size={16} />العودة لتسجيل الدخول
                </button>
              </div>
            )}

            {/* Back button */}
            {step !== 'done' && (
              <button onClick={onBack}
                className="w-full text-center text-sm text-slate-400 hover:text-slate-700 transition-colors py-1 mt-2">
                ← العودة لتسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3 rounded-2xl animate-fade-in">
      <AlertCircle size={16} className="flex-shrink-0" />{msg}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   CHANGE PASSWORD MODAL
════════════════════════════════════════════════════════════ */
function ChangePasswordModal({ onClose, showToast }: { onClose: () => void; showToast: (m: string, t?: 'success' | 'error') => void }) {
  const [cur, setCur]       = useState('');
  const [newUser, setNewUser] = useState(getCurrentUsername());
  const [emailVal, setEmailVal] = useState(getAdminEmail());
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showC, setShowC]   = useState(false);
  const [showN, setShowN]   = useState(false);
  const [error, setError]   = useState('');
  const [ok, setOk]         = useState(false);
  const [activeTab, setActiveTab] = useState<'account'|'email'>('account');

  const handleSave = () => {
    setError('');
    if (activeTab === 'email') {
      if (!cur.trim()) { setError('أدخل كلمة المرور للتأكيد'); return; }
      if (!verifyCurrentPassword(cur)) { setError('كلمة المرور غير صحيحة'); return; }
      if (!emailVal.trim() || !emailVal.includes('@')) { setError('أدخل بريدًا إلكترونيًا صحيحاً'); return; }
      saveAdminEmail(emailVal.trim().toLowerCase());
      setOk(true); showToast('تم حفظ البريد الإلكتروني ✅');
      setTimeout(() => onClose(), 1500);
      return;
    }
    if (!cur.trim()) { setError('أدخل كلمة المرور الحالية'); return; }
    if (!verifyCurrentPassword(cur)) { setError('كلمة المرور الحالية غير صحيحة'); return; }
    if (!newUser.trim() || newUser.trim().length < 3) { setError('اسم المستخدم يجب أن يكون 3 أحرف على الأقل'); return; }
    if (newPass && newPass.length < 4) { setError('كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل'); return; }
    if (newPass && newPass !== confirm) { setError('كلمتا المرور غير متطابقتين'); return; }
    changePassword(newUser.trim(), newPass || cur);
    setOk(true);
    showToast('تم حفظ التغييرات بنجاح ✅');
    setTimeout(() => onClose(), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-md" onClick={onClose} />
      <div className="relative glass-card rounded-3xl shadow-2xl w-full max-w-md animate-slide-up overflow-hidden">
        <div className="bg-gradient-to-l from-indigo-600 to-blue-600 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center">
              <KeyRound size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">إعدادات الحساب</h2>
              <p className="text-xs text-blue-100">تغيير بيانات الدخول</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-xl transition-colors"><X size={18} /></button>
        </div>

        {/* Tabs */}
        {!ok && (
          <div className="flex border-b border-slate-100">
            {([['account','🔑 الحساب'],['email','📧 البريد الإلكتروني']] as const).map(([t, label]) => (
              <button key={t} onClick={() => { setActiveTab(t); setError(''); setCur(''); }}
                className={`flex-1 py-3 text-xs font-bold transition-all ${activeTab === t ? 'text-indigo-600 border-b-2 border-indigo-500 bg-indigo-50/50' : 'text-slate-400 hover:text-slate-600'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="p-6 space-y-4">
          {ok ? (
            <div className="text-center py-10 animate-fade-in">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={40} className="text-emerald-600" />
              </div>
              <p className="text-xl font-black text-emerald-700">تم الحفظ!</p>
            </div>
          ) : activeTab === 'account' ? (
            <>
              <div>
                <label className="label-text">كلمة المرور الحالية *</label>
                <div className="relative">
                  <input type={showC ? 'text' : 'password'} value={cur} onChange={e => { setCur(e.target.value); setError(''); }}
                    placeholder="أدخل كلمة المرور الحالية" className="input-field w-full pl-10" autoFocus />
                  <button type="button" onClick={() => setShowC(!showC)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                    {showC ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs text-slate-400 mb-3">البيانات الجديدة (اترك كلمة المرور فارغة للإبقاء عليها)</p>
              </div>
              <div>
                <label className="label-text">اسم المستخدم</label>
                <input type="text" value={newUser} onChange={e => { setNewUser(e.target.value); setError(''); }}
                  placeholder="اسم المستخدم الجديد" className="input-field w-full" />
              </div>
              <div>
                <label className="label-text">كلمة المرور الجديدة</label>
                <div className="relative">
                  <input type={showN ? 'text' : 'password'} value={newPass} onChange={e => { setNewPass(e.target.value); setError(''); }}
                    placeholder="اتركه فارغاً لعدم التغيير" className="input-field w-full pl-10" />
                  <button type="button" onClick={() => setShowN(!showN)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                    {showN ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              {newPass && (
                <div className="animate-fade-in">
                  <label className="label-text">تأكيد كلمة المرور</label>
                  <input type="password" value={confirm} onChange={e => { setConfirm(e.target.value); setError(''); }}
                    className={`input-field w-full ${confirm && confirm !== newPass ? 'border-red-300' : confirm && confirm === newPass ? 'border-emerald-300' : ''}`} />
                  {confirm && confirm === newPass && <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><CheckCircle size={11} />متطابقتان ✓</p>}
                  {confirm && confirm !== newPass && <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><AlertCircle size={11} />غير متطابقتين</p>}
                </div>
              )}
              {error && <ErrorBox msg={error} />}
              <div className="flex gap-3 pt-2">
                <button onClick={handleSave} className="btn-primary flex-1 py-3"><Save size={16} />حفظ التغييرات</button>
                <button onClick={onClose} className="btn-ghost px-6 py-3">إلغاء</button>
              </div>
            </>
          ) : (
            /* Email Tab */
            <div className="animate-fade-in space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <Mail size={20} className="text-blue-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-blue-700">لماذا نحتاج بريدك الإلكتروني؟</p>
                    <p className="text-xs text-blue-600 mt-1 leading-relaxed">
                      عند نسيان كلمة المرور، سيتم إرسال رمز تحقق إلى هذا البريد لإعادة تعيينها.
                    </p>
                  </div>
                </div>
              </div>
              <div>
                <label className="label-text">البريد الإلكتروني للاسترداد</label>
                <div className="relative">
                  <input type="email" value={emailVal} onChange={e => { setEmailVal(e.target.value); setError(''); }}
                    placeholder="example@gmail.com" className="input-field w-full pl-10" />
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
                {getAdminEmail() && (
                  <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                    <CheckCircle size={11} />البريد الحالي: {getAdminEmail()}
                  </p>
                )}
              </div>
              <div>
                <label className="label-text">كلمة المرور للتأكيد *</label>
                <div className="relative">
                  <input type={showC ? 'text' : 'password'} value={cur} onChange={e => { setCur(e.target.value); setError(''); }}
                    placeholder="أدخل كلمة المرور الحالية" className="input-field w-full pl-10" />
                  <button type="button" onClick={() => setShowC(!showC)} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
                    {showC ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              {error && <ErrorBox msg={error} />}
              <div className="flex gap-3 pt-1">
                <button onClick={handleSave} className="btn-primary flex-1 py-3"><Save size={16} />حفظ البريد الإلكتروني</button>
                <button onClick={onClose} className="btn-ghost px-6 py-3">إلغاء</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   APP ROOT
════════════════════════════════════════════════════════════ */
export function App() {
  const [authenticated, setAuthenticated] = useState(isLoggedIn());
  const [tab, setTab] = useState<TabType>('calculator');
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (authenticated) { setProducts(getProducts()); setSales(getSales()); }
  }, [authenticated]);

  const updateProducts = useCallback((p: Product[]) => { setProducts(p); saveProducts(p); }, []);
  const updateSales    = useCallback((s: Sale[])    => { setSales(s); saveSales(s); }, []);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  if (!authenticated) return <LoginPage onLogin={() => setAuthenticated(true)} />;

  /* ── new sale ── */
  const handleNewSale = (items: SaleItem[], customerName: string, note: string, status: 'completed' | 'pending') => {
    const t = calculateTicketSale(items);
    const sale: Sale = {
      id: generateId(), items, customerName: customerName || 'عميل',
      totalCost: t.totalCost, totalSell: t.totalSell,
      totalItemDiscount: t.totalItemDiscount,
      netTotal: t.netTotal, netProfit: t.netProfit,
      date: new Date().toISOString(), note, status,
    };
    const updated = [...products];
    items.forEach(item => {
      const idx = updated.findIndex(p => p.id === item.productId);
      if (idx < 0) return;
      if (status === 'completed') updated[idx] = { ...updated[idx], sold: updated[idx].sold + item.quantity };
      else                        updated[idx] = { ...updated[idx], reserved: updated[idx].reserved + item.quantity };
    });
    updateProducts(updated);
    updateSales([sale, ...sales]);
    showToast(`${status === 'completed' ? '✅ تم البيع' : '🔒 تم الحجز'} — ربح: ${t.netProfit >= 0 ? '+' : ''}${t.netProfit.toFixed(3)} ر.ع`);
  };

  /* ── refund ── */
  const handleRefund = (saleId: string) => {
    const sale = sales.find(s => s.id === saleId);
    if (!sale || sale.status === 'refunded') return;
    const updated = [...products];
    sale.items.forEach(item => {
      const idx = updated.findIndex(p => p.id === item.productId);
      if (idx < 0) return;
      if (sale.status === 'completed') updated[idx] = { ...updated[idx], sold:     Math.max(0, updated[idx].sold     - item.quantity) };
      else                             updated[idx] = { ...updated[idx], reserved: Math.max(0, updated[idx].reserved - item.quantity) };
    });
    updateProducts(updated);
    updateSales(sales.map(s => s.id === saleId ? { ...s, status: 'refunded' as SaleStatus } : s));
    showToast('↩️ تم الاسترجاع — أُعيدت الكميات للمخزون');
  };

  /* ── confirm pending ── */
  const handleCompletePending = (saleId: string) => {
    const sale = sales.find(s => s.id === saleId);
    if (!sale || sale.status !== 'pending') return;
    const updated = [...products];
    sale.items.forEach(item => {
      const idx = updated.findIndex(p => p.id === item.productId);
      if (idx < 0) return;
      updated[idx] = {
        ...updated[idx],
        reserved: Math.max(0, updated[idx].reserved - item.quantity),
        sold: updated[idx].sold + item.quantity,
      };
    });
    updateProducts(updated);
    updateSales(sales.map(s => s.id === saleId ? { ...s, status: 'completed' as SaleStatus } : s));
    showToast('✅ تم تأكيد البيع');
  };

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'calculator', label: 'حاسبة البيع', icon: <Calculator size={18} /> },
    { id: 'products',   label: 'منتجاتي',     icon: <Package size={18} /> },
    { id: 'history',    label: 'سجل المبيعات', icon: <History size={18} /> },
    { id: 'summary',    label: 'الملخص',       icon: <BarChart3 size={18} /> },
  ];

  return (
    <div className="min-h-screen pb-24 lg:pb-8 app-bg" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-40 glass-header border-b border-white/60">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Calculator size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-black text-slate-800">نظام إدارة المبيعات</h1>
              <p className="text-[10px] text-slate-500">العملة: ر.ع — OMR</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 bg-white/70 px-3 py-1.5 rounded-xl border border-slate-200 hidden sm:block">
              {new Date().toLocaleDateString('ar-SA', { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
            <button onClick={() => setShowSettings(true)}
              className="flex items-center gap-1.5 text-xs text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200 transition-all">
              <Settings size={14} /><span className="hidden sm:inline">الإعدادات</span>
            </button>
            <button onClick={() => { setLoggedIn(false); setAuthenticated(false); }}
              className="flex items-center gap-1.5 text-xs text-red-500 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl border border-red-200 transition-all">
              <LogOut size={14} /><span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Tabs */}
      <div className="hidden lg:block max-w-5xl mx-auto px-4 mt-5">
        <div className="flex gap-1.5 bg-white/60 backdrop-blur p-1.5 rounded-2xl border border-white/80 shadow-sm">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all duration-200 ${
                tab === t.id
                  ? 'bg-gradient-to-l from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/80'
              }`}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="max-w-5xl mx-auto px-4 mt-5">
        {tab === 'calculator' && <SaleCalculator products={products} onSubmit={handleNewSale} />}
        {tab === 'products'   && <ProductsManager products={products} onUpdate={updateProducts} showToast={showToast} />}
        {tab === 'history'    && (
          <SalesHistory
            sales={sales} products={products}
            onRefund={handleRefund}
            onComplete={handleCompletePending}
            onDelete={id => { updateSales(sales.filter(s => s.id !== id)); showToast('تم الحذف'); }}
            onClearAll={() => { updateSales([]); showToast('تم مسح السجل'); }}
          />
        )}
        {tab === 'summary' && <SalesSummary sales={sales} products={products} />}
      </main>

      {/* Mobile Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 glass-nav border-t border-white/60 z-40">
        <div className="flex">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-3 text-[10px] font-bold transition-all ${
                tab === t.id ? 'text-indigo-600' : 'text-slate-400'
              }`}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      </nav>

      {showSettings && <ChangePasswordModal onClose={() => setShowSettings(false)} showToast={showToast} />}

      {toast && (
        <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-slide-up flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold shadow-2xl ${
          toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {toast.msg}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   SALE CALCULATOR
════════════════════════════════════════════════════════════ */
function SaleCalculator({ products, onSubmit }: {
  products: Product[];
  onSubmit: (items: SaleItem[], customer: string, note: string, status: 'completed' | 'pending') => void;
}) {
  const [items, setItems] = useState<SaleItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [selProduct, setSelProduct] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [itemDiscount, setItemDiscount] = useState<number | ''>(0);
  const [inlineError, setInlineError] = useState('');

  const totals = useMemo(() => calculateTicketSale(items), [items]);

  const getEffectiveAvail = useCallback((productId: string) => {
    const p = products.find(x => x.id === productId);
    if (!p) return 0;
    const inCart = items.find(i => i.productId === productId)?.quantity || 0;
    return getAvailable(p) - inCart;
  }, [products, items]);

  const addItem = () => {
    setInlineError('');
    if (!selProduct) { setInlineError('اختر منتجاً أولاً'); return; }
    const product = products.find(p => p.id === selProduct);
    if (!product) return;
    if (quantity <= 0) { setInlineError('الكمية يجب أن تكون أكبر من 0'); return; }
    const effAvail = getEffectiveAvail(product.id);
    if (quantity > effAvail) {
      setInlineError(`❌ الكمية المطلوبة (${quantity}) تتجاوز المتاح (${effAvail})`);
      return;
    }
    const discPerUnit = Number(itemDiscount) || 0;
    if (discPerUnit < 0) { setInlineError('الخصم لا يمكن أن يكون سالباً'); return; }
    if (discPerUnit > product.sellPrice) { setInlineError(`❌ خصم الوحدة (${discPerUnit}) يتجاوز سعر البيع (${product.sellPrice.toFixed(3)})`); return; }

    const existing = items.find(i => i.productId === product.id);
    if (existing) {
      // نضيف الكمية الجديدة ونحافظ على خصم الوحدة الأكبر (أو المتوسط)
      const newQty      = existing.quantity + quantity;
      // خصم الوحدة = متوسط مرجح
      const newDiscPer  = ((existing.discountPerUnit * existing.quantity) + (discPerUnit * quantity)) / newQty;
      setItems(items.map(i => i.productId === product.id ? buildSaleItem(product, newQty, newDiscPer) : i));
    } else {
      setItems([...items, buildSaleItem(product, quantity, discPerUnit)]);
    }
    setSelProduct(''); setQuantity(1); setItemDiscount(0);
  };

  const removeItem = (productId: string) => setItems(items.filter(i => i.productId !== productId));

  const updateItemQty = (productId: string, newQty: number) => {
    if (newQty <= 0) { removeItem(productId); return; }
    const p = products.find(x => x.id === productId);
    if (!p) return;
    if (newQty > getAvailable(p)) return;
    setItems(items.map(i => i.productId === productId ? buildSaleItem(p, newQty, i.discount) : i));
  };

  const updateItemDiscountPerUnit = (productId: string, discPerUnit: number) => {
    const p = products.find(x => x.id === productId);
    if (!p) return;
    const item = items.find(i => i.productId === productId);
    if (!item) return;
    const safeDisc = Math.max(0, Math.min(discPerUnit, p.sellPrice));
    setItems(items.map(i => i.productId === productId ? buildSaleItem(p, item.quantity, safeDisc) : i));
  };

  const handleSubmit = (status: 'completed' | 'pending') => {
    if (items.length === 0) return;
    onSubmit(items, customerName, note, status);
    setItems([]); setCustomerName(''); setNote(''); setInlineError('');
  };

  const profitPct = totals.netTotal > 0 ? ((totals.netProfit / totals.netTotal) * 100).toFixed(1) : '0';

  return (
    <div className="animate-fade-in space-y-4">

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard icon={<ShoppingCart size={18} />}  label="المنتجات"      value={items.length.toString()}       color="blue" />
        <KpiCard icon={<DollarSign size={18} />}    label="صافي الإجمالي" value={fmtN(totals.netTotal)}         color="indigo" />
        <KpiCard icon={<TrendingUp size={18} />}    label="صافي الربح"    value={fmtN(totals.netProfit)}        color="emerald" />
        <KpiCard icon={<Tag size={18} />}           label="إجمالي الخصم"  value={fmtN(totals.totalItemDiscount)} color="amber" />
      </div>

      {/* Inventory quick view */}
      {products.length > 0 && (
        <div className="glass-card rounded-2xl p-4 border border-white/80">
          <h3 className="text-xs font-bold text-slate-600 mb-3 flex items-center gap-1.5">
            <BoxIcon size={13} className="text-indigo-500" />
            المتبقي من المخزون
            <span className="text-[10px] text-slate-400 font-normal">(إجمالي − محجوز − مباع)</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {products.map(p => {
              const avail  = getAvailable(p);
              const inCart = items.find(i => i.productId === p.id)?.quantity || 0;
              const after  = avail - inCart;
              const cls = after > 10 ? 'bg-emerald-100 text-emerald-700 border-emerald-300'
                : after > 3  ? 'bg-amber-100 text-amber-700 border-amber-300'
                : after > 0  ? 'bg-orange-100 text-orange-700 border-orange-300'
                : 'bg-red-100 text-red-700 border-red-300';
              return (
                <div key={p.id} className={`flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-xl border ${cls}`}>
                  <span>{p.name}</span>
                  <span className="text-sm font-black">{after}</span>
                  {inCart > 0 && <span className="text-[10px] opacity-60 font-normal">(-{inCart} سلة)</span>}
                  {p.reserved > 0 && <span className="text-[10px] opacity-50 flex items-center gap-0.5"><Lock size={9} />{p.reserved}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add to cart */}
      <div className="glass-card rounded-2xl p-5 border border-white/80">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Plus size={16} className="text-indigo-500" />إضافة منتج للفاتورة
        </h3>
        {products.length === 0 ? (
          <div className="text-center py-8">
            <Package size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-400 text-sm">أضف منتجاتك أولاً من تبويب «منتجاتي»</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              {/* product select */}
              <select value={selProduct} onChange={e => { setSelProduct(e.target.value); setInlineError(''); }}
                className="input-field sm:col-span-1">
                <option value="">اختر المنتج...</option>
                {products.map(p => {
                  const avail = getAvailable(p) - (items.find(i => i.productId === p.id)?.quantity || 0);
                  return (
                    <option key={p.id} value={p.id} disabled={avail <= 0}>
                      {p.name} — {p.sellPrice.toFixed(3)} (متاح: {avail})
                    </option>
                  );
                })}
              </select>

              {/* qty */}
              <div className="flex items-center bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"><Minus size={15} /></button>
                <input type="number" value={quantity} onChange={e => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="flex-1 text-center text-slate-800 font-bold py-3 focus:outline-none bg-transparent" />
                <button onClick={() => setQuantity(quantity + 1)}
                  className="px-3 py-3 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"><Plus size={15} /></button>
              </div>

              {/* discount per unit — خصم كل وحدة/تذكرة */}
              <div className="relative">
                <label className="absolute -top-5 right-0 text-[10px] font-bold text-amber-600 flex items-center gap-1">
                  <Tag size={9} />خصم / وحدة (ر.ع)
                  {selProduct && quantity > 1 && Number(itemDiscount) > 0 && (
                    <span className="text-slate-400 font-normal">
                      = إجمالي {(Number(itemDiscount) * quantity).toFixed(3)}
                    </span>
                  )}
                </label>
                <input type="number" value={itemDiscount === '' ? '' : itemDiscount}
                  onChange={e => setItemDiscount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="0.000 لكل وحدة"
                  className="input-field w-full pl-8" />
                <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400" />
              </div>
            </div>

            <button onClick={addItem}
              className="btn-primary w-full py-3">
              <Plus size={18} />إضافة للفاتورة
            </button>

            {inlineError && (
              <div className="mt-3 flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-300 px-4 py-3 rounded-2xl animate-fade-in">
                <AlertTriangle size={16} className="flex-shrink-0" />{inlineError}
              </div>
            )}
          </>
        )}
      </div>

      {/* Items list */}
      {items.length > 0 && (
        <div className="glass-card rounded-2xl border border-white/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
            <FileText size={16} className="text-indigo-500" />
            <h3 className="text-sm font-bold text-slate-800">عناصر الفاتورة ({items.length})</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map(item => {
              const p = products.find(x => x.id === item.productId);
              const totalAvail = p ? getAvailable(p) : 0;
              const remaining  = totalAvail - item.quantity;
              const atMax      = item.quantity >= totalAvail;
              return (
                <div key={item.productId} className="p-4 hover:bg-blue-50/20 transition-colors">
                  {/* row 1: name + remove */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{item.productName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        سعر: <span className="text-indigo-600 font-semibold">{item.sellPrice.toFixed(3)}</span> ر.ع
                      </p>
                    </div>
                    {/* qty control */}
                    <div className="flex items-center gap-1 bg-slate-100 rounded-xl overflow-hidden">
                      <button onClick={() => updateItemQty(item.productId, item.quantity - 1)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"><Minus size={13} /></button>
                      <span className="text-sm font-black text-slate-800 w-7 text-center">{item.quantity}</span>
                      <button onClick={() => updateItemQty(item.productId, item.quantity + 1)}
                        disabled={atMax}
                        className={`p-2 transition-colors ${atMax ? 'text-slate-300 cursor-not-allowed' : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50'}`}>
                        <Plus size={13} />
                      </button>
                    </div>
                    <button onClick={() => removeItem(item.productId)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"><Trash2 size={15} /></button>
                  </div>

                  {/* row 2: financials */}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-center">
                      <p className="text-[10px] text-slate-400 mb-0.5">سعر البيع × الكمية</p>
                      <p className="text-xs font-bold text-slate-700">{item.sellPrice.toFixed(3)} × {item.quantity}</p>
                      <p className="text-xs font-black text-slate-800">= {item.totalSell.toFixed(3)}</p>
                    </div>
                    {/* per-unit discount — الخصم لكل وحدة/تذكرة */}
                    <div className="bg-amber-50 rounded-xl p-2 border border-amber-200">
                      <p className="text-[10px] text-amber-700 mb-1 font-bold flex items-center gap-1">
                        <Tag size={9} />خصم / وحدة
                      </p>
                      <div className="flex items-center gap-1 bg-white border border-amber-300 rounded-lg px-1.5 py-1">
                        <input
                          type="number"
                          value={item.discountPerUnit || ''}
                          onChange={e => updateItemDiscountPerUnit(item.productId, Number(e.target.value))}
                          placeholder="0.000"
                          className="w-full text-xs font-bold text-amber-700 bg-transparent focus:outline-none"
                        />
                        <span className="text-[9px] text-amber-500 shrink-0">ر.ع</span>
                      </div>
                      {item.discount > 0 && (
                        <p className="text-[9px] text-amber-600 mt-1 text-center">
                          إجمالي الخصم: {item.discount.toFixed(3)}
                        </p>
                      )}
                    </div>
                    <div className={`rounded-xl p-2.5 border text-center ${item.profit >= 0 ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                      <p className="text-[10px] text-slate-400 mb-0.5">صافي الربح</p>
                      <p className={`text-xs font-bold ${item.profit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{item.profit.toFixed(3)}</p>
                    </div>
                  </div>

                  {/* row 3: net sell + remaining */}
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    <div className="bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-700">
                      صافي: {item.netSell.toFixed(3)} ر.ع
                      {item.discount > 0 && (
                        <span className="text-[10px] font-normal opacity-70 mr-1">
                          ({item.discountPerUnit.toFixed(3)} × {item.quantity} = -{item.discount.toFixed(3)})
                        </span>
                      )}
                    </div>
                    <div className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
                      remaining > 5 ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : remaining > 0 ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-orange-50 text-orange-700 border-orange-200'
                    }`}>
                      <Package size={11} />متبقي بعد البيع: {remaining}{remaining === 0 && ' ⚠️'}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      (إجمالي:{p?.totalStock} | مباع:{p?.sold} | محجوز:{p?.reserved})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Customer & note */}
      {items.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-white/80 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-text">اسم العميل / الشخص</label>
              <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                placeholder="اختياري..." className="input-field w-full" />
            </div>
            <div>
              <label className="label-text">ملاحظات</label>
              <input type="text" value={note} onChange={e => setNote(e.target.value)}
                placeholder="ملاحظة اختيارية..." className="input-field w-full" />
            </div>
          </div>
        </div>
      )}

      {/* Totals & actions */}
      {items.length > 0 && (
        <div className="glass-card rounded-2xl p-6 border border-indigo-100 shadow-xl shadow-indigo-100/50">
          {/* totals */}
          <div className="space-y-2 mb-5">
            <FRow label="إجمالي التكلفة"   value={fmtN(totals.totalCost)}         cls="text-slate-500" />
            <FRow label="إجمالي البيع"      value={fmtN(totals.totalSell)}         cls="text-slate-700" />
            {totals.totalItemDiscount > 0 && (
              <FRow label="إجمالي خصومات السلع" value={`- ${fmtN(totals.totalItemDiscount)}`} cls="text-amber-600" />
            )}
            <div className="border-t-2 border-dashed border-slate-200 pt-2 mt-2" />
            <div className="flex justify-between items-center">
              <span className="font-black text-slate-800">صافي الإجمالي</span>
              <span className="text-xl font-black text-indigo-600">{fmtN(totals.netTotal)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-black text-slate-800">صافي الربح</span>
              <span className={`text-xl font-black ${totals.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {fmtN(totals.netProfit)}
              </span>
            </div>
            {totals.netTotal > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-sm">نسبة الربح</span>
                <span className="text-sm font-bold text-amber-600 flex items-center gap-1">
                  <Percent size={12} />{profitPct}%
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => handleSubmit('completed')}
              className="btn-success py-4 text-base">
              <CheckCircle size={20} />بيع فوري
            </button>
            <button onClick={() => handleSubmit('pending')}
              className="btn-warning py-4 text-base">
              <Lock size={20} />حجز
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   PRODUCTS MANAGER
════════════════════════════════════════════════════════════ */
function ProductsManager({ products, onUpdate, showToast }: {
  products: Product[];
  onUpdate: (p: Product[]) => void;
  showToast: (m: string, t?: 'success' | 'error') => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId]   = useState<string | null>(null);
  const [name, setName]         = useState('');
  const [cost, setCost]         = useState<number | ''>('');
  const [sell, setSell]         = useState<number | ''>('');
  const [stock, setStock]       = useState<number | ''>('');

  const reset = () => { setName(''); setCost(''); setSell(''); setStock(''); setEditId(null); setShowForm(false); };

  const openEdit = (p: Product) => {
    setEditId(p.id); setName(p.name); setCost(p.costPrice); setSell(p.sellPrice); setStock(p.totalStock); setShowForm(true);
  };

  const handleSave = () => {
    if (!name.trim() || cost === '' || sell === '') { showToast('أكمل البيانات المطلوبة', 'error'); return; }
    if (editId) {
      const old = products.find(p => p.id === editId);
      const newTotal = Number(stock || 0);
      if (old && newTotal < old.reserved + old.sold) {
        showToast(`لا يمكن تقليل الإجمالي عن ${old.reserved + old.sold}`, 'error'); return;
      }
      onUpdate(products.map(p => p.id === editId
        ? { ...p, name: name.trim(), costPrice: Number(cost), sellPrice: Number(sell), totalStock: newTotal } : p));
      showToast('تم التعديل ✅');
    } else {
      onUpdate([...products, {
        id: generateId(), name: name.trim(),
        costPrice: Number(cost), sellPrice: Number(sell),
        totalStock: Number(stock || 0), reserved: 0, sold: 0,
      }]);
      showToast('تم إضافة المنتج ✅');
    }
    reset();
  };

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-800">منتجاتي</h2>
          <p className="text-xs text-slate-400">{products.length} منتج</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {products.length > 0 && (
            <>
              <ExBtn label="Excel" icon={<FileSpreadsheet size={14} />} color="emerald"
                onClick={() => { exportProductsExcel(products); showToast('تم التصدير'); }} />
              <ExBtn label="PDF" icon={<Download size={14} />} color="red"
                onClick={() => { exportProductsPDF(products); showToast('تم التصدير'); }} />
            </>
          )}
          <button onClick={() => { reset(); setShowForm(true); }} className="btn-primary px-5 py-2.5 text-sm">
            <Plus size={16} />إضافة منتج
          </button>
        </div>
      </div>

      {showForm && (
        <div className="glass-card rounded-2xl p-5 border border-indigo-100 shadow-lg animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">{editId ? 'تعديل المنتج' : 'منتج جديد'}</h3>
            <button onClick={reset} className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label-text">اسم المنتج *</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="مثال: قميص رجالي"
                className="input-field w-full" />
            </div>
            <div>
              <label className="label-text">سعر التكلفة (ر.ع) *</label>
              <input type="number" value={cost} onChange={e => setCost(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="0.000" className="input-field w-full" />
            </div>
            <div>
              <label className="label-text">سعر البيع (ر.ع) *</label>
              <input type="number" value={sell} onChange={e => setSell(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="0.000" className="input-field w-full" />
            </div>
            <div>
              <label className="label-text">إجمالي المخزون</label>
              <input type="number" value={stock} onChange={e => setStock(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="0" className="input-field w-full" />
            </div>
            <div className="flex items-end">
              {cost !== '' && sell !== '' && (
                <div className={`rounded-2xl px-4 py-3 w-full text-center ${Number(sell) >= Number(cost) ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                  <p className="text-xs text-slate-500 mb-0.5">ربح القطعة</p>
                  <p className={`font-black text-lg ${Number(sell) >= Number(cost) ? 'text-emerald-700' : 'text-red-700'}`}>
                    {(Number(sell) - Number(cost)).toFixed(3)} ر.ع
                  </p>
                </div>
              )}
            </div>
          </div>
          <div className="flex gap-3 mt-5">
            <button onClick={handleSave} className="btn-success flex-1 py-3">{editId ? 'حفظ التعديل' : 'إضافة'}</button>
            <button onClick={reset} className="btn-ghost px-6 py-3">إلغاء</button>
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 border border-white/80 text-center">
          <Package size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">لا توجد منتجات بعد</p>
          <p className="text-slate-400 text-xs mt-1">أضف منتجاتك لتبدأ في تسجيل المبيعات</p>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map(p => {
            const avail = getAvailable(p);
            const pct   = p.totalStock > 0 ? (avail / p.totalStock) * 100 : 0;
            const sc    = avail > 10 ? 'emerald' : avail > 3 ? 'amber' : avail > 0 ? 'orange' : 'red';
            const bars: Record<string, string>   = { emerald:'bg-emerald-500', amber:'bg-amber-500', orange:'bg-orange-500', red:'bg-red-500' };
            const badges: Record<string, string> = {
              emerald:'bg-emerald-100 text-emerald-700 border-emerald-300',
              amber:  'bg-amber-100 text-amber-700 border-amber-300',
              orange: 'bg-orange-100 text-orange-700 border-orange-300',
              red:    'bg-red-100 text-red-700 border-red-300',
            };
            return (
              <div key={p.id} className="glass-card rounded-2xl p-4 border border-white/80 hover:shadow-lg transition-all group">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-100 to-blue-100 rounded-2xl flex items-center justify-center border border-indigo-200">
                    <Package size={20} className="text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 truncate">{p.name}</p>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap text-xs">
                      <span className="text-slate-500">تكلفة: <span className="text-slate-700 font-semibold">{p.costPrice.toFixed(3)}</span></span>
                      <span className="text-slate-500">بيع: <span className="text-indigo-600 font-semibold">{p.sellPrice.toFixed(3)}</span></span>
                      <span className="text-slate-500">ربح/قطعة: <span className="text-emerald-600 font-semibold">{(p.sellPrice-p.costPrice).toFixed(3)}</span></span>
                    </div>
                  </div>
                  {/* available badge */}
                  <div className={`text-center px-3 py-2 rounded-2xl border font-bold ${badges[sc]} min-w-[64px]`}>
                    {avail > 0
                      ? <><div className="text-xl leading-none">{avail}</div><div className="text-[9px] font-normal opacity-70">متبقي</div></>
                      : <div className="flex items-center gap-1 text-xs"><AlertCircle size={12} />نفذ</div>
                    }
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(p)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"><Edit2 size={15} /></button>
                    <button onClick={() => { onUpdate(products.filter(x => x.id !== p.id)); showToast('تم الحذف'); }}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"><Trash2 size={15} /></button>
                  </div>
                </div>

                {/* inventory breakdown */}
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'الإجمالي', val: p.totalStock, cls: 'bg-slate-100 text-slate-700' },
                    { label: 'المتاح',   val: avail,        cls: `${badges[sc]}` },
                    { label: 'محجوز',   val: p.reserved,   cls: 'bg-amber-100 text-amber-700 border-amber-200 border' },
                    { label: 'مباع',    val: p.sold,       cls: 'bg-blue-100 text-blue-700 border-blue-200 border' },
                  ].map(b => (
                    <div key={b.label} className={`rounded-xl py-2 text-xs font-bold ${b.cls}`}>
                      <div className="text-base leading-none">{b.val}</div>
                      <div className="text-[9px] font-normal opacity-70 mt-0.5">{b.label}</div>
                    </div>
                  ))}
                </div>

                {/* progress bar */}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 min-w-[30px]">متاح</span>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${bars[sc]} transition-all duration-500`} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] text-slate-400">{pct.toFixed(0)}%</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   SALES HISTORY
════════════════════════════════════════════════════════════ */
function SalesHistory({ sales, products, onRefund, onComplete, onDelete, onClearAll }: {
  sales: Sale[]; products: Product[];
  onRefund: (id: string) => void; onComplete: (id: string) => void;
  onDelete: (id: string) => void; onClearAll: () => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  void products;

  const stCfg: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
    completed: { label: 'مكتمل', cls: 'bg-emerald-100 text-emerald-700 border-emerald-300', icon: <CheckCircle size={12} /> },
    pending:   { label: 'محجوز',  cls: 'bg-amber-100 text-amber-700 border-amber-300',       icon: <Lock size={12} /> },
    refunded:  { label: 'مسترجع', cls: 'bg-red-100 text-red-700 border-red-300',             icon: <Undo2 size={12} /> },
  };

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-800">سجل المبيعات</h2>
          <p className="text-xs text-slate-400">{sales.length} عملية</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {sales.length > 0 && (
            <>
              <ExBtn label="Excel" icon={<FileSpreadsheet size={14} />} color="emerald" onClick={() => exportSalesExcel(sales)} />
              <ExBtn label="PDF"   icon={<Download size={14} />}        color="red"     onClick={() => exportSalesPDF(sales)} />
              <button onClick={() => setConfirmClear(true)}
                className="text-xs text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-xl border border-red-200 flex items-center gap-1 transition-all">
                <RotateCcw size={12} />مسح الكل
              </button>
            </>
          )}
        </div>
      </div>

      {confirmClear && (
        <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 animate-fade-in">
          <p className="text-sm text-red-700 mb-4 font-semibold">⚠️ هل أنت متأكد؟ لن يُستعاد المخزون تلقائياً.</p>
          <div className="flex gap-3">
            <button onClick={() => { onClearAll(); setConfirmClear(false); }} className="btn-danger px-5 py-2.5 text-sm">نعم، امسح الكل</button>
            <button onClick={() => setConfirmClear(false)} className="btn-ghost px-5 py-2.5 text-sm">إلغاء</button>
          </div>
        </div>
      )}

      {sales.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 border border-white/80 text-center">
          <History size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">لا توجد مبيعات مسجلة بعد</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sales.map(sale => {
            const sc = stCfg[sale.status];
            return (
              <div key={sale.id} className="glass-card rounded-2xl border border-white/80 overflow-hidden hover:shadow-md transition-all">
                <button onClick={() => setExpandedId(expandedId === sale.id ? null : sale.id)}
                  className="w-full p-4 flex items-center gap-3 hover:bg-blue-50/20 transition-colors text-right">
                  <div className="w-11 h-11 bg-gradient-to-br from-emerald-100 to-green-100 rounded-2xl flex items-center justify-center border border-emerald-200 flex-shrink-0">
                    <ShoppingCart size={18} className="text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-slate-800">{sale.customerName}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border flex items-center gap-1 ${sc.cls}`}>
                        {sc.icon}{sc.label}
                      </span>
                      <span className="text-[10px] text-slate-400">({sale.items.length} منتج)</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDate(sale.date)}</p>
                  </div>
                  <div className="text-left ml-2 flex-shrink-0">
                    <p className={`font-black text-base ${sale.status === 'refunded' ? 'text-red-500 line-through' : 'text-indigo-600'}`}>{fmtN(sale.netTotal)}</p>
                    <p className={`text-xs font-semibold ${sale.status === 'refunded' ? 'text-red-400 line-through' : 'text-emerald-600'}`}>ربح: {fmtN(sale.netProfit)}</p>
                  </div>
                  {expandedId === sale.id ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                </button>

                {expandedId === sale.id && (
                  <div className="border-t border-slate-100 p-4 bg-slate-50/50 animate-fade-in space-y-4">
                    {/* items */}
                    <div className="space-y-2">
                      {sale.items.map((item, i) => (
                        <div key={i} className="bg-white rounded-xl p-3 border border-slate-200">
                          <div className="flex justify-between items-start">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-slate-800">{item.productName}</p>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {item.sellPrice.toFixed(3)} ر.ع × {item.quantity} قطعة = {item.totalSell.toFixed(3)} ر.ع
                              </p>
                              {item.discountPerUnit > 0 && (
                                <p className="text-xs text-amber-600 mt-0.5 flex items-center gap-1">
                                  <Tag size={9} />
                                  خصم الوحدة: {item.discountPerUnit.toFixed(3)} × {item.quantity} = <span className="font-bold">-{item.discount.toFixed(3)} ر.ع</span>
                                </p>
                              )}
                            </div>
                            <div className="text-left mr-2 shrink-0">
                              <p className="text-xs font-bold text-indigo-600">صافي: {item.netSell.toFixed(3)} ر.ع</p>
                              <p className={`text-xs font-semibold ${item.profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                ربح: {item.profit.toFixed(3)} ر.ع
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* summary */}
                    <div className="bg-white rounded-xl p-3 border border-slate-200 space-y-1.5">
                      <FRow label="إجمالي التكلفة"    value={fmtN(sale.totalCost)}           cls="text-slate-500" small />
                      <FRow label="إجمالي البيع"       value={fmtN(sale.totalSell)}           cls="text-slate-700" small />
                      {(sale.totalItemDiscount ?? 0) > 0 && (
                        <FRow label="إجمالي الخصومات" value={`- ${fmtN(sale.totalItemDiscount ?? 0)}`} cls="text-amber-600" small />
                      )}
                      <div className="border-t border-slate-100 pt-1.5" />
                      <FRow label="صافي الإجمالي"     value={fmtN(sale.netTotal)}            cls="text-indigo-600" small bold />
                      <FRow label="صافي الربح"         value={fmtN(sale.netProfit)}           cls="text-emerald-600" small bold />
                      {sale.note && <p className="text-xs text-slate-400 pt-1">📝 {sale.note}</p>}
                    </div>

                    {/* actions */}
                    <div className="flex gap-2 flex-wrap">
                      {sale.status === 'pending' && (
                        <button onClick={() => onComplete(sale.id)}
                          className="flex-1 text-xs text-emerald-700 bg-emerald-50 py-2.5 rounded-xl hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1 border border-emerald-200 font-bold">
                          <CheckCircle size={13} />تأكيد البيع
                        </button>
                      )}
                      {sale.status !== 'refunded' && (
                        <button onClick={() => onRefund(sale.id)}
                          className="flex-1 text-xs text-amber-700 bg-amber-50 py-2.5 rounded-xl hover:bg-amber-100 transition-colors flex items-center justify-center gap-1 border border-amber-200 font-bold">
                          <Undo2 size={13} />استرجاع
                        </button>
                      )}
                      <button onClick={() => onDelete(sale.id)}
                        className="text-xs text-red-700 bg-red-50 py-2.5 px-4 rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-1 border border-red-200 font-bold">
                        <Trash2 size={13} />حذف
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   SALES SUMMARY WITH CHARTS
════════════════════════════════════════════════════════════ */
const CHART_COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#f97316','#ec4899'];

function SalesSummary({ sales, products }: { sales: Sale[]; products: Product[] }) {
  const completed = sales.filter(s => s.status === 'completed');
  const pending   = sales.filter(s => s.status === 'pending');
  const refunded  = sales.filter(s => s.status === 'refunded');

  const totalRevenue  = completed.reduce((s, x) => s + x.netTotal, 0);
  const totalCost     = completed.reduce((s, x) => s + x.totalCost, 0);
  const totalProfit   = completed.reduce((s, x) => s + x.netProfit, 0);
  const totalDiscount = completed.reduce((s, x) => s + (x.totalItemDiscount ?? 0), 0);
  const totalItems    = completed.reduce((s, x) => s + x.items.reduce((a, i) => a + i.quantity, 0), 0);
  const profitMargin  = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0';
  const avgSale       = completed.length > 0 ? totalRevenue / completed.length : 0;
  const pendingRev    = pending.reduce((s, x) => s + x.netTotal, 0);
  const refundedTotal = refunded.reduce((s, x) => s + x.netTotal, 0);
  const customers     = new Set(completed.map(s => s.customerName));

  // Today
  const today        = new Date().toISOString().split('T')[0];
  const todaySales   = completed.filter(s => s.date.startsWith(today));
  const todayRevenue = todaySales.reduce((s, x) => s + x.netTotal, 0);
  const todayProfit  = todaySales.reduce((s, x) => s + x.netProfit, 0);

  // Top products
  const prodMap = new Map<string, { qty: number; revenue: number; profit: number }>();
  completed.forEach(sale => sale.items.forEach(item => {
    const ex = prodMap.get(item.productName) || { qty: 0, revenue: 0, profit: 0 };
    prodMap.set(item.productName, { qty: ex.qty + item.quantity, revenue: ex.revenue + item.netSell, profit: ex.profit + item.profit });
  }));
  const topProducts = [...prodMap.entries()].map(([name, d]) => ({ name, ...d })).sort((a, b) => b.revenue - a.revenue);

  // Top customers
  const custMap = new Map<string, { total: number; orders: number }>();
  completed.forEach(s => {
    const ex = custMap.get(s.customerName) || { total: 0, orders: 0 };
    custMap.set(s.customerName, { total: ex.total + s.netTotal, orders: ex.orders + 1 });
  });
  const topCustomers = [...custMap.entries()].map(([name, d]) => ({ name, ...d })).sort((a, b) => b.total - a.total);

  // Monthly chart
  const monthlyMap = new Map<string, { revenue: number; profit: number; count: number }>();
  completed.forEach(s => {
    const key = new Date(s.date).toLocaleDateString('ar-SA', { month: 'short', year: '2-digit' });
    const ex  = monthlyMap.get(key) || { revenue: 0, profit: 0, count: 0 };
    monthlyMap.set(key, { revenue: ex.revenue + s.netTotal, profit: ex.profit + s.netProfit, count: ex.count + 1 });
  });
  const monthlyData = [...monthlyMap.entries()].map(([month, d]) => ({ month, ...d }));

  // Product revenue pie
  const pieData = topProducts.slice(0, 6).map(p => ({ name: p.name, value: parseFloat(p.revenue.toFixed(3)) }));

  // Status donut
  const statusPie = [
    { name: 'مكتمل', value: completed.length },
    { name: 'محجوز',  value: pending.length },
    { name: 'مسترجع', value: refunded.length },
  ].filter(x => x.value > 0);
  const statusColors = ['#10b981','#f59e0b','#ef4444'];

  // Inventory
  const totalStockQty  = products.reduce((s, p) => s + p.totalStock, 0);
  const totalAvailable = products.reduce((s, p) => s + getAvailable(p), 0);
  const totalReserved  = products.reduce((s, p) => s + p.reserved, 0);
  const totalSold      = products.reduce((s, p) => s + p.sold, 0);
  const stockSellValue = products.reduce((s, p) => s + getAvailable(p) * p.sellPrice, 0);
  const stockCostValue = products.reduce((s, p) => s + getAvailable(p) * p.costPrice, 0);

  return (
    <div className="animate-fade-in space-y-5">

      {/* Export buttons */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-black text-slate-800">الملخص والتقارير</h2>
          <p className="text-xs text-slate-400">بيانات شاملة ومرئية</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(sales.length > 0 || products.length > 0) && (
            <>
              <ExBtn label="تقرير Excel" icon={<FileSpreadsheet size={14} />} color="emerald" onClick={() => exportFullReportExcel(sales, products)} />
              <ExBtn label="تقرير PDF"   icon={<Download size={14} />}        color="red"     onClick={() => exportFullReportPDF(sales, products)} />
            </>
          )}
        </div>
      </div>

      {/* Today banner */}
      <div className="bg-gradient-to-l from-indigo-600 to-blue-600 rounded-2xl p-5 text-white shadow-xl shadow-indigo-500/20">
        <p className="text-sm font-bold opacity-80 mb-3">📅 مبيعات اليوم</p>
        <div className="grid grid-cols-3 gap-4">
          <div><p className="text-3xl font-black">{todaySales.length}</p><p className="text-xs opacity-70">عملية</p></div>
          <div><p className="text-3xl font-black">{todayRevenue.toFixed(3)}</p><p className="text-xs opacity-70">إيرادات</p></div>
          <div><p className="text-3xl font-black">{todayProfit.toFixed(3)}</p><p className="text-xs opacity-70">أرباح</p></div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard icon={<DollarSign size={18} />} label="الإيرادات"     value={fmtN(totalRevenue)}  color="indigo" />
        <KpiCard icon={<TrendingUp size={18} />} label="صافي الأرباح"  value={fmtN(totalProfit)}   color="emerald" />
        <KpiCard icon={<Lock size={18} />}       label="محجوز"          value={fmtN(pendingRev)}    color="amber" />
        <KpiCard icon={<Undo2 size={18} />}      label="مسترجع"         value={fmtN(refundedTotal)} color="red" />
      </div>

      {/* Status split */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label:'مكتمل',   val: completed.length, cls:'bg-emerald-100 text-emerald-700 border-emerald-300' },
          { label:'محجوز',   val: pending.length,   cls:'bg-amber-100 text-amber-700 border-amber-300' },
          { label:'مسترجع',  val: refunded.length,  cls:'bg-red-100 text-red-700 border-red-300' },
        ].map(x => (
          <div key={x.label} className={`glass-card rounded-2xl p-4 text-center border ${x.cls}`}>
            <p className="text-3xl font-black">{x.val}</p>
            <p className="text-xs font-bold opacity-70 mt-1">{x.label}</p>
          </div>
        ))}
      </div>

      {/* Charts row 1: monthly bar + status donut */}
      {completed.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Monthly Revenue & Profit */}
          <div className="lg:col-span-2 glass-card rounded-2xl p-5 border border-white/80">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <BarChart3 size={16} className="text-indigo-500" />الإيرادات والأرباح الشهرية
            </h3>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: unknown) => [`${Number(v).toFixed(3)} ر.ع`]} />
                  <Legend />
                  <Bar dataKey="revenue" name="الإيرادات" fill="#6366f1" radius={[6,6,0,0]} />
                  <Bar dataKey="profit"  name="الأرباح"   fill="#10b981" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-52 flex items-center justify-center text-slate-400 text-sm">لا توجد بيانات كافية</div>
            )}
          </div>

          {/* Status donut */}
          <div className="glass-card rounded-2xl p-5 border border-white/80">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Percent size={16} className="text-amber-500" />توزيع الحالات
            </h3>
            {statusPie.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={statusPie} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} ${((percent ?? 0)*100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                    {statusPie.map((_, i) => <Cell key={i} fill={statusColors[i]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-44 flex items-center justify-center text-slate-400 text-sm">لا توجد بيانات</div>
            )}
          </div>
        </div>
      )}

      {/* Charts row 2: product revenue pie + line chart */}
      {completed.length > 0 && topProducts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Product revenue pie */}
          <div className="glass-card rounded-2xl p-5 border border-white/80">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Package size={16} className="text-indigo-500" />إيرادات المنتجات
            </h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" outerRadius={85} dataKey="value" label={({ name, percent }: { name?: string; percent?: number }) => `${(name ?? '').slice(0,8)} ${((percent ?? 0)*100).toFixed(0)}%`} fontSize={10}>
                    {pieData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: unknown) => [`${Number(v).toFixed(3)} ر.ع`]} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-52 flex items-center justify-center text-slate-400 text-sm">لا توجد بيانات</div>
            )}
          </div>

          {/* Monthly trend line */}
          <div className="glass-card rounded-2xl p-5 border border-white/80">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-500" />اتجاه المبيعات
            </h3>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={monthlyData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: unknown) => [`${Number(v).toFixed(3)} ر.ع`]} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" name="الإيرادات" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="profit"  name="الأرباح"   stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-52 flex items-center justify-center text-slate-400 text-sm">لا توجد بيانات كافية</div>
            )}
          </div>
        </div>
      )}

      {/* Financial details */}
      <div className="glass-card rounded-2xl p-5 border border-white/80">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
          <DollarSign size={16} className="text-indigo-600" />التفاصيل المالية (المكتمل فقط)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
          {[
            { label: 'إجمالي التكلفة',        value: fmtN(totalCost),     cls: 'text-slate-600' },
            { label: 'إجمالي البيع قبل الخصم', value: fmtN(totalRevenue + totalDiscount), cls: 'text-slate-700' },
            { label: 'إجمالي الخصومات',        value: `- ${fmtN(totalDiscount)}`, cls: 'text-amber-600' },
            { label: 'صافي الإيرادات',         value: fmtN(totalRevenue), cls: 'text-indigo-600' },
            { label: 'صافي الأرباح',           value: fmtN(totalProfit),  cls: 'text-emerald-600' },
            { label: 'نسبة الربح',             value: `${profitMargin}%`, cls: 'text-amber-600' },
            { label: 'متوسط قيمة البيع',       value: fmtN(avgSale),      cls: 'text-violet-600' },
            { label: 'عدد القطع المباعة',       value: totalItems.toString(), cls: 'text-slate-800' },
            { label: 'عدد العملاء',             value: customers.size.toString(), cls: 'text-slate-800' },
          ].map(row => (
            <div key={row.label} className="flex justify-between text-sm py-2.5 border-b border-slate-100 last:border-0">
              <span className="text-slate-500">{row.label}</span>
              <span className={`font-bold ${row.cls}`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Inventory overview */}
      <div className="bg-gradient-to-bl from-violet-50 to-purple-50 rounded-2xl p-5 border border-violet-200">
        <h3 className="text-sm font-bold text-violet-700 mb-4 flex items-center gap-2">
          <Archive size={16} />نظرة عامة على المخزون
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'الإجمالي', val: totalStockQty,  cls: 'text-slate-800' },
            { label: 'المتاح',    val: totalAvailable, cls: 'text-emerald-600' },
            { label: 'المحجوز',  val: totalReserved,  cls: 'text-amber-600' },
            { label: 'المباع',   val: totalSold,      cls: 'text-indigo-600' },
          ].map(x => (
            <div key={x.label} className="bg-white/70 rounded-2xl p-3 border border-violet-100 text-center">
              <p className={`text-2xl font-black ${x.cls}`}>{x.val}</p>
              <p className="text-xs text-violet-500 mt-0.5">{x.label}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/70 rounded-2xl p-3 border border-violet-100">
            <p className="text-xs text-violet-500 mb-1">قيمة المتاح (بالتكلفة)</p>
            <p className="font-black text-violet-700">{fmtN(stockCostValue)}</p>
          </div>
          <div className="bg-white/70 rounded-2xl p-3 border border-violet-100">
            <p className="text-xs text-violet-500 mb-1">قيمة المتاح (بسعر البيع)</p>
            <p className="font-black text-indigo-700">{fmtN(stockSellValue)}</p>
          </div>
        </div>
      </div>

      {/* Per-product inventory table */}
      {products.length > 0 && (
        <div className="glass-card rounded-2xl p-5 border border-white/80">
          <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
            <BoxIcon size={16} className="text-violet-600" />تفاصيل المخزون لكل منتج
          </h3>
          <div className="space-y-3">
            {products.map(p => {
              const avail = getAvailable(p);
              const sc    = avail > 10 ? 'emerald' : avail > 3 ? 'amber' : avail > 0 ? 'orange' : 'red';
              const bars: Record<string, string>  = { emerald:'bg-emerald-500', amber:'bg-amber-500', orange:'bg-orange-500', red:'bg-red-500' };
              const texts: Record<string, string> = { emerald:'text-emerald-600', amber:'text-amber-600', orange:'text-orange-600', red:'text-red-600' };
              const pct   = p.totalStock > 0 ? (avail / p.totalStock) * 100 : 0;
              return (
                <div key={p.id} className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-800">{p.name}</span>
                    <span className={`text-2xl font-black ${texts[sc]}`}>{avail}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${bars[sc]} transition-all duration-700`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs text-slate-400">{pct.toFixed(0)}%</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    {[
                      { label:'الإجمالي', val: p.totalStock, cls:'text-slate-700' },
                      { label:'المتاح',    val: avail,        cls: texts[sc] },
                      { label:'محجوز',    val: p.reserved,   cls:'text-amber-600' },
                      { label:'مباع',     val: p.sold,       cls:'text-indigo-600' },
                    ].map(b => (
                      <div key={b.label} className="bg-white rounded-xl py-1.5 border border-slate-200">
                        <p className={`font-black text-sm ${b.cls}`}>{b.val}</p>
                        <p className="text-[9px] text-slate-400">{b.label}</p>
                      </div>
                    ))}
                  </div>
                  {avail === 0 && <div className="mt-2 text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg flex items-center gap-1 w-fit"><AlertCircle size={11} />نفذ من المخزون</div>}
                  {avail > 0 && avail <= 3 && <div className="mt-2 text-xs text-orange-700 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-lg flex items-center gap-1 w-fit"><AlertTriangle size={11} />مخزون منخفض جداً</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top products & customers */}
      {topProducts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-5 border border-white/80">
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Package size={16} className="text-indigo-500" />أكثر المنتجات مبيعاً
            </h3>
            <div className="space-y-2">
              {topProducts.slice(0,8).map((p, i) => (
                <div key={p.name} className="flex items-center gap-3 py-1.5">
                  <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black text-white ${i===0?'bg-amber-500':i===1?'bg-slate-400':i===2?'bg-amber-700':'bg-slate-300'}`}>{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-800 font-semibold truncate">{p.name}</p>
                    <p className="text-xs text-slate-400">{p.qty} قطعة</p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-indigo-600">{p.revenue.toFixed(3)}</p>
                    <p className="text-xs text-emerald-600">ربح: {p.profit.toFixed(3)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {topCustomers.length > 0 && (
            <div className="glass-card rounded-2xl p-5 border border-white/80">
              <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Users size={16} className="text-violet-500" />أكثر العملاء شراءً
              </h3>
              <div className="space-y-2">
                {topCustomers.slice(0,8).map((c, i) => (
                  <div key={c.name} className="flex items-center gap-3 py-1.5">
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black text-white ${i===0?'bg-violet-500':i===1?'bg-slate-400':'bg-slate-300'}`}>{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-800 font-semibold truncate">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.orders} عملية</p>
                    </div>
                    <p className="text-sm font-bold text-violet-600">{c.total.toFixed(3)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {sales.length === 0 && (
        <div className="glass-card rounded-2xl p-16 border border-white/80 text-center">
          <BarChart3 size={48} className="mx-auto text-slate-300 mb-4" />
          <p className="text-slate-500">سجّل مبيعاتك لترى الملخص والرسوم البيانية هنا</p>
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   SHARED HELPERS
════════════════════════════════════════════════════════════ */
function fmtN(n: number) { return formatNumber(n); }

function KpiCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  const map: Record<string, string> = {
    blue:    'from-blue-50 to-blue-100 border-blue-200',
    indigo:  'from-indigo-50 to-indigo-100 border-indigo-200',
    emerald: 'from-emerald-50 to-emerald-100 border-emerald-200',
    violet:  'from-violet-50 to-violet-100 border-violet-200',
    amber:   'from-amber-50 to-amber-100 border-amber-200',
    red:     'from-red-50 to-red-100 border-red-200',
  };
  const ic: Record<string, string> = { blue:'text-blue-600', indigo:'text-indigo-600', emerald:'text-emerald-600', violet:'text-violet-600', amber:'text-amber-600', red:'text-red-600' };
  return (
    <div className={`bg-gradient-to-bl ${map[color]} rounded-2xl p-4 border shadow-sm`}>
      <div className="flex items-center gap-2 mb-2">
        <span className={ic[color]}>{icon}</span>
        <span className="text-[11px] text-slate-500 font-semibold">{label}</span>
      </div>
      <p className={`text-base font-black ${ic[color]}`}>{value}</p>
    </div>
  );
}

function FRow({ label, value, cls, small, bold }: { label: string; value: string; cls: string; small?: boolean; bold?: boolean }) {
  return (
    <div className={`flex justify-between ${small ? 'text-xs' : 'text-sm'}`}>
      <span className={bold ? 'text-slate-800 font-bold' : 'text-slate-500'}>{label}:</span>
      <span className={`${bold ? 'font-black' : 'font-semibold'} ${cls}`}>{value}</span>
    </div>
  );
}

function ExBtn({ label, icon, color, onClick }: { label: string; icon: React.ReactNode; color: string; onClick: () => void }) {
  const colors: Record<string, string> = {
    emerald: 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100',
    red:     'text-red-700 bg-red-50 border-red-200 hover:bg-red-100',
    blue:    'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100',
  };
  return (
    <button onClick={onClick} className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all border font-semibold ${colors[color] || colors.blue}`}>
      {icon}{label}
    </button>
  );
}
