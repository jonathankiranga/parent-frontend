import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import OTPInput from '../components/OTPInput.jsx';
import MarketplaceBanner from '../components/MarketplaceBanner.jsx';
import InstallPrompt from '../components/InstallPrompt.jsx';
import HomeworkPanel from '../components/HomeworkPanel.jsx';
import api, { requestParentOtp, verifyParentOtp, getAcademicReport, getFeeStatement, getParentAccountDashboard, getAcademicRecords, getChildAttendance } from '../utils/api.js';

export default function ParentPortal() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [loginSchools, setLoginSchools] = useState([]);
  const [loginSchoolId, setLoginSchoolId] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [schoolId, setSchoolId] = useState(null);
  const [schoolsInfo, setSchoolsInfo] = useState([]);
  const [parentName, setParentName] = useState('');
  const [isPremium, setIsPremium] = useState(false);
  const [renewalRequired, setRenewalRequired] = useState(false);
  const [premiumExpires, setPremiumExpires] = useState(null);
  const [upgrading, setUpgrading] = useState(false);
  const [upgradeMsg, setUpgradeMsg] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState(null);
  const [pdfNotice, setPdfNotice] = useState('');
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [premiumPrice, setPremiumPrice] = useState(200);
  const [premiumTotal, setPremiumTotal] = useState(100);
  const [premiumCount, setPremiumCount] = useState(1);
  const [renewalPhone, setRenewalPhone] = useState('');
  const [prepaidBalance, setPrepaidBalance] = useState(0);
  const [restoring, setRestoring] = useState(true);
  const [academicRecords, setAcademicRecords] = useState([]);
  const [attendanceDetails, setAttendanceDetails] = useState({});
  const [attendanceLoading, setAttendanceLoading] = useState({});

  // Term selection — derive current term from month, one selector shared across all children
  function deriveCurrentTerm() {
    const m = new Date().getMonth() + 1; // 1–12
    if (m <= 4) return 'Term 1';
    if (m <= 8) return 'Term 2';
    return 'Term 3';
  }
  const [selectedTerm, setSelectedTerm] = useState(deriveCurrentTerm);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  async function loadParentDashboard() {
    return getParentAccountDashboard();
  }

  // Restore session on page load/refresh
  useEffect(() => {
    const saved = sessionStorage.getItem('parent_phone');
    const savedSession = sessionStorage.getItem('parent_session_id');
    if (!saved || !savedSession) {
      sessionStorage.removeItem('parent_phone');
      sessionStorage.removeItem('parent_account_id');
      setRestoring(false);
      return;
    }
    setPhone(saved);
    getAcademicRecords(saved).then(setAcademicRecords).catch(() => setAcademicRecords([]));
    loadParentDashboard().then(data => {
      setDashboard(data.children || []);
      setSchoolId(data.school_id);
      setSchoolsInfo(data.schools || []);
      setParentName(data.parent?.parent_name || '');
      setIsPremium(Boolean(data.premium_active));
      setRenewalRequired(Boolean(data.renewal_required));
      setPremiumExpires(data.parent?.premium_expires_at || null);
      setPremiumPrice(data.premium_price || 200);
      setPremiumTotal(data.premium_total || 200);
      setPremiumCount(data.premium_children_count || (data.children?.length || 1));
      setPrepaidBalance(data.prepaid_balance || 0);
      setRenewalPhone(saved);
      setStep('dashboard');
    }).catch(err => {
      sessionStorage.removeItem('parent_phone');
      sessionStorage.removeItem('parent_session_id');
      sessionStorage.removeItem('parent_account_id');
      setError(err.response?.data?.error === 'Global parent account migration is required'
        ? 'Please sign in again to activate your consolidated family account.'
        : 'Your session has expired. Please sign in again.');
    }).finally(() => {
      setRestoring(false);
    });
  }, []);

  async function handleRequestOtp(e) {
    e.preventDefault();
    const identifier = phone.trim();
    if (!identifier) return;
    setLoading(true);
    setError('');
    try {
      const data = await requestParentOtp(identifier);
      setSessionId(data.session_id);
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(code) {
    setLoading(true);
    setError('');
    try {
      const v = await verifyParentOtp(sessionId, code);
      if (!Array.isArray(v.schools) || !v.schools.length) {
        throw new Error('No school links were found for this parent account. Contact the school to check that your parent–student relationship is recorded.');
      }
      const effective = v.phone || phone.trim();
      setPhone(effective);
      setRenewalPhone(effective);
      setLoginSchools(v.schools);
      setLoginSchoolId('');
      if (v.parent_account_id) sessionStorage.setItem('parent_account_id', String(v.parent_account_id));
      setStep('school');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Invalid code');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectLoginSchool() {
    if (!loginSchoolId) {
      setError('Select one of the schools linked to your verified account.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const selected = loginSchools.find(s => String(s.school_id) === String(loginSchoolId));
      if (!selected) throw new Error('The selected school is not linked to this verified account.');
      const data = await loadParentDashboard();
      sessionStorage.setItem('parent_phone', phone);
      getAcademicRecords(phone).then(setAcademicRecords).catch(() => setAcademicRecords([]));
      setDashboard(data.children || []);
      setSchoolId(selected.school_id);
      setSchoolsInfo(data.schools || []);
      setParentName(data.parent?.parent_name || '');
      setIsPremium(Boolean(data.premium_active));
      setRenewalRequired(Boolean(data.renewal_required));
      setPremiumExpires(data.parent?.premium_expires_at || null);
      setPremiumPrice(data.premium_price || 100);
      setPremiumTotal(data.premium_total || 100);
      setPremiumCount(data.premium_children_count || (data.children?.length || 1));
      setPrepaidBalance(data.prepaid_balance || 0);
      setStep('dashboard');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Unable to load your parent account.');
    } finally {
      setLoading(false);
    }
  }

  // Poll for payment confirmation after STK push
  useEffect(() => {
    if (!checkoutRequestId) return;
    let attempts = 0;
    const maxAttempts = 24; // 2 minutes at 5s intervals
    const timer = setInterval(async () => {
      attempts++;
      try {
        const r = await api.get('/api/parents/payment-status', {
          params: { checkout_request_id: checkoutRequestId, phone }
        });
        if (r.data.status === 'completed') {
          clearInterval(timer);
          setCheckoutRequestId(null);
          setUpgrading(false);
          setUpgradeMsg('✓ Payment confirmed. Updating your subscription access…');
          // Re-read the server entitlement after the payment callback is applied.
          setTimeout(() => {
            loadParentDashboard().then(data => {
              setDashboard(data.children || []);
              setSchoolsInfo(data.schools || []);
              setParentName(prev => data.parent?.parent_name || prev);
              setPremiumExpires(data.parent?.premium_expires_at || null);
              setPremiumPrice(data.premium_price || 0);
              setPremiumTotal(data.premium_total || 0);
              setPremiumCount(data.premium_children_count || 0);
              setPrepaidBalance(data.prepaid_balance || 0);
              setIsPremium(Boolean(data.premium_active));
              setRenewalRequired(Boolean(data.renewal_required));
              setUpgradeMsg(data.premium_active
                ? '✓ Subscription confirmed. Parent Portal access is now unlocked.'
                : '✓ Payment received. Another linked school still has an unpaid subscription.');
            }).catch(() => {
              setUpgradeMsg('Payment was confirmed. Refresh the Parent Portal to check your subscription access.');
            });
          }, 2000);
        } else if (r.data.status === 'paid_unapplied') {
          clearInterval(timer);
          setCheckoutRequestId(null);
          setUpgrading(false);
          setUpgradeMsg(r.data.message || 'Payment received. The school needs to reconcile your subscription before access is activated.');
        } else if (r.data.status === 'failed') {
          clearInterval(timer);
          setCheckoutRequestId(null);
          setUpgrading(false);
          setUpgradeMsg(r.data.reason || 'Payment was cancelled or failed. Try again.');
        }
      } catch (e) { /* ignore poll errors */ }

      if (attempts >= maxAttempts) {
        clearInterval(timer);
        setCheckoutRequestId(null);
        setUpgrading(false);
        setUpgradeMsg('Payment timed out. If you paid, it will activate shortly.');
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [checkoutRequestId, phone]);

  async function handleUpgrade(schoolId) {
    setUpgrading(true);
    setUpgradeMsg('');
    try {
      const targetPhone = (renewalPhone || phone).trim();
      const r = await api.post('/api/parents/upgrade', { phone: targetPhone, school_id: schoolId || undefined });
      if (r.data.status === 'prepaid_activated' || r.data.status === 'confirmed' || r.data.status === 'school_paid') {
        const data = await loadParentDashboard();
        setDashboard(data.children || []);
        setSchoolsInfo(data.schools || []);
        setParentName(prev => data.parent?.parent_name || prev);
        setIsPremium(Boolean(data.premium_active));
        setRenewalRequired(Boolean(data.renewal_required));
        setPremiumExpires(data.parent?.premium_expires_at || null);
        setPremiumPrice(data.premium_price || 0);
        setPremiumTotal(data.premium_total || 0);
        setPremiumCount(data.premium_children_count || 0);
        setPrepaidBalance(data.prepaid_balance || 0);
        setUpgradeMsg(r.data.message || 'Subscription status updated.');
        setUpgrading(false);
      } else if (r.data.status === 'pending') {
        // STK push sent — start polling for confirmation
        setUpgradeMsg('STK push sent — enter your M-Pesa PIN to confirm payment...');
        setCheckoutRequestId(r.data.checkout_request_id);
        // keep upgrading=true and spinner showing until poll resolves
      }
    } catch (err) {
      setUpgradeMsg(err.response?.data?.error || 'Upgrade failed');
      setUpgrading(false);
    }
  }

  async function handleLoadMoreAttendance(child) {
    const studentId = child.student_id;
    const current = attendanceDetails[studentId];
    if (!current?.pagination || current.pagination.page >= current.pagination.pages) return;
    setAttendanceLoading(state => ({ ...state, [studentId]: true }));
    try {
      const next = await getChildAttendance(studentId, current.pagination.page + 1, current.pagination.limit);
      setAttendanceDetails(state => ({
        ...state,
        [studentId]: { ...next, records: [...(current.records || []), ...(next.records || [])] }
      }));
    } catch (err) {
      setAttendanceDetails(state => ({ ...state, [studentId]: { ...current, error: err.response?.data?.error || 'Unable to load older attendance records.' } }));
    } finally {
      setAttendanceLoading(state => ({ ...state, [studentId]: false }));
    }
  }
  async function handleToggleAttendance(child) {
    const studentId = child.student_id;
    if (attendanceDetails[studentId]) {
      setAttendanceDetails(current => { const next = { ...current }; delete next[studentId]; return next; });
      return;
    }
    setAttendanceLoading(current => ({ ...current, [studentId]: true }));
    try {
      const data = await getChildAttendance(studentId, 1, 30);
      setAttendanceDetails(current => ({ ...current, [studentId]: data }));
    } catch (err) {
      setAttendanceDetails(current => ({ ...current, [studentId]: { error: err.response?.data?.error || 'Unable to load attendance history.' } }));
    } finally {
      setAttendanceLoading(current => ({ ...current, [studentId]: false }));
    }
  }

  async function handleDownloadAcademic(child) {
    if (!child.premium_active) {
      setPdfNotice('This child’s school does not have an active subscription. Select that school in the subscription section to activate access.');
      return;
    }
    setExporting(true);
    setPdfNotice('');
    try {
      const report = await getAcademicReport(child.student_id, selectedTerm, selectedYear, phone);
      const module = await import('../utils/pdfExport.js');
      await module.downloadAcademicPdf(report, child.full_name, phone, selectedTerm, selectedYear);
    } catch (err) {
      setPdfNotice(err.response?.data?.error || 'Failed to generate academic report');
    }
    setExporting(false);
  }

  async function handleDownloadFees(child) {
    setExporting(true);
    setPdfNotice('');
    try {
      const statement = await getFeeStatement(child.student_id, selectedTerm, selectedYear.toString());
      const module = await import('../utils/pdfExport.js');
      await module.downloadFeePdf(statement, child.full_name, phone, selectedTerm, selectedYear.toString());
    } catch (err) {
      setPdfNotice(err.response?.data?.error || 'Failed to generate fee statement');
    }
    setExporting(false);
  }

  // Group children per school for merged multi-school display + per-school payments
  function buildSchoolGroups() {
    const groups = [];
    const ensure = (id, name) => {
      let g = groups.find(x => x.school_id === id);
      if (!g) { g = { school_id: id, school_name: name || 'My School', children: [], premium_active: false, demo_access: false }; groups.push(g); }
      return g;
    };
    (schoolsInfo || []).forEach(s => { const g = ensure(s.school_id, s.school_name); g.premium_active = Boolean(s.premium_active); g.demo_access = Boolean(s.demo_access); });
    (dashboard || []).forEach(child => {
      const info = (schoolsInfo || []).find(s => s.school_id === child.school_id);
      const g = ensure(child.school_id, child.school_name || (info ? info.school_name : ''));
      g.children.push(child);
    });
    return groups;
  }

  function initialsOf(name) {
    return String(name || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  function fmtDate(value) {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  if (step === 'dashboard') {
    const schoolGroups = buildSchoolGroups();
    const childCount = (dashboard || []).length;
    return (
      <div style={{ backgroundColor: '#F5F3F8', minHeight: '100vh', color: '#292433' }}>
        {exporting && (
          <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(25,18,35,0.48)', zIndex: 1000, padding: 16 }}>
            <div style={{ background: '#fff', padding: 20, borderRadius: 16, display: 'flex', alignItems: 'center', gap: 12, width: '100%', maxWidth: 340, boxShadow: '0 18px 50px rgba(0,0,0,0.18)' }}>
              <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: '#7B4F9B', borderTopColor: 'transparent' }} />
              <div>
                <div style={{ fontWeight: 700 }}>Preparing your document…</div>
                <div style={{ fontSize: 12, color: '#777', marginTop: 3 }}>This may take a few seconds.</div>
              </div>
            </div>
          </div>
        )}

        <header style={{ background: 'linear-gradient(125deg, #39234D 0%, #684184 58%, #8761A0 100%)', color: '#fff', padding: '22px 18px 34px' }}>
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p style={{ fontSize: 11, letterSpacing: '0.16em', fontWeight: 800, color: 'rgba(255,255,255,0.72)' }}>FAMILY PORTAL</p>
                <h1 style={{ fontSize: 25, lineHeight: 1.2, fontWeight: 800, marginTop: 5 }}>{parentName ? `Hello, ${parentName}` : 'Welcome back'}</h1>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)', marginTop: 5 }}>{phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <InstallPrompt />
                <button onClick={() => navigate('/help')} aria-label="Help" title="Help" style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(255,255,255,0.13)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)' }}>?</button>
                <button onClick={() => { sessionStorage.removeItem('parent_phone'); sessionStorage.removeItem('parent_session_id'); sessionStorage.removeItem('parent_account_id'); setStep('phone'); setPhone(''); setDashboard(null); setCheckoutRequestId(null); setUpgrading(false); setUpgradeMsg(''); }} style={{ borderRadius: 10, padding: '9px 12px', fontSize: 12, fontWeight: 700, color: '#4B315C', background: '#fff' }}>Logout</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3" style={{ marginTop: 24, maxWidth: 430 }}>
              <div style={{ background: 'rgba(255,255,255,0.13)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 14, padding: '12px 14px' }}>
                <p style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.1 }}>{childCount}</p>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>Linked {childCount === 1 ? 'child' : 'children'}</p>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.13)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 14, padding: '12px 14px' }}>
                <p style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.1 }}>{schoolGroups.length}</p>
                <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>Linked {schoolGroups.length === 1 ? 'school' : 'schools'}</p>
              </div>
            </div>
          </div>
        </header>

        {!isPremium ? (
          <main style={{ maxWidth: 760, margin: '-14px auto 0', padding: '0 16px 34px', position: 'relative' }}>
            <section className="card" style={{ padding: 20, borderRadius: 16, boxShadow: '0 8px 28px rgba(44,30,57,0.07)' }}>
              <p style={{ fontSize: 18, fontWeight: 800, color: '#342840' }}>Parent Portal subscription required</p>
              <p style={{ fontSize: 13, lineHeight: 1.6, color: '#77717F', marginTop: 7 }}>
                Your linked children and schools have been identified. Pay the termly subscription to unlock the Parent Portal.
              </p>
              <div style={{ marginTop: 16, padding: 13, borderRadius: 11, background: '#F8F6FA' }}>
                <p style={{ fontSize: 12, color: '#827A89' }}>Linked children</p>
                <p style={{ fontSize: 22, fontWeight: 800, color: '#342840' }}>{childCount}</p>
              </div>
              <div style={{ marginTop: 16 }}>
                <p style={{ fontSize: 13, fontWeight: 800, color: '#342840', marginBottom: 8 }}>Subscription payment by school</p>
                {schoolGroups.filter(g => g.children.length > 0 && !g.premium_active).map(g => (
                  <div key={g.school_id} className="flex items-center justify-between gap-3" style={{ padding: 12, borderRadius: 11, background: '#F8F6FA', marginBottom: 8 }}>
                    <div>
                      <p style={{ fontSize: 12, fontWeight: 700, color: '#342840' }}>{g.school_name}</p>
                      <p style={{ fontSize: 11, color: '#827A89', marginTop: 3 }}>{g.children.length} {g.children.length === 1 ? 'child' : 'children'} · KSh {(premiumPrice * g.children.length).toLocaleString()} per term</p>
                    </div>
                    <button onClick={() => handleUpgrade(g.school_id)} disabled={upgrading} className="btn-primary text-xs whitespace-nowrap">
                      {upgrading ? 'Processing…' : 'Pay via M-Pesa'}
                    </button>
                  </div>
                ))}
                {schoolGroups.every(g => g.premium_active) && (
                  <p style={{ fontSize: 12, color: '#247A45' }}>All linked schools have an active subscription. Refresh the portal to continue.</p>
                )}
              </div>
              <label className="block text-xs font-semibold mb-1" style={{ color: '#62596A', marginTop: 14 }}>M-Pesa number to charge</label>
              <input type="tel" value={renewalPhone} onChange={e => setRenewalPhone(e.target.value)} className="input-field" placeholder="2547XXXXXXXX" />
              <p style={{ fontSize: 11, color: '#89818F', marginTop: 7 }}>An M-Pesa STK Push will be sent to this number. Enter your PIN to confirm payment.</p>
              {upgradeMsg && <p className="text-xs mt-3" style={{ color: upgradeMsg.toLowerCase().includes('fail') || upgradeMsg.toLowerCase().includes('not configured') ? '#B42318' : '#247A45' }}>{upgradeMsg}</p>}
            </section>
          </main>
        ) : (
        <main style={{ maxWidth: 1080, margin: '-14px auto 0', padding: '0 16px 34px', position: 'relative' }}>
          <section className="card" style={{ padding: 16, borderRadius: 16, boxShadow: '0 8px 28px rgba(44,30,57,0.07)' }}>
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <p style={{ fontSize: 14, fontWeight: 800, color: '#342840' }}>Your children</p>
                <p style={{ fontSize: 12, color: '#827A89', marginTop: 3 }}>School information and documents for each child.</p>
              </div>
              <div className="flex items-end gap-2">
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: '#6F6677' }}>Term</label>
                  <select value={selectedTerm} onChange={e => setSelectedTerm(e.target.value)} className="input-field text-sm" style={{ minWidth: 112 }}>
                    <option>Term 1</option><option>Term 2</option><option>Term 3</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: '#6F6677' }}>Year</label>
                  <select value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="input-field text-sm" style={{ width: 92 }}>
                    {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {!isPremium ? (
            <section className="card" style={{ marginTop: 14, padding: 16, borderRadius: 15 }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p style={{ fontSize: 14, fontWeight: 800, color: '#342840' }}>Family subscription</p>
                  <p style={{ fontSize: 12, lineHeight: 1.5, color: '#77717F', marginTop: 4 }}>Fee information remains available on the free plan. A subscription unlocks report cards and the other premium services offered by the school.</p>
                </div>
                <button onClick={() => { setShowUpgrade(s => !s); setUpgradeMsg(''); }} className="btn-secondary text-xs whitespace-nowrap">{showUpgrade ? 'Close' : 'Manage'}</button>
              </div>
              {prepaidBalance > 0 && <p style={{ fontSize: 12, color: '#684184', marginTop: 10 }}>Prepaid credit: <strong>KSh {Number(prepaidBalance).toLocaleString()}</strong></p>}
              {showUpgrade && (
                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid #EEE9F1' }}>
                  {(schoolGroups.length > 0 ? schoolGroups.filter(g => g.children.length > 0 && !g.premium_active) : [{ school_id: null, school_name: 'All children', children: [] }]).map(g => (
                    <div key={g.school_id || 'all'} className="flex items-center justify-between gap-3" style={{ padding: 11, borderRadius: 11, background: '#F8F6FA', marginBottom: 8 }}>
                      <div><p style={{ fontSize: 12, fontWeight: 700 }}>{g.school_name}</p><p style={{ fontSize: 11, color: '#827A89', marginTop: 3 }}>KSh {premiumPrice * Math.max(g.children.length, 1)} per term</p></div>
                      <button onClick={() => handleUpgrade(g.school_id)} disabled={upgrading} className="btn-primary text-xs whitespace-nowrap">{upgrading ? 'Processing…' : 'Pay via M-Pesa'}</button>
                    </div>
                  ))}
                  <label className="block text-xs font-semibold mb-1" style={{ color: '#62596A' }}>M-Pesa number to charge</label>
                  <input type="tel" value={renewalPhone} onChange={e => setRenewalPhone(e.target.value)} className="input-field" placeholder="2547XXXXXXXX" />
                  <p style={{ fontSize: 11, color: '#89818F', marginTop: 7 }}>You will receive an M-Pesa prompt and confirm using your PIN. No automatic renewal.</p>
                  {upgradeMsg && <p className="text-xs mt-2" style={{ color: upgradeMsg.toLowerCase().includes('fail') ? '#B42318' : '#247A45' }}>{upgradeMsg}</p>}
                </div>
              )}
            </section>
          ) : (
            <section className="card" style={{ marginTop: 14, padding: 14, borderRadius: 15, borderLeft: '4px solid #299764', background: '#F1FAF5' }}>
              <p style={{ fontSize: 13, fontWeight: 800, color: '#216B48' }}>✓ Subscription active</p>
              <p style={{ fontSize: 12, color: '#64766B', marginTop: 4 }}>{premiumExpires ? `Active until ${new Date(premiumExpires).toLocaleDateString()}` : 'Your premium access is active'}{prepaidBalance > 0 ? ` · Prepaid credit KSh ${Number(prepaidBalance).toLocaleString()}` : ''}</p>
            </section>
          )}

          {pdfNotice && <div className="card" style={{ marginTop: 14, padding: 12, borderLeft: '4px solid #C62828', borderRadius: 10 }}><p style={{ fontSize: 12, color: '#C62828' }}>{pdfNotice}</p></div>}

          {childCount === 0 ? (
            <section className="card" style={{ marginTop: 16, padding: '34px 20px', borderRadius: 16, textAlign: 'center' }}>
              <div style={{ width: 52, height: 52, borderRadius: 16, background: '#F1EAF6', color: '#684184', display: 'grid', placeItems: 'center', margin: '0 auto 12px', fontSize: 23 }}>⌂</div>
              <p style={{ fontSize: 15, fontWeight: 800, color: '#342840' }}>No children linked yet</p>
              <p style={{ fontSize: 12, color: '#827A89', lineHeight: 1.6, maxWidth: 340, margin: '6px auto 0' }}>Ask your child’s school to register your phone number against the student record. Once linked, the child will appear here automatically.</p>
            </section>
          ) : (
            <div style={{ marginTop: 20 }}>
              {schoolGroups.map(g => (
                <section key={g.school_id || g.school_name} style={{ marginBottom: 22 }}>
                  <div className="flex items-center justify-between gap-2" style={{ marginBottom: 10 }}>
                    <div className="flex items-center gap-2">
                      <div style={{ width: 34, height: 34, borderRadius: 11, display: 'grid', placeItems: 'center', background: '#EDE5F3', color: '#684184', fontSize: 16 }}>⌂</div>
                      <div><h2 style={{ fontSize: 14, fontWeight: 800, color: '#3C3047' }}>{g.school_name}</h2><p style={{ fontSize: 11, color: '#8A8290', marginTop: 2 }}>{g.children.length} {g.children.length === 1 ? 'child' : 'children'} · {g.demo_access ? 'Administrator demo access active' : g.premium_active ? 'School subscription active' : 'Free access'}</p></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {g.children.map(child => (
                      <article key={child.student_id} className="card" style={{ padding: 16, borderRadius: 15, border: '1px solid #EEE9F1', boxShadow: '0 5px 18px rgba(44,30,57,0.045)' }}>
                        <div className="flex items-start gap-3">
                          <div style={{ width: 46, height: 46, flexShrink: 0, borderRadius: 15, display: 'grid', placeItems: 'center', background: '#F0EAF5', color: '#684184', fontSize: 14, fontWeight: 800 }}>{initialsOf(child.full_name)}</div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <h3 style={{ fontSize: 15, fontWeight: 800, color: '#342840', overflowWrap: 'anywhere' }}>{child.full_name}</h3>
                            <p style={{ fontSize: 12, color: '#827A89', marginTop: 3 }}>{child.class_name || 'Class not supplied'}</p>
                          </div>
                          {child.demo_access ? <span style={{ fontSize: 10, fontWeight: 800, color: '#805500', background: '#FFF4D6', borderRadius: 20, padding: '5px 8px', whiteSpace: 'nowrap' }}>Demo</span> : child.premium_active && <span style={{ fontSize: 10, fontWeight: 800, color: '#247A45', background: '#EAF6EF', borderRadius: 20, padding: '5px 8px', whiteSpace: 'nowrap' }}>Premium</span>}
                        </div>
                        <div className="grid grid-cols-2 gap-2" style={{ marginTop: 15 }}>
                          <div style={{ background: '#F8F6FA', borderRadius: 10, padding: 10 }}>
                            <p style={{ fontSize: 10, color: '#8A8290', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em' }}>Last attendance</p>
                            <p style={{ fontSize: 12, fontWeight: 800, marginTop: 5, color: child.last_attendance === 'Present' ? '#247A45' : child.last_attendance === 'Absent' ? '#B42318' : '#5F5667' }}>{child.last_attendance || 'Not available'}</p>
                            {child.last_date && <p style={{ fontSize: 10, color: '#8A8290', marginTop: 2 }}>{fmtDate(child.last_date)}</p>}
                          </div>
                          <div style={{ background: '#F8F6FA', borderRadius: 10, padding: 10 }}>
                            <p style={{ fontSize: 10, color: '#8A8290', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em' }}>Last fee payment</p>
                            <p style={{ fontSize: 12, fontWeight: 800, color: '#4D3B5D', marginTop: 5 }}>{child.last_payment_amount ? `KSh ${Number(child.last_payment_amount).toLocaleString()}` : 'No payment shown'}</p>
                            {child.last_payment_date && <p style={{ fontSize: 10, color: '#8A8290', marginTop: 2 }}>{fmtDate(child.last_payment_date)}</p>}
                          </div>
                        </div>
                        <HomeworkPanel child={child} />
                        {(() => {
                          const record = (academicRecords || []).find(item => String(item.student_id) === String(child.student_id));
                          const areas = record?.current?.areas || [];
                          return (
                            <div style={{ marginTop: 12, padding: 11, borderRadius: 11, background: '#F8F6FA' }}>
                              <div className="flex items-center justify-between gap-2">
                                <p style={{ fontSize: 11, fontWeight: 800, color: '#51445E' }}>CBC learning progress</p>
                                <span style={{ fontSize: 10, color: '#8A8290' }}>{record?.current?.term || 'Current term'} · {record?.current?.year || selectedYear}</span>
                              </div>
                              {areas.length ? (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7, marginTop: 9 }}>
                                  {areas.map((area, index) => (
                                    <div key={area.area_name + index} style={{ background: '#fff', border: '1px solid #EEE9F1', borderRadius: 8, padding: 8 }}>
                                      <p style={{ fontSize: 10, color: '#6F6677', lineHeight: 1.35 }}>{area.area_name}</p>
                                      <p style={{ fontSize: 11, fontWeight: 800, color: area.color || '#684184', marginTop: 4 }}>{area.level} · {area.label}</p>
                                    </div>
                                  ))}
                                </div>
                              ) : <p style={{ fontSize: 11, color: '#8A8290', marginTop: 7 }}>No CBC assessment has been published for this term.</p>}
                            </div>
                          );
                        })()}
                        <button onClick={() => handleToggleAttendance(child)} disabled={Boolean(attendanceLoading[child.student_id])} className="btn-secondary text-xs" style={{ width: '100%', minHeight: 38, marginTop: 9 }}>
                          {attendanceLoading[child.student_id] ? 'Loading attendance…' : attendanceDetails[child.student_id] ? 'Hide attendance history' : 'View attendance history'}
                        </button>
                        {attendanceDetails[child.student_id] && (
                          <div style={{ marginTop: 9, padding: 10, borderRadius: 10, background: '#F8F6FA' }}>
                            {attendanceDetails[child.student_id].error ? <p style={{ fontSize: 11, color: '#B42318' }}>{attendanceDetails[child.student_id].error}</p> : (
                              <>
                                <div className="flex items-center justify-between gap-2" style={{ marginBottom: 7 }}>
                                  <p style={{ fontSize: 11, fontWeight: 800, color: '#51445E' }}>Attendance records</p>
                                  <p style={{ fontSize: 10, color: '#8A8290' }}>{attendanceDetails[child.student_id].pagination?.total || 0} recorded</p>
                                </div>
                                {attendanceDetails[child.student_id].records?.length ? attendanceDetails[child.student_id].records.map((item, index) => (
                                  <div key={item.attendance_date + index} className="flex items-center justify-between gap-3" style={{ padding: '7px 0', borderTop: '1px solid #EEE9F1' }}>
                                    <span style={{ fontSize: 11, color: '#62596A' }}>{fmtDate(item.attendance_date)}</span>
                                    <span style={{ fontSize: 11, fontWeight: 800, color: item.status === 'Present' ? '#247A45' : item.status === 'Absent' ? '#B42318' : item.status === 'Late' ? '#A15C00' : '#62596A' }}>{item.status}</span>
                                  </div>
                                )) : <p style={{ fontSize: 11, color: '#8A8290' }}>No attendance records have been entered.</p>}
                                {attendanceDetails[child.student_id].pagination?.page < attendanceDetails[child.student_id].pagination?.pages && (
                                  <button onClick={() => handleLoadMoreAttendance(child)} disabled={Boolean(attendanceLoading[child.student_id])} className="btn-secondary text-xs" style={{ width: '100%', minHeight: 34, marginTop: 8 }}>
                                    {attendanceLoading[child.student_id] ? 'Loading…' : 'Load older attendance records'}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 13 }}>
                          <button onClick={() => handleDownloadAcademic(child)} disabled={exporting} className="btn-secondary text-xs" style={{ minHeight: 40, opacity: !child.premium_active ? 0.65 : 1 }}> {child.premium_active ? `Academic report · ${selectedTerm}` : 'Academic report · Locked'} </button>
                          <button onClick={() => handleDownloadFees(child)} disabled={exporting} className="btn-secondary text-xs" style={{ minHeight: 40 }}>Fee statement · {selectedTerm}</button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div style={{ marginTop: 22 }}>
            <MarketplaceBanner schoolId={schoolGroups[0]?.school_id} />
            <button onClick={() => navigate('/market')} className="card w-full text-left" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 15, borderRadius: 14, marginTop: 12, cursor: 'pointer' }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: '#F1EAF6', display: 'grid', placeItems: 'center', fontSize: 19 }}>🛍️</div>
              <div><p style={{ fontSize: 13, fontWeight: 800, color: '#342840' }}>School Market</p><p style={{ fontSize: 11, color: '#827A89', marginTop: 3 }}>Uniforms, books and other school essentials.</p></div>
              <span style={{ marginLeft: 'auto', color: '#9A91A0' }}>→</span>
            </button>
            {isPremium ? (
              <button onClick={() => navigate('/merchant')} className="card w-full text-left" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 15, borderRadius: 14, marginTop: 10, cursor: 'pointer' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: '#FFF3E0', display: 'grid', placeItems: 'center', fontSize: 19 }}>🛍️</div>
                <div><p style={{ fontSize: 13, fontWeight: 800, color: '#342840' }}>Sell on School Market</p><p style={{ fontSize: 11, color: '#827A89', marginTop: 3 }}>Manage your listings and reach local families.</p></div>
                <span style={{ marginLeft: 'auto', color: '#9A91A0' }}>→</span>
              </button>
            ) : (
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 15, borderRadius: 14, marginTop: 10, opacity: 0.62 }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: '#F1EFF2', display: 'grid', placeItems: 'center', fontSize: 19 }}>🔒</div>
                <div><p style={{ fontSize: 13, fontWeight: 800, color: '#655C6C' }}>Sell on School Market</p><p style={{ fontSize: 11, color: '#827A89', marginTop: 3 }}>Available with an active subscription.</p></div>
              </div>
            )}
          </div>
        </main>
        )}
      </div>
    );
  }

  if (restoring) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8F8F8' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', border: '3px solid #7B4F9B', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
          <p style={{ fontSize: 13, color: '#888' }}>Loading…</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f4fa] lg:grid lg:grid-cols-2">
      
      <aside className="relative hidden min-h-screen overflow-hidden bg-gradient-to-br from-[#38204f] via-[#5d3978] to-[#7b4f9b] px-10 py-12 text-white lg:col-start-1 lg:row-start-1 lg:flex lg:flex-col lg:justify-between xl:px-14">
   <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
   <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-white/10" />
   <div className="relative flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold">P</div><div><div className="text-lg font-semibold">CBC School Platform</div><div className="text-xs text-white/65">Parent and guardian access</div></div></div>
   <div className="relative max-w-lg py-12"><p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-white/65">Secure portal access</p><h1 className="text-4xl font-bold leading-tight xl:text-5xl">Stay connected to every step of their progress.</h1><p className="mt-5 max-w-md text-base leading-7 text-white/75">Follow school information, learning progress, attendance and fee records for your family.</p><div className="mt-9 space-y-4"><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>View your linked children</div><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>Follow learning and attendance information</div><div className="flex items-center gap-3 text-sm text-white/85"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs">✓</span>Access school fee records</div></div></div>
   <p className="relative text-xs text-white/55">CBC School Platform · Parent and guardian access</p>
 </aside><div className="relative z-10 mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10 lg:col-start-2">
        <div className="mb-7 text-center lg:hidden">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl mb-3" style={{ backgroundColor: '#7B4F9B' }}>
            <span className="text-2xl font-bold text-white">P</span>
          </div>
          <h1 className="text-2xl font-bold text-[#30213f]">Parent Portal</h1>
          <p className="text-sm mt-1" style={{ color: '#81758b' }}>Parent and Guardian Access</p>
        </div>


        <div className="rounded-3xl border border-[#ece5f1] bg-white p-7 shadow-[0_20px_60px_rgba(56,32,79,0.09)] sm:p-9"><div className="mb-4 flex justify-end"><button onClick={()=>navigate('/help')} className="rounded-lg border border-[#e5dce9] bg-white px-3 py-2 text-xs font-semibold text-[#76509a]">Help &amp; Guide</button></div><div className="mb-7"><p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8b6aa0]">Parent portal</p><h2 className="text-3xl font-bold tracking-tight text-[#30213f]">{step === 'phone' ? 'Welcome' : 'Check your messages'}</h2><p className="mt-2 text-sm leading-6 text-[#766d7d]">{step === 'phone' ? 'Sign in to stay connected with your child’s school journey.' : 'Enter the one-time code sent to your email address or phone.'}</p></div>
          {step === 'phone' && (
            <form onSubmit={handleRequestOtp}>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: '#555' }}>Email or Phone Number</label>
              <input
                type="text"
                inputMode="email"
                placeholder="email@example.com or 254712345678"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="input-field mb-4"
                autoComplete="email tel"
                required
              />
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Sending...' : 'Continue with OTP'}</button>
              <p className="mt-3 text-center text-xs" style={{ color: '#81758b' }}>
                Enter your registered email or phone and request a 4-digit OTP. You will select from your linked schools only after verification.
              </p>
            </form>
          )}
          {step === 'otp' && (
            <div>
              <p className="text-sm mb-1 text-center" style={{ color: '#666' }}>Enter the code sent to</p>
              <p className="text-base font-semibold mb-5 text-center" style={{ color: '#7B4F9B' }}>{phone}</p>
              <OTPInput onComplete={handleVerify} />
              <button onClick={() => { sessionStorage.removeItem('parent_session_id'); sessionStorage.removeItem('parent_account_id'); setStep('phone'); setError(''); }} className="w-full mt-3 text-center text-sm" style={{ color: '#888' }}>← Change email or phone</button>
            </div>
          )}
          {step === 'school' && (
            <div>
              <p className="mb-3 text-sm text-[#766d7d]">Your contact has been verified. Select the school linked to your parent account.</p>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: '#555' }}>Your linked schools</label>
              <select value={loginSchoolId} onChange={e => setLoginSchoolId(e.target.value)} className="input-field mb-4" required>
                <option value="">Select your school</option>
                {loginSchools.map(s => <option key={s.school_id} value={s.school_id}>{s.school_name}</option>)}
              </select>
              <button type="button" onClick={handleSelectLoginSchool} disabled={loading || !loginSchoolId} className="btn-primary">
                {loading ? 'Opening parent portal...' : 'Continue to Parent Portal'}
              </button>
              <button type="button" onClick={() => { sessionStorage.removeItem('parent_session_id'); sessionStorage.removeItem('parent_account_id'); sessionStorage.removeItem('parent_phone'); setStep('phone'); setLoginSchools([]); setLoginSchoolId(''); setError(''); }} className="w-full mt-3 text-center text-sm" style={{ color: '#888' }}>
                Use a different email or phone
              </button>
            </div>
          )}

        </div>
        {error && <div className="mt-3 p-3 rounded-lg text-sm text-center" style={{ backgroundColor: '#FFEBEE', color: '#C62828' }}>{error}</div>}
        <MarketplaceBanner rotate />
      </div>
    </div>
  );
}
