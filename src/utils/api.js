import axios from 'axios';

const BASE_URL = 'https://school.goldleaflabs.co.ke';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 90000,
  headers: { 'Content-Type': 'application/json' }
});

// Attach the verified parent OTP session to protected parent API requests.
api.interceptors.request.use((config) => {
  const sessionId = sessionStorage.getItem('parent_session_id');
  if (sessionId) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${sessionId}`;
  }
  return config;
});

let _serverReady = false;
async function waitForServer() {
  if (_serverReady) return true;
  const deadline = Date.now() + 70000;
  while (Date.now() < deadline) {
    try {
      const r = await axios.get(`${BASE_URL}/health`, { timeout: 5000 });
      if (r.data?.status === 'ok') { _serverReady = true; return true; }
    } catch { /* still waking */ }
    await new Promise(r => setTimeout(r, 3000));
  }
  return false;
}

api.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const isTimeout = error.code === 'ECONNABORTED' || error.message?.includes('timeout');
  const isNetwork = error.code === 'ERR_NETWORK' || error.response == null;
  if (config && config._retried !== true && (isTimeout || isNetwork)) {
    config._retried = true;
    _serverReady = false;
    await waitForServer();
    return api.request(config);
  }
  return Promise.reject(error);
});

export async function requestParentOtp(identifier) {
  const value = String(identifier || '').trim();
  const body = value.includes('@') ? { email: value } : { phone: value };
  const { data } = await api.post('/api/parents/request-otp', body);
  return data;
}

export async function verifyParentOtp(session_id, code) {
  const { data } = await api.post('/api/parents/verify-otp', { session_id, code });
  if (data.verified && data.session_id) {
    sessionStorage.setItem('parent_session_id', data.session_id);
  }
  return data;
}

export async function getParentAccountDashboard() {
  const { data } = await api.get('/api/parents/account-dashboard');
  return data;
}

export async function getParentDashboard(phone, schoolId) {
  const params = schoolId ? { school_id: schoolId } : {};
  const { data } = await api.get(`/api/parents/dashboard/${encodeURIComponent(phone)}`, { params });
  return data;
}

export async function getParentSchools(phone) {
  const { data } = await api.get(`/api/parents/my-schools/${encodeURIComponent(phone)}`);
  return data;
}

export async function getAd(schoolId) {
  const { data } = await api.get('/api/ads/active', { params: { school_id: schoolId } });
  return data;
}

export async function getRandomAd() {
  const { data } = await api.get('/api/ads/random');
  return data;
}

export async function upgradePremium(phone) {
  const { data } = await api.post('/api/parents/upgrade', { phone });
  return data;
}

export async function getPremiumStatus(phone) {
  const { data } = await api.get(`/api/parents/premium-status/${encodeURIComponent(phone)}`);
  return data;
}

export async function getAcademicReport(studentId, term, year, phone) {
  const { data } = await api.get(`/api/assessments/report/${encodeURIComponent(studentId)}/${encodeURIComponent(term)}`, {
    params: { year, phone }
  });
  return data;
}

export async function getFeeStatement(studentId, term, year) {
  const { data } = await api.get(`/api/fees/statement/${encodeURIComponent(studentId)}/${encodeURIComponent(term)}/${encodeURIComponent(year)}`);
  return data;
}

export async function merchantAutoLogin(phone) {
  const { data } = await api.post('/api/merchants/auto-login', { phone });
  return data;
}

export async function registerMerchant(body) {
  const { data } = await api.post('/api/merchants/register', body);
  return data;
}

export async function requestMerchantOtp(identifier) {
  const value = String(identifier || '').trim();
  const body = value.includes('@') ? { email: value } : { phone: value };
  const { data } = await api.post('/api/merchants/request-otp', body);
  return data;
}

export async function verifyMerchantOtp(session_id, code) {
  const { data } = await api.post('/api/merchants/verify-otp', { session_id, code });
  return data;
}

export async function getChildAttendance(studentId, page = 1, limit = 30) {
  const { data } = await api.get(`/api/parents/${encodeURIComponent(studentId)}/attendance`, {
    params: { page, limit }
  });
  return data;
}

export async function getAcademicRecords(phone) {
  const { data } = await api.get(`/api/parents/academic-records/${encodeURIComponent(phone)}`);
  return data;
}

export async function getPaymentStatus(checkoutRequestId, phone) {
  const { data } = await api.get('/api/parents/payment-status', {
    params: { checkout_request_id: checkoutRequestId, phone }
  });
  return data;
}

export async function searchMarketProducts(q, category) {
  const { data } = await api.get('/api/merchants/market/products', { params: { q, category } });
  return data;
}

export async function addMerchantProduct(body) {
  const { data } = await api.post('/api/merchants/products', body);
  return data;
}

export async function uploadMerchantProductImage(merchantId, productId, file, expiresAt) {
  const bytes = await file.arrayBuffer();
  const { data } = await api.post('/api/merchants/products/' + encodeURIComponent(productId) + '/image', bytes, {
    headers: {
      'Content-Type': file.type,
      'X-Merchant-Id': merchantId,
      'X-Image-Expires-At': expiresAt
    },
    transformRequest: [(value) => value]
  });
  return data;
}

export async function getMerchantProducts(merchantId) {
  const { data } = await api.get('/api/merchants/products', { params: { merchant_id: merchantId } });
  return data;
}

export async function deactivateMerchantProduct(merchantId, productId) {
  const { data } = await api.post('/api/merchants/products/deactivate', { merchant_id: merchantId, product_id: productId });
  return data;
}

export async function getChildHomework(studentId) {
  const { data } = await api.get('/api/parents/homework', { params: { student_id: studentId } });
  return data;
}

export async function downloadChildHomeworkAttachment(studentId, assignmentId, attachmentId) {
  const { data } = await api.get('/api/parents/homework/' + assignmentId + '/attachments/' + attachmentId, {
    params: { student_id: studentId }, responseType: 'blob'
  });
  return data;
}

export default api;

