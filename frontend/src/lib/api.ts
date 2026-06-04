/* ============================================
   CareerPilot — API Client
   ============================================ */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  const session = localStorage.getItem('careerpilot_session');
  if (!session) return null;
  try {
    return JSON.parse(session).access_token;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Don't set Content-Type for FormData (browser sets it with boundary)
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(error.detail || `Request failed: ${res.status}`);
  }

  return res.json();
}

// ---- Auth ----
export const api = {
  auth: {
    signup: (data: { email: string; password: string; full_name: string }) =>
      request('/auth/signup', { method: 'POST', body: JSON.stringify(data) }),

    login: (data: { email: string; password: string }) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),

    me: () => request('/auth/me'),
  },

  // ---- CV ----
  cv: {
    upload: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request('/cv/upload', { method: 'POST', body: formData });
    },

    getProfile: () => request('/cv/profile'),

    getStatus: () => request<{ status: string; filename?: string }>('/cv/status'),

    updateSection: (id: string, data: { content: string; metadata?: Record<string, unknown> }) =>
      request(`/cv/sections/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  },

  // ---- Jobs ----
  jobs: {
    search: (data: { query: string; location?: string; count?: number }) =>
      request<{ jobs: import('@/types').JobCard[] }>('/jobs/search', {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    getSaved: (status?: string) => {
      const params = status ? `?status=${status}` : '';
      return request<{ jobs: import('@/types').SavedJob[] }>(`/jobs/saved${params}`);
    },

    save: (data: Partial<import('@/types').SavedJob>) =>
      request('/jobs/save', { method: 'POST', body: JSON.stringify(data) }),

    update: (id: string, data: { status?: string; notes?: string }) =>
      request(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

    delete: (id: string) =>
      request(`/jobs/${id}`, { method: 'DELETE' }),

    computeFitScore: (id: string, description: string) =>
      request<import('@/types').FitScore>(`/jobs/${id}/fit-score`, {
        method: 'POST',
        body: JSON.stringify({ description }),
      }),
  },

  // ---- Chat ----
  chat: {
    getSessions: () =>
      request<{ sessions: import('@/types').ChatSession[] }>('/chat/sessions'),

    createSession: (title?: string) =>
      request<{ session: import('@/types').ChatSession }>('/chat/sessions', {
        method: 'POST',
        body: JSON.stringify({ title }),
      }),

    getMessages: (sessionId: string) =>
      request<{ messages: import('@/types').ChatMessage[] }>(
        `/chat/sessions/${sessionId}/messages`
      ),

    sendMessage: async function* (sessionId: string, content: string, jobContext?: string) {
      const token = getToken();
      const res = await fetch(`${API_BASE}/chat/sessions/${sessionId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ content, job_context: jobContext }),
      });

      if (!res.ok) throw new Error('Failed to send message');

      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') return;
            yield data;
          }
        }
      }
    },

    deleteSession: (id: string) =>
      request(`/chat/sessions/${id}`, { method: 'DELETE' }),
  },

  // ---- Tracker ----
  tracker: {
    // Todos
    getTodos: (completed?: boolean) => {
      const params = completed !== undefined ? `?completed=${completed}` : '';
      return request<{ todos: import('@/types').Todo[] }>(`/tracker/todos${params}`);
    },
    createTodo: (data: { text: string; due_date?: string; priority?: string; linked_job_id?: string }) =>
      request<{ todo: import('@/types').Todo }>('/tracker/todos', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    updateTodo: (id: string, data: { text?: string; completed?: boolean; priority?: string }) =>
      request(`/tracker/todos/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteTodo: (id: string) =>
      request(`/tracker/todos/${id}`, { method: 'DELETE' }),

    // Goals
    getGoals: () => request<{ goals: import('@/types').Goal[] }>('/tracker/goals'),
    createGoal: (data: { title: string; target_value?: number; deadline?: string; category?: string }) =>
      request('/tracker/goals', { method: 'POST', body: JSON.stringify(data) }),
    updateGoal: (id: string, data: { current_value?: number; title?: string }) =>
      request(`/tracker/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteGoal: (id: string) =>
      request(`/tracker/goals/${id}`, { method: 'DELETE' }),

    // Calendar Events
    getEvents: (start?: string, end?: string) => {
      const params = new URLSearchParams();
      if (start) params.set('start', start);
      if (end) params.set('end', end);
      const q = params.toString();
      return request<{ events: import('@/types').CalendarEvent[] }>(`/tracker/events${q ? `?${q}` : ''}`);
    },
    createEvent: (data: {
      title: string;
      event_date: string;
      event_type?: string;
      description?: string;
      linked_job_id?: string;
    }) => request('/tracker/events', { method: 'POST', body: JSON.stringify(data) }),
    updateEvent: (id: string, data: Record<string, unknown>) =>
      request(`/tracker/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteEvent: (id: string) =>
      request(`/tracker/events/${id}`, { method: 'DELETE' }),

    // Progress
    getProgress: () => request<import('@/types').ProgressStats>('/tracker/progress'),
  },
};
