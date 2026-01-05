import { supabase } from '../lib/supabase'

export interface AttendanceJournalData {
  student_id: string
  student_name: string
  student_phone: string | null
  attendance_data: Record<string, 'present' | 'absent' | 'late' | 'excused' | 'not_marked'>
}

export interface LessonDate {
  lesson_date: string
  day_of_week: string
}

export interface AttendanceStats {
  total_lessons: number
  total_present: number
  total_absent: number
  total_late: number
  total_excused: number
  attendance_rate: number
}

export interface BulkAttendanceRecord {
  student_id: string
  status: 'present' | 'absent' | 'late' | 'excused'
}

export interface QRScanResult {
  success: boolean
  studentName?: string
  status?: 'present' | 'late'
  message: string
  isLate?: boolean
  minutesLate?: number
}

// Hafta kunlari
const DAYS_OF_WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/**
 * Davomat jurnali servisi
 */
export const attendanceService = {
  /**
   * Guruh uchun dars kunlarini olish
   */
  async getLessonDates(
    groupId: string,
    startDate: string,
    endDate: string
  ): Promise<LessonDate[]> {
    try {
      const { data, error } = await supabase.rpc('get_lesson_dates', {
        p_group_id: groupId,
        p_start_date: startDate,
        p_end_date: endDate,
      })

      if (!error && data) {
        return data
      }

      return await this.getLessonDatesFallback(groupId, startDate, endDate)
    } catch (error) {
      console.error('Error getting lesson dates:', error)
      return await this.getLessonDatesFallback(groupId, startDate, endDate)
    }
  },

  async getLessonDatesFallback(
    groupId: string,
    startDate: string,
    endDate: string
  ): Promise<LessonDate[]> {
    try {
      const { data: group, error } = await supabase
        .from('groups')
        .select('schedule')
        .eq('id', groupId)
        .single()

      if (error || !group?.schedule) {
        return []
      }

      const schedule = group.schedule as Record<string, string>
      const scheduleDays = Object.keys(schedule).map(day => day.toLowerCase())
      
      const lessonDates: LessonDate[] = []
      const start = new Date(startDate)
      const end = new Date(endDate)

      for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
        const dayOfWeek = DAYS_OF_WEEK[date.getDay()]
        if (scheduleDays.includes(dayOfWeek)) {
          lessonDates.push({
            lesson_date: date.toISOString().split('T')[0],
            day_of_week: dayOfWeek,
          })
        }
      }

      return lessonDates
    } catch (error) {
      console.error('Error in getLessonDatesFallback:', error)
      return []
    }
  },

  /**
   * Guruh uchun oylik davomat jurnalini olish
   */
  async getGroupAttendanceJournal(
    groupId: string,
    month: string
  ): Promise<AttendanceJournalData[]> {
    try {
      const { data, error } = await supabase.rpc('get_group_attendance_journal', {
        p_group_id: groupId,
        p_month: month,
      })

      if (!error && data) {
        return data
      }

      return await this.getGroupAttendanceJournalFallback(groupId, month)
    } catch (error) {
      console.error('Error getting attendance journal:', error)
      return await this.getGroupAttendanceJournalFallback(groupId, month)
    }
  },

  async getGroupAttendanceJournalFallback(
    groupId: string,
    month: string
  ): Promise<AttendanceJournalData[]> {
    try {
      const startDate = new Date(month)
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0)
      const startDateStr = startDate.toISOString().split('T')[0]
      const endDateStr = endDate.toISOString().split('T')[0]

      const { data: groupStudents, error: studentsError } = await supabase
        .from('group_students')
        .select(`
          student_id,
          students (id, full_name, phone)
        `)
        .eq('group_id', groupId)
        .eq('is_active', true)

      if (studentsError || !groupStudents) {
        return []
      }

      const { data: attendanceData, error: attendanceError } = await supabase
        .from('attendance')
        .select('*')
        .eq('group_id', groupId)
        .gte('lesson_date', startDateStr)
        .lte('lesson_date', endDateStr)

      if (attendanceError) {
        console.error('Error fetching attendance:', attendanceError)
      }

      const journal: AttendanceJournalData[] = groupStudents.map((gs: any) => {
        const student = gs.students
        const attendanceMap: Record<string, 'present' | 'absent' | 'late' | 'excused' | 'not_marked'> = {}

        const studentAttendance = (attendanceData || []).filter(
          (a: any) => a.student_id === gs.student_id
        )

        studentAttendance.forEach((a: any) => {
          attendanceMap[a.lesson_date] = a.status as any
        })

        return {
          student_id: gs.student_id,
          student_name: student?.full_name || 'Noma\'lum',
          student_phone: student?.phone || null,
          attendance_data: attendanceMap,
        }
      })

      return journal
    } catch (error) {
      console.error('Error in getGroupAttendanceJournalFallback:', error)
      return []
    }
  },

  /**
   * Guruh davomat statistikasini olish
   */
  async getGroupAttendanceStats(
    groupId: string,
    startDate: string,
    endDate: string
  ): Promise<AttendanceStats> {
    try {
      const { data, error } = await supabase.rpc('get_group_attendance_stats', {
        p_group_id: groupId,
        p_start_date: startDate,
        p_end_date: endDate,
      })

      if (!error && data?.[0]) {
        return data[0]
      }

      return await this.getGroupAttendanceStatsFallback(groupId, startDate, endDate)
    } catch (error) {
      console.error('Error getting attendance stats:', error)
      return await this.getGroupAttendanceStatsFallback(groupId, startDate, endDate)
    }
  },

  async getGroupAttendanceStatsFallback(
    groupId: string,
    startDate: string,
    endDate: string
  ): Promise<AttendanceStats> {
    try {
      const lessonDates = await this.getLessonDates(groupId, startDate, endDate)
      
      const { data: attendanceData, error } = await supabase
        .from('attendance')
        .select('status')
        .eq('group_id', groupId)
        .gte('lesson_date', startDate)
        .lte('lesson_date', endDate)

      if (error) {
        console.error('Error fetching attendance for stats:', error)
      }

      const records = attendanceData || []
      const total_present = records.filter((a: any) => a.status === 'present').length
      const total_absent = records.filter((a: any) => a.status === 'absent').length
      const total_late = records.filter((a: any) => a.status === 'late').length
      const total_excused = records.filter((a: any) => a.status === 'excused').length
      const total_records = total_present + total_absent + total_late + total_excused

      return {
        total_lessons: lessonDates.length,
        total_present,
        total_absent,
        total_late,
        total_excused,
        attendance_rate: total_records > 0 
          ? Math.round(((total_present + total_late) / total_records) * 100) 
          : 0,
      }
    } catch (error) {
      console.error('Error in getGroupAttendanceStatsFallback:', error)
      return {
        total_lessons: 0,
        total_present: 0,
        total_absent: 0,
        total_late: 0,
        total_excused: 0,
        attendance_rate: 0,
      }
    }
  },

  /**
   * Bitta o'quvchining davomatini belgilash
   */
  async markSingleAttendance(
    studentId: string,
    groupId: string,
    lessonDate: string,
    status: 'present' | 'absent' | 'late' | 'excused',
    markedBy: string
  ): Promise<void> {
    const { error } = await supabase
      .from('attendance')
      .upsert({
        student_id: studentId,
        group_id: groupId,
        lesson_date: lessonDate,
        status,
        marked_by: markedBy,
        marked_at: new Date().toISOString(),
      }, {
        onConflict: 'student_id,group_id,lesson_date'
      })

    if (error) {
      console.error('Error marking attendance:', error)
      throw error
    }
  },

  /**
   * Bulk davomat belgilash
   */
  async markBulkAttendance(
    groupId: string,
    lessonDate: string,
    attendanceRecords: BulkAttendanceRecord[],
    markedBy: string
  ): Promise<void> {
    const records = attendanceRecords.map(record => ({
      student_id: record.student_id,
      group_id: groupId,
      lesson_date: lessonDate,
      status: record.status,
      marked_by: markedBy,
      marked_at: new Date().toISOString(),
    }))

    const { error } = await supabase
      .from('attendance')
      .upsert(records, {
        onConflict: 'student_id,group_id,lesson_date'
      })

    if (error) {
      console.error('Error marking bulk attendance:', error)
      throw error
    }
  },

  // Status helpers
  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      present: '✓',
      absent: '✗',
      late: '◔',
      excused: 'S',
      not_marked: '—',
    }
    return labels[status] || '—'
  },

  getStatusFullLabel(status: string): string {
    const labels: Record<string, string> = {
      present: 'Keldi',
      absent: 'Kelmadi',
      late: 'Kechikdi',
      excused: 'Sababli',
      not_marked: 'Belgilanmagan',
    }
    return labels[status] || 'Belgilanmagan'
  },

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      present: 'bg-success-500/20 text-success-400 border-success-500/30',
      absent: 'bg-danger-500/20 text-danger-400 border-danger-500/30',
      late: 'bg-warning-500/20 text-warning-400 border-warning-500/30',
      excused: 'bg-primary-500/20 text-primary-400 border-primary-500/30',
      not_marked: 'bg-dark-700/50 text-dark-400 border-dark-600/50',
    }
    return colors[status] || colors.not_marked
  },

  /**
   * QR kod orqali davomat belgilash
   * @param qrCode - O'quvchining QR kodi (students.qr_code)
   * @param groupId - Guruh ID
   * @param markedBy - O'qituvchi ID
   */
  async markAttendanceByQR(
    qrCode: string,
    groupId: string,
    markedBy: string
  ): Promise<QRScanResult> {
    try {
      // 1. QR kod bo'yicha o'quvchini topish
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, full_name, status')
        .eq('qr_code', qrCode)
        .single()

      if (studentError || !student) {
        return { 
          success: false, 
          message: 'O\'quvchi topilmadi. QR kod noto\'g\'ri.' 
        }
      }

      if (student.status !== 'active') {
        return { 
          success: false, 
          message: `O'quvchi faol emas (${student.full_name})` 
        }
      }

      // 2. O'quvchi shu guruhda bormi tekshirish
      const { data: groupStudent, error: gsError } = await supabase
        .from('group_students')
        .select('id, is_active')
        .eq('student_id', student.id)
        .eq('group_id', groupId)
        .single()

      if (gsError || !groupStudent) {
        return { 
          success: false, 
          message: `${student.full_name} bu guruhda emas` 
        }
      }

      if (!groupStudent.is_active) {
        return { 
          success: false, 
          message: `${student.full_name} bu guruhdan chiqarilgan` 
        }
      }

      // 3. Guruh jadvalini olish (dars vaqti)
      const { data: group, error: groupError } = await supabase
        .from('groups')
        .select('schedule')
        .eq('id', groupId)
        .single()

      if (groupError || !group) {
        return { 
          success: false, 
          message: 'Guruh topilmadi' 
        }
      }

      // 4. Bugungi kun va dars vaqtini aniqlash
      const now = new Date()
      const today = now.toISOString().split('T')[0]
      const currentDayOfWeek = DAYS_OF_WEEK[now.getDay()]
      
      const schedule = group.schedule as Record<string, string> | null
      let lessonTime: string | null = null
      let status: 'present' | 'late' = 'present'
      let minutesLate = 0

      if (schedule && schedule[currentDayOfWeek]) {
        // Dars vaqti formatida: "09:00" yoki "09:00-10:30"
        lessonTime = schedule[currentDayOfWeek].split('-')[0].trim()
        
        // Kechikish hisobi
        const [lessonHour, lessonMinute] = lessonTime.split(':').map(Number)
        const lessonStartTime = new Date(now)
        lessonStartTime.setHours(lessonHour, lessonMinute, 0, 0)
        
        const diffMs = now.getTime() - lessonStartTime.getTime()
        minutesLate = Math.floor(diffMs / (1000 * 60))
        
        // 15 daqiqadan oshsa - kech qoldi
        if (minutesLate > 15) {
          status = 'late'
        }
      }

      // 5. Davomatni yozish
      const { error: attendanceError } = await supabase
        .from('attendance')
        .upsert({
          student_id: student.id,
          group_id: groupId,
          lesson_date: today,
          lesson_time: lessonTime || now.toTimeString().substring(0, 5),
          status,
          scanned_at: now.toISOString(),
          scanned_by: markedBy,
        }, {
          onConflict: 'student_id,group_id,lesson_date'
        })

      if (attendanceError) {
        console.error('Attendance insert error:', attendanceError)
        return { 
          success: false, 
          message: 'Davomatni yozishda xatolik' 
        }
      }

      return {
        success: true,
        studentName: student.full_name,
        status,
        isLate: status === 'late',
        minutesLate: minutesLate > 0 ? minutesLate : undefined,
        message: status === 'late' 
          ? `${student.full_name} - Kech qoldi (${minutesLate} daqiqa)`
          : `${student.full_name} - Keldi ✓`
      }
    } catch (error) {
      console.error('QR scan error:', error)
      return { 
        success: false, 
        message: 'Tizim xatosi. Qayta urinib ko\'ring.' 
      }
    }
  },
}
