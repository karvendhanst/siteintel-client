import { createAnalyticsClient } from './analyticsHttp';

const client = createAnalyticsClient('/auth');

export const authApi = {
  me: () => client.get('/me', undefined, undefined, { showErrorToast: false }),
  requestReset: email => client.post('/password-reset/code',{email},{showErrorToast:false}),
  verifyReset: (email,code) => client.post('/password-reset/verify',{email,code},{showErrorToast:false}),
  finishReset: (token,password) => client.post('/password-reset/complete',{token,password},{showErrorToast:false}),
  requestSignupCode: email => client.post('/register/code', { email }),
  register: (body) => client.post('/register', body),
  login: (body) => client.post('/login', body),
  logout: () => client.post('/logout'),
};
