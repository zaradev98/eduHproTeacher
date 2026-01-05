import { supabase } from '../lib/supabase'

export interface AuthUser {
  id: string
  user_id: string
  full_name: string
  phone: string | null
  email: string | null
  subject: string | null
  tenant_id: string | null
  branch_id: string | null
  status: string
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface LoginResult {
  success: boolean
  user?: AuthUser
  error?: string
}

/**
 * O'qituvchi autentifikatsiya servisi
 */
export const authService = {
  /**
   * Username va parol orqali login
   */
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    try {
      const { username, password } = credentials

      // 1. Userni topish
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id, username, password_hash, full_name, phone, email, tenant_id, is_active')
        .eq('username', username)
        .single()

      if (userError || !userData) {
        return { success: false, error: 'Foydalanuvchi topilmadi' }
      }

      if (!userData.is_active) {
        return { success: false, error: 'Akkount faol emas' }
      }

      // 2. Parolni tekshirish (verify_password RPC yoki oddiy tekshirish)
      // Supabase'da verify_password funksiyasi mavjud
      const { data: isValid, error: verifyError } = await supabase.rpc('verify_password', {
        p_stored_hash: userData.password_hash,
        p_password: password
      })

      if (verifyError) {
        // Agar RPC ishlamasa, oddiy tekshirish (temp_password yoki to'g'ridan-to'g'ri)
        const { data: tempCheck } = await supabase
          .from('users')
          .select('id')
          .eq('username', username)
          .eq('temp_password', password)
          .single()

        if (!tempCheck) {
          return { success: false, error: 'Noto\'g\'ri parol' }
        }
      } else if (!isValid) {
        return { success: false, error: 'Noto\'g\'ri parol' }
      }

      // 3. User role tekshirish - teacher bo'lishi kerak
      const { data: userRoles, error: roleError } = await supabase
        .from('user_roles')
        .select(`
          role_id,
          roles (name)
        `)
        .eq('user_id', userData.id)
        .eq('is_active', true)

      if (roleError || !userRoles || userRoles.length === 0) {
        return { success: false, error: 'Rol topilmadi' }
      }

      const isTeacher = userRoles.some((ur: any) => ur.roles?.name === 'teacher')
      if (!isTeacher) {
        return { success: false, error: 'Bu ilova faqat o\'qituvchilar uchun' }
      }

      // 4. Teacher ma'lumotlarini olish
      const { data: teacherData, error: teacherError } = await supabase
        .from('teachers')
        .select('*')
        .eq('user_id', userData.id)
        .single()

      if (teacherError || !teacherData) {
        return { success: false, error: 'O\'qituvchi ma\'lumotlari topilmadi' }
      }

      const user: AuthUser = {
        id: teacherData.id,
        user_id: userData.id,
        full_name: teacherData.full_name || userData.full_name,
        phone: teacherData.phone || userData.phone,
        email: teacherData.email || userData.email,
        subject: teacherData.subject,
        tenant_id: teacherData.tenant_id || userData.tenant_id,
        branch_id: null, // teacher_branch_access dan olinadi keyinroq
        status: teacherData.status,
      }

      return { success: true, user }
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, error: 'Tizim xatosi. Qayta urinib ko\'ring.' }
    }
  },

  /**
   * Joriy sessiyani tekshirish (localStorage dan)
   */
  async validateSession(userId: string): Promise<AuthUser | null> {
    try {
      const { data: teacherData, error } = await supabase
        .from('teachers')
        .select(`
          *,
          users!teachers_user_id_fkey (
            id,
            username,
            full_name,
            email,
            phone,
            tenant_id,
            is_active
          )
        `)
        .eq('id', userId)
        .single()

      if (error || !teacherData) {
        return null
      }

      const userData = teacherData.users as any

      if (!userData?.is_active) {
        return null
      }

      return {
        id: teacherData.id,
        user_id: userData.id,
        full_name: teacherData.full_name || userData.full_name,
        phone: teacherData.phone || userData.phone,
        email: teacherData.email || userData.email,
        subject: teacherData.subject,
        tenant_id: teacherData.tenant_id || userData.tenant_id,
        branch_id: null,
        status: teacherData.status,
      }
    } catch (error) {
      console.error('Session validation error:', error)
      return null
    }
  },

  /**
   * Logout
   */
  logout(): void {
    localStorage.removeItem('teacher-auth')
  }
}
