import { supabase } from '../lib/supabase'

export interface TestResult {
  id?: string
  group_id: string
  student_id: string
  test_date: string
  test_topic: string
  score: number
  max_score: number
  teacher_id: string
  notes?: string
  created_at?: string
}

export interface TestResultWithStudent extends TestResult {
  student_name: string
}

export interface TestSession {
  id: string
  group_id: string
  test_date: string
  test_topic: string
  max_score: number
  created_by: string
  created_at: string
}

export const testResultService = {
  /**
   * Guruh uchun test sessiyalarini olish
   */
  async getGroupTestSessions(groupId: string): Promise<TestSession[]> {
    try {
      const { data, error } = await supabase
        .from('test_results')
        .select('test_date, test_topic, max_score, created_at')
        .eq('group_id', groupId)
        .order('test_date', { ascending: false })

      if (error) {
        console.error('Error fetching test sessions:', error)
        return []
      }

      // Unique sessions by date and topic
      const sessionsMap = new Map<string, TestSession>()
      data?.forEach((item: any) => {
        const key = `${item.test_date}-${item.test_topic}`
        if (!sessionsMap.has(key)) {
          sessionsMap.set(key, {
            id: key,
            group_id: groupId,
            test_date: item.test_date,
            test_topic: item.test_topic,
            max_score: item.max_score,
            created_by: '',
            created_at: item.created_at,
          })
        }
      })

      return Array.from(sessionsMap.values())
    } catch (error) {
      console.error('Error in getGroupTestSessions:', error)
      return []
    }
  },

  /**
   * Test natijalarini guruh va sana bo'yicha olish
   */
  async getTestResultsByDateAndTopic(
    groupId: string,
    testDate: string,
    testTopic: string
  ): Promise<TestResultWithStudent[]> {
    try {
      const { data, error } = await supabase
        .from('test_results')
        .select(`
          *,
          students (full_name)
        `)
        .eq('group_id', groupId)
        .eq('test_date', testDate)
        .eq('test_topic', testTopic)

      if (error) {
        console.error('Error fetching test results:', error)
        return []
      }

      return data?.map((item: any) => ({
        ...item,
        student_name: item.students?.full_name || 'Noma\'lum',
      })) || []
    } catch (error) {
      console.error('Error in getTestResultsByDateAndTopic:', error)
      return []
    }
  },

  /**
   * Yangi test natijalarini saqlash (bulk)
   */
  async saveTestResults(results: TestResult[]): Promise<void> {
    try {
      // Avval mavjud natijalarni o'chiramiz (shu sana va mavzu uchun)
      if (results.length > 0) {
        const { test_date, test_topic, group_id } = results[0]
        
        await supabase
          .from('test_results')
          .delete()
          .eq('group_id', group_id)
          .eq('test_date', test_date)
          .eq('test_topic', test_topic)
      }

      // Yangi natijalarni qo'shamiz
      const { error } = await supabase
        .from('test_results')
        .insert(results)

      if (error) {
        console.error('Error saving test results:', error)
        throw error
      }
    } catch (error) {
      console.error('Error in saveTestResults:', error)
      throw error
    }
  },

  /**
   * Bitta test natijasini yangilash
   */
  async updateTestResult(id: string, score: number, notes?: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('test_results')
        .update({ score, notes })
        .eq('id', id)

      if (error) {
        console.error('Error updating test result:', error)
        throw error
      }
    } catch (error) {
      console.error('Error in updateTestResult:', error)
      throw error
    }
  },

  /**
   * O'quvchining barcha test natijalarini olish
   */
  async getStudentTestResults(studentId: string, groupId?: string): Promise<TestResult[]> {
    try {
      let query = supabase
        .from('test_results')
        .select('*')
        .eq('student_id', studentId)
        .order('test_date', { ascending: false })

      if (groupId) {
        query = query.eq('group_id', groupId)
      }

      const { data, error } = await query

      if (error) {
        console.error('Error fetching student test results:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('Error in getStudentTestResults:', error)
      return []
    }
  },

  /**
   * Test statistikasini olish
   */
  async getTestStats(groupId: string, testDate: string, testTopic: string) {
    try {
      const { data, error } = await supabase
        .from('test_results')
        .select('score, max_score')
        .eq('group_id', groupId)
        .eq('test_date', testDate)
        .eq('test_topic', testTopic)

      if (error || !data?.length) {
        return {
          average: 0,
          highest: 0,
          lowest: 0,
          passRate: 0,
          total: 0,
        }
      }

      const scores = data.map((d: any) => d.score)
      const maxScore = data[0].max_score
      const passingScore = maxScore * 0.6 // 60% is passing

      return {
        average: Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length),
        highest: Math.max(...scores),
        lowest: Math.min(...scores),
        passRate: Math.round((scores.filter((s: number) => s >= passingScore).length / scores.length) * 100),
        total: scores.length,
      }
    } catch (error) {
      console.error('Error in getTestStats:', error)
      return {
        average: 0,
        highest: 0,
        lowest: 0,
        passRate: 0,
        total: 0,
      }
    }
  },
}
