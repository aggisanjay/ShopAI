import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authAPI } from '../../api/index.js';
import axios from 'axios';
import toast from 'react-hot-toast';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await authAPI.login(credentials);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Login failed');
  }
});

export const registerUser = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await authAPI.register(data);
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Registration failed');
  }
});

export const fetchMe = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const res = await authAPI.getMe();
    return res.data;
  } catch (err) {
    return rejectWithValue(err.response?.data?.message || 'Could not load account');
  }
});

export const logoutUser = createAsyncThunk('auth/logout', async (_, { dispatch }) => {
  try { await authAPI.logout(); } catch {}
  dispatch(logout());
});

// ✅ NEW: Safe app initialization thunk
// Flow: try refresh cookie silently → if success, fetch user → if fail, do nothing (not an error)
export const initAuth = createAsyncThunk('auth/init', async (_, { dispatch, rejectWithValue, getState }) => {
  try {
    // Step 1: Try to get a new access token using the HttpOnly refresh cookie
    const res = await axios.post(
      `${BASE_URL}/auth/refresh`,
      {},
      { withCredentials: true, timeout: 15000 }
    );
    // A sign-in that finished while refresh was in flight must win.
    if (getState().auth.isInitialized) return rejectWithValue(null);
    const { accessToken } = res.data;
    if (!accessToken) return rejectWithValue(null);

    // Step 2: Got a valid token — store it and fetch the full user profile
    dispatch(setCredentials({ accessToken }));
    const meRes = await authAPI.getMe();
    if (!meRes.data?.user) return rejectWithValue(null);
    return { accessToken, user: meRes.data.user };

  } catch {
    // Step 3: Refresh failed = user has no valid session = they are a guest
    // This is NORMAL for any fresh visitor. Not an error. No toast.
    return rejectWithValue(null);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    accessToken: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: false, // true once initAuth completes (success or fail)
    error: null,
  },
  reducers: {
    setCredentials: (state, action) => {
      if (action.payload.accessToken) state.accessToken = action.payload.accessToken;
      if (action.payload.user) state.user = action.payload.user;
      // A token alone is provisional until the account request finishes.
      state.isAuthenticated = Boolean(state.user && state.accessToken);
    },
    logout: (state) => {
      state.isInitialized = true;
      state.user = null;
      state.accessToken = null;
      state.isAuthenticated = false;
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    // ── Login ────────────────────────────────────────────────────────────────
    builder.addCase(loginUser.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(loginUser.fulfilled, (state, action) => {
      state.isLoading = false;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
      state.isInitialized = true;
      toast.success(`Welcome back, ${action.payload.user.name}! 👋`);
    });
    builder.addCase(loginUser.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload;
      toast.error(action.payload);
    });

    // ── Register ─────────────────────────────────────────────────────────────
    builder.addCase(registerUser.pending, (state) => {
      state.isLoading = true;
      state.error = null;
    });
    builder.addCase(registerUser.fulfilled, (state, action) => {
      state.isLoading = false;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
      state.isInitialized = true;
      toast.success('Account created successfully! 🎉');
    });
    builder.addCase(registerUser.rejected, (state, action) => {
      state.isLoading = false;
      state.error = action.payload;
      toast.error(action.payload);
    });

    // ── fetchMe ──────────────────────────────────────────────────────────────
    builder.addCase(fetchMe.fulfilled, (state, action) => {
      if (state.isInitialized) return;
      state.user = action.payload.user || null;
      state.isAuthenticated = Boolean(state.user);
      state.isInitialized = true;
    });
    builder.addCase(fetchMe.rejected, (state) => {
      if (state.isInitialized) return;
      state.accessToken = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
    });

    // ── initAuth ─────────────────────────────────────────────────────────────
    builder.addCase(initAuth.pending, (state) => {
      state.isInitialized = false;
    });
    builder.addCase(initAuth.fulfilled, (state, action) => {
      if (state.isInitialized) return;
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.isAuthenticated = true;
      state.isInitialized = true; // ✅ App ready — user is logged in
    });
    builder.addCase(initAuth.rejected, (state) => {
      if (state.isInitialized) return;
      // ✅ Not an error — just means user is a guest / not logged in
      // No toast, no error state — just mark as initialized so app renders
      state.isInitialized = true;
      state.isAuthenticated = false;
      state.user = null;
      state.accessToken = null;
    });
  },
});

export const { setCredentials, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;

// Selectors
export const selectUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectIsInitialized = (state) => state.auth.isInitialized;
export const selectAuthLoading = (state) => state.auth.isLoading;
export const selectIsAdmin = (state) => state.auth.user?.role === 'admin';
export const selectIsVendor = (state) => ['admin', 'vendor'].includes(state.auth.user?.role);
