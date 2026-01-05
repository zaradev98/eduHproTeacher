import { supabase } from '../lib/supabase'

export interface SalaryCurrent {
  month: string
  totalStudents: number
  perStudent: number
  baseAmount: number
  kpiBonus: number
  kpiPercent: number
  newStudentBonus: number
  newStudents: number
  penalty: number
  total: number
  paidAmount: number
  nextPaymentDate: string
}

export interface SalaryHistory {
  month: string
  total: number
  paid: boolean
  date: string
}

export interface KPIDetail {
  name: string
  score: number
  maxScore: number
  icon: string
}

export interface SalaryData {
  current: SalaryCurrent
  history: SalaryHistory[]
  kpiDetails: KPIDetail[]
}

export const salaryService = {
  /**
   * O'qituvchining oylik ma'lumotlarini olish
   */
  async getTeacherSalary(teacherId: string): Promise<SalaryData | null> {
    try {
      const currentMonth = new Date().toISOString().slice(0, 7) // YYYY-MM

      // Oylik ma'lumotlarini olish
      const { data: salaryData, error: salaryError } = await supabase
        .from('teacher_salaries')
        .select('*')
        .eq('teacher_id', teacherId)
        .eq('month', currentMonth)
        .single()

      // Agar bu oylik ma'lumot bo'lmasa, hisoblaymiz
      if (salaryError || !salaryData) {
        return await this.calculateSalary(teacherId)
      }

      // Tarix
      const history = await this.getSalaryHistory(teacherId)

      // KPI detallari
      const kpiDetails = await this.getKPIDetails(teacherId)

      return {
        current: {
          month: this.formatMonthName(currentMonth),
          totalStudents: salaryData.total_students || 0,
          perStudent: salaryData.per_student || 0,
          baseAmount: salaryData.base_amount || 0,
          kpiBonus: salaryData.kpi_bonus || 0,
          kpiPercent: salaryData.kpi_percent || 0,
          newStudentBonus: salaryData.new_student_bonus || 0,
          newStudents: salaryData.new_students || 0,
          penalty: salaryData.penalty || 0,
          total: salaryData.total_amount || 0,
          paidAmount: salaryData.paid_amount || 0,
          nextPaymentDate: salaryData.payment_date || this.getNextPaymentDate()
        },
        history,
        kpiDetails
      }
    } catch (error) {
      console.error('Error in getTeacherSalary:', error)
      return await this.calculateSalary(teacherId)
    }
  },

  /**
   * Oylikni hisoblash (agar jadvalda bo'lmasa)
   */
  async calculateSalary(teacherId: string): Promise<SalaryData> {
    try {
      // O'qituvchining guruhlarini va o'quvchilar sonini olamiz
      const { data: groups, error } = await supabase
        .from('groups')
        .select('id')
        .eq('teacher_id', teacherId)

      let totalStudents = 0
      if (!error && groups) {
        for (const group of groups) {
          const { count } = await supabase
            .from('group_students')
            .select('*', { count: 'exact', head: true })
            .eq('group_id', group.id)
            .eq('is_active', true)
          
          totalStudents += count || 0
        }
      }

      // O'qituvchi ma'lumotlarini olish
      const { data: teacher } = await supabase
        .from('employees')
        .select('salary_per_student, base_salary')
        .eq('id', teacherId)
        .single()

      const perStudent = teacher?.salary_per_student || 300000
      const baseAmount = totalStudents * perStudent
      
      // KPI hisoblash
      const kpiPercent = await this.calculateKPI(teacherId)
      const kpiBonus = Math.round(baseAmount * (kpiPercent / 100) * 0.1) // 10% max bonus

      // Yangi o'quvchilar (oxirgi 30 kunda qo'shilgan)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      
      let newStudents = 0
      if (groups) {
        const { count } = await supabase
          .from('group_students')
          .select('*', { count: 'exact', head: true })
          .in('group_id', groups.map(g => g.id))
          .gte('joined_date', thirtyDaysAgo.toISOString().split('T')[0])

        newStudents = count || 0
      }
      const newStudentBonus = newStudents * 100000 // 100,000 per new student

      const total = baseAmount + kpiBonus + newStudentBonus

      return {
        current: {
          month: this.formatMonthName(new Date().toISOString().slice(0, 7)),
          totalStudents,
          perStudent,
          baseAmount,
          kpiBonus,
          kpiPercent,
          newStudentBonus,
          newStudents,
          penalty: 0,
          total,
          paidAmount: 0,
          nextPaymentDate: this.getNextPaymentDate()
        },
        history: await this.getSalaryHistory(teacherId),
        kpiDetails: await this.getKPIDetails(teacherId)
      }
    } catch (error) {
      console.error('Error calculating salary:', error)
      return this.getEmptySalary()
    }
  },

  /**
   * KPI foizini hisoblash
   */
  async calculateKPI(teacherId: string): Promise<number> {
    try {
      // Davomat nazorati (oxirgi 30 kun)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const { data: attendance, error: attError } = await supabase
        .from('attendance')
        .select('status')
        .eq('marked_by', teacherId)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])

      let attendanceScore = 0
      if (!attError && attendance && attendance.length > 0) {
        const markedCount = attendance.length
        // Har 10 ta belgilangan davomat uchun 1 ball
        attendanceScore = Math.min(100, markedCount * 2)
      }

      // Test natijalari
      const { data: tests, error: testError } = await supabase
        .from('test_results')
        .select('score, max_score')
        .eq('teacher_id', teacherId)
        .gte('test_date', thirtyDaysAgo.toISOString().split('T')[0])

      let testScore = 0
      if (!testError && tests && tests.length > 0) {
        const avgPercent = tests.reduce((sum, t) => sum + (t.score / t.max_score * 100), 0) / tests.length
        testScore = Math.round(avgPercent)
      }

      // Umumiy KPI
      return Math.round((attendanceScore + testScore) / 2)
    } catch (error) {
      console.error('Error calculating KPI:', error)
      return 0
    }
  },

  /**
   * Oylik tarixini olish
   */
  async getSalaryHistory(teacherId: string): Promise<SalaryHistory[]> {
    try {
      const { data, error } = await supabase
        .from('teacher_salaries')
        .select('month, total_amount, paid_amount, payment_date')
        .eq('teacher_id', teacherId)
        .order('month', { ascending: false })
        .limit(6)

      if (error || !data) {
        return []
      }

      return data.map(s => ({
        month: this.formatMonthName(s.month),
        total: s.total_amount || 0,
        paid: (s.paid_amount || 0) >= (s.total_amount || 0),
        date: s.payment_date || ''
      }))
    } catch (error) {
      console.error('Error getting salary history:', error)
      return []
    }
  },

  /**
   * KPI detallarini olish
   */
  async getKPIDetails(teacherId: string): Promise<KPIDetail[]> {
    try {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      // Davomat nazorati
      const { count: attendanceCount } = await supabase
        .from('attendance')
        .select('*', { count: 'exact', head: true })
        .eq('marked_by', teacherId)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0])

      const attendanceScore = Math.min(100, (attendanceCount || 0) * 2)

      // O'quvchi saqlash (churn rate)
      const { data: groups } = await supabase
        .from('groups')
        .select('id')
        .eq('teacher_id', teacherId)

      let retentionScore = 100
      if (groups && groups.length > 0) {
        const { count: leftCount } = await supabase
          .from('group_students')
          .select('*', { count: 'exact', head: true })
          .in('group_id', groups.map(g => g.id))
          .eq('is_active', false)
          .gte('left_date', thirtyDaysAgo.toISOString().split('T')[0])

        const { count: totalCount } = await supabase
          .from('group_students')
          .select('*', { count: 'exact', head: true })
          .in('group_id', groups.map(g => g.id))

        if (totalCount && totalCount > 0) {
          retentionScore = Math.round(100 - ((leftCount || 0) / totalCount * 100))
        }
      }

      // Test natijalari
      const { data: tests } = await supabase
        .from('test_results')
        .select('score, max_score')
        .eq('teacher_id', teacherId)
        .gte('test_date', thirtyDaysAgo.toISOString().split('T')[0])

      let testScore = 0
      if (tests && tests.length > 0) {
        const avgPercent = tests.reduce((sum, t) => sum + (t.score / t.max_score * 100), 0) / tests.length
        testScore = Math.round(avgPercent)
      }

      return [
        { name: "Davomat nazorati", score: attendanceScore, maxScore: 100, icon: 'CheckCircle' },
        { name: "O'quvchi saqlash", score: retentionScore, maxScore: 100, icon: 'Users' },
        { name: "Test natijalari", score: testScore, maxScore: 100, icon: 'Target' },
        { name: "Faollik", score: Math.round((attendanceScore + retentionScore + testScore) / 3), maxScore: 100, icon: 'Award' },
      ]
    } catch (error) {
      console.error('Error getting KPI details:', error)
      return []
    }
  },

  /**
   * Oy nomini formatlash
   */
  formatMonthName(monthStr: string): string {
    const months = [
      'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
      'Iyul', 'Avgust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'
    ]
    const [year, month] = monthStr.split('-')
    return `${months[parseInt(month) - 1]} ${year}`
  },

  /**
   * Keyingi to'lov sanasini olish (har oyning 5-kuni)
   */
  getNextPaymentDate(): string {
    const now = new Date()
    const paymentDay = 5
    
    if (now.getDate() >= paymentDay) {
      // Keyingi oyning 5-kuni
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, paymentDay)
      return nextMonth.toISOString().split('T')[0]
    }
    
    // Bu oyning 5-kuni
    return new Date(now.getFullYear(), now.getMonth(), paymentDay).toISOString().split('T')[0]
  },

  /**
   * Bo'sh oylik
   */
  getEmptySalary(): SalaryData {
    return {
      current: {
        month: this.formatMonthName(new Date().toISOString().slice(0, 7)),
        totalStudents: 0,
        perStudent: 0,
        baseAmount: 0,
        kpiBonus: 0,
        kpiPercent: 0,
        newStudentBonus: 0,
        newStudents: 0,
        penalty: 0,
        total: 0,
        paidAmount: 0,
        nextPaymentDate: this.getNextPaymentDate()
      },
      history: [],
      kpiDetails: []
    }
  }
}
