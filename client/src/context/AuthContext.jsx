import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import {
  clearStoredSession,
  getStoredItem,
  setStoredSession,
  updateStoredUser,
} from '../utils/authStorage';

const AuthContext = createContext(null);

export const ROLES = {
  ADMIN: 'admin',
  SALES: 'sales_executive',
  MARKETING: 'marketing_manager',
};

// Preview users for Phase 1 UI demonstration before Phase 5 backend auth is connected
export const DEMO_USERS = {
  [ROLES.ADMIN]: {
    _id: 'demo-admin-01',
    name: 'Elena Vance',
    email: 'admin@nexoracrm.com',
    role: ROLES.ADMIN,
    jobTitle: 'VP of Revenue Operations',
    department: 'Executive',
    isDemo: true,
  },
  [ROLES.SALES]: {
    _id: 'demo-sales-01',
    name: 'Marcus Sterling',
    email: 'sales@nexoracrm.com',
    role: ROLES.SALES,
    jobTitle: 'Senior Sales Executive',
    department: 'Enterprise Sales',
    salesTarget: 150000,
    isDemo: true,
  },
  [ROLES.MARKETING]: {
    _id: 'demo-mkt-01',
    name: 'Priya Nair',
    email: 'marketing@nexoracrm.com',
    role: ROLES.MARKETING,
    jobTitle: 'Growth Marketing Manager',
    department: 'Demand Generation',
    isDemo: true,
  },
};

export function getDashboardPathByRole(role) {
  switch (role) {
    case ROLES.ADMIN:
      return '/admin/dashboard';
    case ROLES.SALES:
      return '/sales/dashboard';
    case ROLES.MARKETING:
      return '/marketing/dashboard';
    default:
      return '/login';
  }
}

export function formatRoleLabel(role) {
  switch (role) {
    case ROLES.ADMIN:
      return 'Administrator';
    case ROLES.SALES:
      return 'Sales Executive';
    case ROLES.MARKETING:
      return 'Marketing Manager';
    default:
      return 'Team Member';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = getStoredItem('nexora_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = getStoredItem('nexora_token');
    if (token === 'phase1-demo-token') {
      clearStoredSession('nexora_token', 'nexora_user');
      setUser(null);
      return;
    }
    if (token && !user) {
      setLoading(true);
      api
        .get('/auth/me')
        .then((res) => {
          if (res.data?.user) {
            setUser(res.data.user);
            updateStoredUser('nexora_user', res.data.user);
          }
        })
        .catch(() => {
          clearStoredSession('nexora_token', 'nexora_user');
        })
        .finally(() => setLoading(false));
    }
  }, [user]);

  const login = async ({ email, password, otp, rememberMe = true }) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email,
        password,
        ...(otp ? { otp } : {}),
      });
      if (res.data?.requiresOtp) {
        return {
          ok: true,
          requiresOtp: true,
          email: res.data.email,
          message: res.data.message,
        };
      }
      const { token, user: authenticatedUser } = res.data;
      setStoredSession('nexora_token', 'nexora_user', token, authenticatedUser, rememberMe);
      setUser(authenticatedUser);
      return { ok: true, user: authenticatedUser };
    } catch (error) {
      return {
        ok: false,
        code: error.response?.data?.code || null,
        email: error.response?.data?.email || email,
        message:
          error.response?.data?.message ||
          'Authentication failed. Ensure the server is running and credentials are valid.',
      };
    } finally {
      setLoading(false);
    }
  };

  const sendStaffOtp = async ({ email, purpose = 'login' }) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/send-login-otp', { email, purpose });
      return { ok: true, email: res.data.email, message: res.data.message };
    } catch (error) {
      return {
        ok: false,
        code: error.response?.data?.code || null,
        message: error.response?.data?.message || 'Could not send OTP to your email.',
      };
    } finally {
      setLoading(false);
    }
  };

  const verifyStaffLoginOtp = async ({ email, otp, rememberMe = true }) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-login-otp', { email, otp });
      const { token, user: authenticatedUser } = res.data;
      setStoredSession('nexora_token', 'nexora_user', token, authenticatedUser, rememberMe);
      setUser(authenticatedUser);
      return { ok: true, user: authenticatedUser };
    } catch (error) {
      return {
        ok: false,
        code: error.response?.data?.code || null,
        message: error.response?.data?.message || 'Invalid or expired OTP.',
      };
    } finally {
      setLoading(false);
    }
  };

  const registerStaff = async (payload) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/register', payload);
      return { ok: true, ...res.data };
    } catch (error) {
      return {
        ok: false,
        message: error.response?.data?.message || 'Unable to register staff account.',
      };
    } finally {
      setLoading(false);
    }
  };

  const verifyStaffRegistrationOtp = async ({ email, otp }) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-registration-otp', { email, otp });
      return { ok: true, ...res.data };
    } catch (error) {
      return {
        ok: false,
        message: error.response?.data?.message || 'OTP verification failed.',
      };
    } finally {
      setLoading(false);
    }
  };

  const refreshStaffProfile = (updatedUser) => {
    setUser(updatedUser);
    updateStoredUser('nexora_user', updatedUser);
  };

  const logout = async () => {
    try {
      if (getStoredItem('nexora_token')) {
        await api.post('/auth/logout').catch(() => {});
      }
    } finally {
      clearStoredSession('nexora_token', 'nexora_user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        sendStaffOtp,
        verifyStaffLoginOtp,
        registerStaff,
        verifyStaffRegistrationOtp,
        refreshStaffProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
