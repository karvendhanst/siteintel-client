import { createAnalyticsClient } from './analyticsHttp';

const client = createAnalyticsClient('/auth');

export const authApi = {
  me: () => client.get('/me', undefined, undefined, { showErrorToast: false }),
  requestSignupCode: email => client.post('/register/code', { email }),
  register: (body) => client.post('/register', body),
  login: (body) => client.post('/login', body),
  logout: () => client.post('/logout'),
};
