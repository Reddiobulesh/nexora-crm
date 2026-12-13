import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import customerApi from '../services/customerApi';
import {
  clearStoredSession,
  getStoredItem,
  setStoredSession,
  updateStoredUser,
} from '../utils/authStorage';

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => {
    try {
      const saved = getStoredItem('nexora_customer_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() =>
    Boolean(getStoredItem('nexora_customer_token'))
  );
  const [syncTick, setSyncTick] = useState(0);

  useEffect(() => {
    const token = getStoredItem('nexora_customer_token');
    if (!token) {
      setLoading(false);
      return;
    }
    customerApi
      .get('/customer/auth/me')
      .then((res) => {
        if (res.data?.customer) {
          setCustomer(res.data.customer);
          updateStoredUser('nexora_customer_user', res.data.customer);
        }
      })
      .catch(() => {
        clearStoredSession('nexora_customer_token', 'nexora_customer_user');
        setCustomer(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // Real-time Socket.IO listener for updates pushed by Sales/Support staff
  useEffect(() => {
    if (!customer?._id) return undefined;
    const socketUrl =
      import.meta.env.VITE_SOCKET_URL || 'http://127.0.0.1:5001';
    const socket = io(socketUrl, { transports: ['websocket', 'polling'] });

    socket.on('portal:sync', (payload) => {
      if (
        !payload?.customerAccountId ||
        String(payload.customerAccountId) === String(customer._id)
      ) {
        setSyncTick((t) => t + 1);
        window.dispatchEvent(
          new CustomEvent('nexora:toast', {
            detail: {
              title: 'Live Portal Update',
              message: `Your account has a new update (${payload?.type || 'sync'}).`,
              type: 'success',
            },
          })
        );
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [customer?._id]);

  const registerCustomer = async (payload) => {
    setLoading(true);
    try {
      const res = await customerApi.post('/customer/auth/register', payload);
      return { ok: true, ...res.data };
    } catch (error) {
      return {
        ok: false,
        message:
          error.response?.data?.message ||
          'Unable to complete registration. Ensure the backend server is running.',
      };
    } finally {
      setLoading(false);
    }
  };

  const verifyCustomerRegistrationOtp = async ({ email, otp }) => {
    setLoading(true);
    try {
      const res = await customerApi.post('/customer/auth/verify-registration-otp', {
        email,
        otp,
      });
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

  const sendCustomerOtp = async ({ email, purpose = 'login' }) => {
    setLoading(true);
    try {
      const res = await customerApi.post('/customer/auth/send-login-otp', {
        email,
        purpose,
      });
      return { ok: true, email: res.data.email, message: res.data.message };
    } catch (error) {
      return {
        ok: false,
        code: error.response?.data?.code || null,
        message: error.response?.data?.message || 'Unable to send OTP.',
      };
    } finally {
      setLoading(false);
    }
  };

  const loginCustomer = async ({ email, password, otp, rememberMe = true }) => {
    setLoading(true);
    try {
      const res = await customerApi.post('/customer/auth/login', {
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
      const { token, customer: account } = res.data;
      setStoredSession(
        'nexora_customer_token',
        'nexora_customer_user',
        token,
        account,
        rememberMe
      );
      setCustomer(account);
      return { ok: true, customer: account };
    } catch (error) {
      return {
        ok: false,
        code: error.response?.data?.code || null,
        email: error.response?.data?.email || email,
        message:
          error.response?.data?.message ||
          'Invalid credentials or backend server unreachable.',
      };
    } finally {
      setLoading(false);
    }
  };

  const verifyCustomerLoginOtp = async ({ email, otp, rememberMe = true }) => {
    setLoading(true);
    try {
      const res = await customerApi.post('/customer/auth/verify-login-otp', {
        email,
        otp,
      });
      const { token, customer: account } = res.data;
      setStoredSession(
        'nexora_customer_token',
        'nexora_customer_user',
        token,
        account,
        rememberMe
      );
      setCustomer(account);
      return { ok: true, customer: account };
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

  const refreshCustomerProfile = (updatedCustomer) => {
    setCustomer(updatedCustomer);
    updateStoredUser('nexora_customer_user', updatedCustomer);
  };

  const logoutCustomer = () => {
    clearStoredSession('nexora_customer_token', 'nexora_customer_user');
    setCustomer(null);
  };

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        loading,
        isCustomerAuthenticated: Boolean(customer),
        syncTick,
        triggerRefresh: () => setSyncTick((t) => t + 1),
        registerCustomer,
        verifyCustomerRegistrationOtp,
        sendCustomerOtp,
        loginCustomer,
        verifyCustomerLoginOtp,
        refreshCustomerProfile,
        logoutCustomer,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error(
      'useCustomerAuth must be used within a CustomerAuthProvider'
    );
  }
  return ctx;
}
