/**
 * @file AuthContext.jsx
 * Global authentication state: in-memory access token + httpOnly refresh cookie.
 * Loads merged auth + profile on mount via silent refresh when possible.
 */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authApi from '../api/authApi';
import * as userApi from '../api/userApi';
import { getAccessToken, setAccessToken, clearAccessToken } from '../api/client';
import { mergeAuthAndProfile } from '../utils/normalizeUser';
import { ADMIN, INSPECTOR, USER, ROLE_DASHBOARDS, STAFF_ROLES } from '../constants/roles';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /** Fetch /auth/me + /users/me and merge for UI */
  const loadSession = useCallback(async () => {
    try {
      const authRes = await authApi.getMe();
      let profile = null;
      try {
        const profileRes = await userApi.getMyProfile();
        profile = profileRes.data;
      } catch {
        /* Profile may not exist for legacy accounts */
      }
      setUser(mergeAuthAndProfile(authRes.data, profile));
    } catch {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  /** On mount: try cookie refresh on protected areas only (avoids 401 noise on /login) */
  useEffect(() => {
    let cancelled = false;
    const publicAuthPaths = ['/login', '/verify-otp', '/register', '/verify-account', '/forgot-password', '/reset-password'];
    const isPublicAuth = publicAuthPaths.some((p) => window.location.pathname.startsWith(p));

    (async () => {
      try {
        if (!isPublicAuth && !getAccessToken()) {
          try {
            await authApi.refreshToken();
          } catch {
            /* No valid refresh cookie — user stays logged out */
          }
        }
        if (!cancelled && getAccessToken()) {
          await loadSession();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadSession]);

  /**
   * Step 1 of login: verify password. On success the server emails a code and
   * returns `{ otpRequired: true, email }` — no session is established yet.
   */
  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    const data = res.data || {};
    return {
      otpRequired: Boolean(data.otpRequired),
      email: data.email || email,
      emailSent: Boolean(data.emailSent),
      devOtpCode: data.devOtpCode || null,
    };
  };

  /** Step 2 of login: exchange the emailed code for a session. */
  const verifyLoginOtp = async (email, code) => {
    const res = await authApi.verifyLoginOtp({ email, code });
    const u = mergeAuthAndProfile(res.data?.user, null);
    await loadSession();
    return { user: u, redirectTo: ROLE_DASHBOARDS[u?.role] || '/login' };
  };

  const register = async (formData) => authApi.register(formData);

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    if (!user?.id) throw new Error('Not authenticated');
    const res = await userApi.updateUser(user.id, payload);
    setUser(mergeAuthAndProfile(
      { ...user, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role },
      res.data
    ));
    return res.data;
  };

  const changePassword = async (currentPassword, newPassword) => {
    await authApi.changePassword({ currentPassword, newPassword });
  };

  const role = user?.role;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        verifyLoginOtp,
        logout,
        register,
        updateProfile,
        changePassword,
        loadSession,
        isAdmin: role === ADMIN,
        isInspector: role === INSPECTOR,
        isStaff: STAFF_ROLES.includes(role),
        isUser: role === USER,
        /** @deprecated use isUser */
        isCustomer: role === USER,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
