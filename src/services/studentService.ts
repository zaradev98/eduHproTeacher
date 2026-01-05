import { supabase } from '../lib/supabase'

export interface Student {
  id: string
  name: string
  first_name: string
  last_name: string
  phone: string | null
  group: string
  group_id: string
  attendance: number // foizda
  lastAttendance: 'present' | 'absent' | 'late' | 'unknown'
  avatar: string | null
  debt: number
}

export const studentService = {
  /**
   * O'qituvchining barcha o'quvchilarini olish
   */
  async getTeacherStudents(teacherId: string): Promise<Student[]> {
    try {
      // Avval o'qituvchining guruhlarini olamiz
      const { data: groups, error: groupError } = await supabase
        .from('groups')
        .select('id, name')
        .eq('teacher_id', teacherId)

      if (groupError || !groups || groups.length === 0) {
        console.error('Error fetching groups:', groupError)
        return []
      }

      const groupIds = groups.map(g => g.id)
      const groupMap = new Map(groups.map(g => [g.id, g.name]))

      // Guruhlarning o'quvchilarini olamiz
      const { data: groupStudents, error: gsError } = await supabase
        .from('group_students')
        .select(`
          student_id,
          group_id,
          students (
            id,
            first_name,
            last_name,
            phone,
            avatar_url
          )
        `)
        .in('group_id', groupIds)
        .eq('is_active', true)

      if (gsError || !groupStudents) {
        console.error('Error fetching group students:', gsError)
        return []
      }

      // O'quvchilar ro'yxatini tuzamiz
      const studentsMap = new Map<string, Student>()

      for (const gs of groupStudents as any[]) {
        if (!gs.students) continue

        const student = gs.students
        const studentId = student.id

        if (!studentsMap.has(studentId)) {
          // Davomat foizini hisoblaymiz
          const attendancePercent = await this.getStudentAttendancePercent(studentId)
          const lastAttendance = await this.getLastAttendanceStatus(studentId)
          const debt = await this.getStudentDebt(studentId)

          studentsMap.set(studentId, {
            id: studentId,
            name: `${student.last_name || ''} ${student.first_name || ''}`.trim(),
            first_name: student.first_name || '',
            last_name: student.last_name || '',
            phone: student.phone,
            group: groupMap.get(gs.group_id) || '',
            group_id: gs.group_id,
            attendance: attendancePercent,
            lastAttendance: lastAttendance,
            avatar: student.avatar_url,
            debt: debt
          })
        }
      }

      return Array.from(studentsMap.values()).sort((a, b) => a.name.localeCompare(b.name))
    } catch (error) {
      console.error('Error in getTeacherStudents:', error)
      return []
    }
  },

  /**
   * O'quvchining davomat foizini olish (oxirgi 30 kun)
   */
  async getStudentAttendancePercent(studentId: string): Promise<number> {
    try {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const { data, error } = await supabase
        .from('attendance')
        .select('status')
        .eq('student_id', studentId)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])

      if (error || !data || data.length === 0) {
        return 0
      }

      const presentCount = data.filter(a => a.status === 'present' || a.status === 'late').length
      return Math.round((presentCount / data.length) * 100)
    } catch (error) {
      console.error('Error getting attendance percent:', error)
      return 0
    }
  },

  /**
   * O'quvchining oxirgi davomat holatini olish
   */
  async getLastAttendanceStatus(studentId: string): Promise<'present' | 'absent' | 'late' | 'unknown'> {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('status')
        .eq('student_id', studentId)
        .order('date', { ascending: false })
        .limit(1)
        .single()

      if (error || !data) {
        return 'unknown'
      }

      return data.status as 'present' | 'absent' | 'late' | 'unknown'
    } catch (error) {
      return 'unknown'
    }
  },

  /**
   * O'quvchining qarzini olish
   */
  async getStudentDebt(studentId: string): Promise<number> {
    try {
      const { data, error } = await supabase
        .from('student_payments')
        .select('amount, paid_amount')
        .eq('student_id', studentId)
        .eq('status', 'pending')

      if (error || !data) {
        return 0
      }

      return data.reduce((total, p) => total + (p.amount - (p.paid_amount || 0)), 0)
    } catch (error) {
      console.error('Error getting student debt:', error)
      return 0
    }
  },

  /**
   * O'quvchilarni qidirish
   */
  async searchStudents(teacherId: string, query: string): Promise<Student[]> {
    const students = await this.getTeacherStudents(teacherId)
    const lowerQuery = query.toLowerCase()
    
    return students.filter(s => 
      s.name.toLowerCase().includes(lowerQuery) ||
      s.group.toLowerCase().includes(lowerQuery)
    )
  }
}
