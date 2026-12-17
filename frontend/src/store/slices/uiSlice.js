import { createSlice } from '@reduxjs/toolkit';

const loadSidebarCollapsed = () => {
  try {
    return localStorage.getItem('uzboy_sidebar_collapsed') === 'true';
  } catch {
    return false;
  }
};

let toastCounter = 1;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    sidebarCollapsed: loadSidebarCollapsed(),
    mobileDrawerOpen: false,
    toasts: [],
  },
  reducers: {
    toggleSidebarCollapsed: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      try {
        localStorage.setItem('uzboy_sidebar_collapsed', String(state.sidebarCollapsed));
      } catch {
        // Storage xatosi
      }
    },
    setSidebarCollapsed: (state, action) => {
      state.sidebarCollapsed = Boolean(action.payload);
      try {
        localStorage.setItem('uzboy_sidebar_collapsed', String(state.sidebarCollapsed));
      } catch {
        // Storage xatosi
      }
    },
    setMobileDrawerOpen: (state, action) => {
      state.mobileDrawerOpen = Boolean(action.payload);
    },
    addToast: (state, action) => {
      const { type = 'info', title, message, duration = 4000 } = action.payload;
      state.toasts.push({
        id: toastCounter++,
        type,
        title,
        message,
        duration,
      });
    },
    removeToast: (state, action) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  toggleSidebarCollapsed,
  setSidebarCollapsed,
  setMobileDrawerOpen,
  addToast,
  removeToast,
} = uiSlice.actions;

export const showToast = (dispatch, payload) => {
  dispatch(addToast(payload));
};

export default uiSlice.reducer;
