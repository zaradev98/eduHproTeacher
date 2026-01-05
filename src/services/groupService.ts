import { supabase } from '../lib/supabase'

export interface Group {
  id: string
  name: string
  subject: string
  schedule: Record<string, string>
  start_time: string
  end_time: string
  room: string | null
  students_count: number
  created_at: string
}

export interface TeacherGroup {
  group_id: string
  group: Group
}

export const groupService = {
  /**
   * O'qituvchining guruhlarini olish
   */
  async getTeacherGroups(teacherId: string): Promise<Group[]> {
    try {
      // Avval teacher_groups jadvalidan olishga harakat qilamiz
      const { data: teacherGroups, error: tgError } = await supabase
        .from('teacher_groups')
        .select(`
          group_id,
          groups (
            id,
            name,
            subject,
            schedule,
            start_time,
            end_time,
            room
          )
        `)
        .eq('teacher_id', teacherId)

      if (!tgError && teacherGroups && teacherGroups.length > 0) {
        return teacherGroups.map((tg: any) => ({
          ...tg.groups,
          students_count: 0 // Keyinroq yangilanadi
        }))
      }

      // Agar teacher_groups bo'lmasa, groups.teacher_id orqali olamiz
      const { data: groups, error: gError } = await supabase
        .from('groups')
        .select('*')
        .eq('teacher_id', teacherId)

      if (gError) {
        console.error('Error fetching groups:', gError)
        return []
      }

      return groups || []
    } catch (error) {
      console.error('Error in getTeacherGroups:', error)
      return []
    }
  },

  /**
   * Guruhning o'quvchilar sonini olish
   */
  async getGroupStudentsCount(groupId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('group_students')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId)
        .eq('is_active', true)

      if (error) {
        console.error('Error counting students:', error)
        return 0
      }

      return count || 0
    } catch (error) {
      console.error('Error in getGroupStudentsCount:', error)
      return 0
    }
  },

  /**
   * Guruhning o'quvchilarini olish
   */
  async getGroupStudents(groupId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('group_students')
        .select(`
          student_id,
          joined_date,
          students (
            id,
            full_name,
            phone,
            parent_phone
          )
        `)
        .eq('group_id', groupId)
        .eq('is_active', true)
        .order('joined_date', { ascending: true })

      if (error) {
        console.error('Error fetching group students:', error)
        return []
      }

      return data?.map((item: any) => ({
        id: item.student_id,
        ...item.students,
        joined_date: item.joined_date,
      })) || []
    } catch (error) {
      console.error('Error in getGroupStudents:', error)
      return []
    }
  },

  /**
   * Bitta guruhni olish
   */
  async getGroup(groupId: string): Promise<Group | null> {
    try {
      const { data, error } = await supabase
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single()

      if (error) {
        console.error('Error fetching group:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in getGroup:', error)
      return null
    }
  },
}
