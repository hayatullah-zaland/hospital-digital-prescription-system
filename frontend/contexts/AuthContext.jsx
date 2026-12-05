import { createContext, useContext, useEffect, useState } from 'react';
import api from '../http.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  function clearSession() {
    delete api.defaults.headers.common.Authorization;
    setUser(null);
  }

  // باطل یا ختم شوی session بیا login ته ځي.
  useEffect(() => {
    const interceptor = api.interceptors.response.use(
      response => response,
      error => {
        if (error.response?.status === 401) {
          clearSession();
        }
        return Promise.reject(error);
      },
    );
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  async function login(values) {
    const response = await api.post('/auth/signin', values);
    // Token یوازې په حافظه کې ساتو؛ refresh بیا login غواړي.
    api.defaults.headers.common.Authorization = 'Bearer ' + response.data.token;
    setUser(response.data.user);
  }

  async function logout() {
    // لومړی backend session بندوو؛ د شبکې ستونزه د بیا هڅې اجازه ورکوي.
    await api.post('/auth/logout');
    clearSession();
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
