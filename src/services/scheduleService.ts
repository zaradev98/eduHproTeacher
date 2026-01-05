import { supabase } from '../lib/supabase'

export interface Lesson {
  id: string
  time: string
  start_time: string
  end_time: string
  subject: string
  group: string
  group_id: string
  room: string | null
  students: number
  color: 'primary' | 'accent' | 'success' | 'warning'
  day_of_week: number // 0 = Monday, 6 = Sunday
}

export interface ScheduleDay {
  date: Date
  dayOfWeek: number
  lessons: Lesson[]
}

const COLORS: ('primary' | 'accent' | 'success' | 'warning')[] = ['primary', 'accent', 'success', 'warning']

export const scheduleService = {
  /**
   * O'qituvchining haftalik jadvalini olish
   */
  async getWeeklySchedule(teacherId: string, weekStart: Date): Promise<Record<number, Lesson[]>> {
    try {
      // Hafta oxiri
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)

      const { data, error } = await supabase
        .from('lessons')
        .select(`
          id,
          start_time,
          end_time,
          day_of_week,
          room,
          groups (
            id,
            name,
            subject
          )
        `)
        .eq('teacher_id', teacherId)
        .order('start_time')

      if (error) {
        console.error('Error fetching schedule:', error)
        return {}
      }

      // Lessons jadvalidan olish
      if (data && data.length > 0) {
        const schedule: Record<number, Lesson[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }
        
        data.forEach((lesson: any, index: number) => {
          const dayIndex = lesson.day_of_week
          if (dayIndex >= 0 && dayIndex <= 6) {
            schedule[dayIndex].push({
              id: lesson.id,
              time: `${lesson.start_time} - ${lesson.end_time}`,
              start_time: lesson.start_time,
              end_time: lesson.end_time,
              subject: lesson.groups?.subject || 'Fan',
              group: lesson.groups?.name || 'Guruh',
              group_id: lesson.groups?.id || '',
              room: lesson.room,
              students: 0, // Keyinroq olinadi
              color: COLORS[index % COLORS.length],
              day_of_week: dayIndex
            })
          }
        })

        return schedule
      }

      // Agar lessons jadvalidan data kelmasa, groups jadvalidan olamiz
      return await this.getScheduleFromGroups(teacherId)
    } catch (error) {
      console.error('Error in getWeeklySchedule:', error)
      return {}
    }
  },

  /**
   * Groups jadvalidan schedule olish (fallback)
   */
  async getScheduleFromGroups(teacherId: string): Promise<Record<number, Lesson[]>> {
    try {
      const { data: groups, error } = await supabase
        .from('groups')
        .select(`
          id,
          name,
          subject,
          schedule,
          start_time,
          end_time,
          room
        `)
        .eq('teacher_id', teacherId)

      if (error || !groups) {
        console.error('Error fetching groups for schedule:', error)
        return {}
      }

      const schedule: Record<number, Lesson[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }
      const dayMap: Record<string, number> = {
        monday: 0, tuesday: 1, wednesday: 2, thursday: 3, friday: 4, saturday: 5, sunday: 6
      }

      groups.forEach((group: any, groupIndex: number) => {
        if (group.schedule && typeof group.schedule === 'object') {
          Object.keys(group.schedule).forEach((day: string) => {
            const dayIndex = dayMap[day.toLowerCase()]
            if (dayIndex !== undefined) {
              const startTime = group.schedule[day] || group.start_time || '09:00'
              const endTime = group.end_time || '09:45'
              
              schedule[dayIndex].push({
                id: `${group.id}-${day}`,
                time: `${startTime} - ${endTime}`,
                start_time: startTime,
                end_time: endTime,
                subject: group.subject || 'Fan',
                group: group.name,
                group_id: group.id,
                room: group.room,
                students: 0,
                color: COLORS[groupIndex % COLORS.length],
                day_of_week: dayIndex
              })
            }
          })
        }
      })

      // Har bir kun uchun vaqt bo'yicha saralash
      Object.keys(schedule).forEach(day => {
        schedule[parseInt(day)].sort((a, b) => a.start_time.localeCompare(b.start_time))
      })

      return schedule
    } catch (error) {
      console.error('Error in getScheduleFromGroups:', error)
      return {}
    }
  },

  /**
   * Bugungi darslarni olish
   */
  async getTodayLessons(teacherId: string): Promise<Lesson[]> {
    const today = new Date()
    const dayOfWeek = today.getDay() === 0 ? 6 : today.getDay() - 1 // 0 = Monday

    const schedule = await this.getWeeklySchedule(teacherId, today)
    return schedule[dayOfWeek] || []
  }
}
