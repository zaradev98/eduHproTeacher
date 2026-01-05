import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authService, type AuthUser, type LoginCredentials } from '../services/authService'

interface AuthState {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null
  login: (credentials: LoginCredentials) => Promise<boolean>
  validateSession: () => Promise<void>
  setLoading: (loading: boolean) => void
  logout: () => void
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      login: async (credentials: LoginCredentials) => {
        set({ isLoading: true, error: null })
        
        const result = await authService.login(credentials)
        
        if (result.success && result.user) {
          set({ 
            user: result.user, 
            isAuthenticated: true,
            isLoading: false,
            error: null
          })
          return true
        } else {
          set({ 
            user: null,
            isAuthenticated: false,
            isLoading: false,
            error: result.error || 'Login xatosi'
          })
          return false
        }
      },

      validateSession: async () => {
        const { user } = get()
        
        if (!user?.id) {
          set({ isLoading: false, isAuthenticated: false })
          return
        }

        set({ isLoading: true })
        
        const validUser = await authService.validateSession(user.id)
        
        if (validUser) {
          set({ 
            user: validUser, 
            isAuthenticated: true,
            isLoading: false 
          })
        } else {
          set({ 
            user: null, 
            isAuthenticated: false,
            isLoading: false 
          })
        }
      },

      setLoading: (isLoading) => set({ isLoading }),
      
      logout: () => {
        authService.logout()
        set({ 
          user: null, 
          isAuthenticated: false,
          isLoading: false,
          error: null
        })
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'teacher-auth',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
)
