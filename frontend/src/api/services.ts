import { api } from './client';
import type { User, Item, Claim, Match, Handover, Notification } from '../types';

// ==================== Auth Services ====================
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  role?: 'finder' | 'owner' | 'admin';
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const authService = {
  login: (credentials: LoginRequest) =>
    api.post<AuthResponse>('/api/auth/login', credentials),

  register: (data: RegisterRequest) =>
    api.post<AuthResponse>('/api/auth/register', data),

  getProfile: () =>
    api.get<{ user: User }>('/api/auth/me'),
};

// ==================== Items Services ====================
export interface CreateItemRequest {
  type: 'lost' | 'found';
  category: string;
  description: string;
  location: string;
  date: string;
  image?: File;
}

export interface ItemsResponse {
  items: Item[];
  total: number;
  page: number;
  pages: number;
}

export const itemsService = {
  getAll: (params?: { 
    type?: 'lost' | 'found'; 
    category?: string;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.type) query.append('type', params.type);
    if (params?.category) query.append('category', params.category);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    
    return api.get<ItemsResponse>(`/api/items?${query}`);
  },

  getById: (id: string) =>
    api.get<{ item: Item }>(`/api/items/${id}`),

  create: (data: CreateItemRequest) => {
    const formData = new FormData();
    formData.append('type', data.type);
    formData.append('category', data.category);
    formData.append('description', data.description);
    formData.append('location', data.location);
    formData.append('date', data.date);
    if (data.image) {
      formData.append('image', data.image);
    }
    
    return api.post<{ item: Item }>('/api/items', formData);
  },

  update: (id: string, data: Partial<CreateItemRequest>) => {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined) {
        formData.append(key, value);
      }
    });
    
    return api.put<{ item: Item }>(`/api/items/${id}`, formData);
  },

  delete: (id: string) =>
    api.delete<{ message: string }>(`/api/items/${id}`),

  getUserItems: () =>
    api.get<{ items: Item[] }>('/api/items/my/items'),
};

// ==================== Claims Services ====================
export interface CreateClaimRequest {
  itemId: string;
  description: string;
  proofDescription?: string;
  images?: File[];
}

export const claimsService = {
  create: (data: CreateClaimRequest) => {
    const formData = new FormData();
    formData.append('itemId', data.itemId);
    formData.append('description', data.description);
    if (data.proofDescription) {
      formData.append('proofDescription', data.proofDescription);
    }
    data.images?.forEach((image) => {
      formData.append('images', image);
    });
    
    return api.post<{ claim: Claim }>('/api/claims', formData);
  },

  getById: (id: string) =>
    api.get<{ claim: Claim }>(`/api/claims/${id}`),

  getUserClaims: () =>
    api.get<{ claims: Claim[] }>('/api/claims/my/claims'),

  updateStatus: (id: string, status: 'pending' | 'approved' | 'rejected') =>
    api.patch<{ claim: Claim }>(`/api/claims/${id}/status`, { status }),
};

// ==================== Matches Services ====================
export const matchesService = {
  getAll: (params?: { status?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    
    return api.get<{ matches: Match[] }>(`/api/matches?${query}`);
  },

  getById: (id: string) =>
    api.get<{ match: Match }>(`/api/matches/${id}`),

  triggerMatching: () =>
    api.post<{ message: string; matchesCreated: number }>('/api/matches/trigger', {}),
};

// ==================== Handovers Services ====================
export interface CreateHandoverRequest {
  matchId: string;
  proposedDate: string;
  proposedLocation: string;
  notes?: string;
}

export const handoversService = {
  create: (data: CreateHandoverRequest) =>
    api.post<{ handover: Handover }>('/api/handovers', data),

  getById: (id: string) =>
    api.get<{ handover: Handover }>(`/api/handovers/${id}`),

  updateStatus: (id: string, status: 'proposed' | 'accepted' | 'completed' | 'cancelled') =>
    api.patch<{ handover: Handover }>(`/api/handovers/${id}/status`, { status }),

  complete: (id: string, verificationCode: string) =>
    api.post<{ handover: Handover }>(`/api/handovers/${id}/complete`, { 
      verificationCode 
    }),
};

// ==================== Notifications Services ====================
export const notificationsService = {
  getAll: () =>
    api.get<{ notifications: Notification[] }>('/api/notifications'),

  markAsRead: (id: string) =>
    api.patch<{ notification: Notification }>(`/api/notifications/${id}/read`, {}),

  markAllAsRead: () =>
    api.post<{ message: string }>('/api/notifications/mark-all-read', {}),

  delete: (id: string) =>
    api.delete<{ message: string }>(`/api/notifications/${id}`),
};

// ==================== Admin Services ====================
export const adminService = {
  getDashboard: () =>
    api.get<{
      stats: {
        totalItems: number;
        totalUsers: number;
        totalMatches: number;
        pendingClaims: number;
        completedHandovers: number;
      };
      recentActivity: Array<{
        type: string;
        message: string;
        timestamp: Date;
      }>;
    }>('/api/admin/dashboard'),

  getAllClaims: () =>
    api.get<{ claims: Claim[] }>('/api/admin/claims'),

  approveClaim: (id: string) =>
    api.post<{ claim: Claim }>(`/api/admin/claims/${id}/approve`, {}),

  rejectClaim: (id: string, reason: string) =>
    api.post<{ claim: Claim }>(`/api/admin/claims/${id}/reject`, { reason }),

  getAuditLogs: (params?: { startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams();
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    
    return api.get<{ logs: any[] }>(`/api/admin/audit?${query}`);
  },
};

// ==================== Demo Services ====================
export const demoService = {
  createDemoData: () =>
    api.post<{ message: string }>('/api/demo/create', {}),

  reset: () =>
    api.post<{ message: string }>('/api/demo/reset', {}),
};
