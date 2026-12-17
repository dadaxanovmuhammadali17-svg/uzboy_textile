import { createSlice } from '@reduxjs/toolkit';

const loadStoredAuth = () => {
  try {
    const token = localStorage.getItem('uzboy_token');
    const userRaw = localStorage.getItem('uzboy_user');
    const user = userRaw ? JSON.parse(userRaw) : null;
    const isMockMode = localStorage.getItem('uzboy_mock_mode') === 'true';
    return {
      token: token || null,
      user,
      isAuthenticated: Boolean(token && user),
      isMockMode,
    };
  } catch {
    return {
      token: null,
      user: null,
      isAuthenticated: false,
      isMockMode: false,
    };
  }
};

const initialState = loadStoredAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action) => {
      const { token, user, isMockMode = false } = action.payload;
      state.token = token;
      state.user = user;
      state.isAuthenticated = true;
      state.isMockMode = isMockMode;
      try {
        localStorage.setItem('uzboy_token', token);
        localStorage.setItem('uzboy_user', JSON.stringify(user));
        localStorage.setItem('uzboy_mock_mode', isMockMode ? 'true' : 'false');
      } catch {
        // Storage xatosi e'tiborsiz qoldiriladi
      }
    },
    updateCurrentUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      try {
        localStorage.setItem('uzboy_user', JSON.stringify(state.user));
      } catch {
        // Storage xatosi
      }
    },
    logout: (state) => {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      state.isMockMode = false;
      try {
        localStorage.removeItem('uzboy_token');
        localStorage.removeItem('uzboy_user');
        localStorage.removeItem('uzboy_mock_mode');
      } catch {
        // Storage xatosi
      }
    },
  },
});

export const { loginSuccess, updateCurrentUser, logout } = authSlice.actions;
export default authSlice.reducer;
