import { createAsyncThunk } from '@reduxjs/toolkit';
import { loginUser, registerUser, forgotPassword, logoutUser, getCurrentUser } from '../../services/authService';

export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    localStorage.removeItem('accessToken');
    const result = await loginUser(credentials);
    if (!result.success) return rejectWithValue(result.error);
    if (result.data?.token) {
      localStorage.setItem('accessToken', result.data.token);
    }
    return result.data;
  }
);

export const register = createAsyncThunk(
  'auth/register',
  async (data, { rejectWithValue }) => {
    const result = await registerUser(data);
    if (!result.success) return rejectWithValue(result.error);
    return result.data;
  }
);

export const forgotPasswordAction = createAsyncThunk(
  'auth/forgotPassword',
  async (data, { rejectWithValue }) => {
    const result = await forgotPassword(data);
    if (!result.success) return rejectWithValue(result.error);
    return result.data;
  }
);

export const logout = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await logoutUser();
    } catch (_) {
      // Ignore network errors on logout; always clear client session
    } finally {
      localStorage.removeItem('accessToken');
      sessionStorage.clear();
    }
    return null;
  }
);

export const getMe = createAsyncThunk(
  'auth/getMe',
  async (_, { rejectWithValue }) => {
    const result = await getCurrentUser();
    if (!result.success) return rejectWithValue(result.error);
    return result.data;
  }
);
