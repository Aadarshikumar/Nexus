import { useAuthStore } from '../stores/useAuthStore.js';

export const useAuth = () => {
  const {
    user,
    token,
    isAuthenticated,
    loading,
    error,
    login,
    register,
    googleLogin,
    logout,
    setUser,
    clearError,
    restoreSession,
  } = useAuthStore();

  return {
    user,
    token,
    isAuthenticated,
    loading,
    error,
    login,
    register,
    googleLogin,
    logout,
    setUser,
    clearError,
    restoreSession,
  };
};
