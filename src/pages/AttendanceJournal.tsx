import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  Calendar, 
  QrCode,
  TrendingUp,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react'
import { attendanceService } from '../services/attendanceService'
import type { AttendanceJournalData, LessonDate, AttendanceStats, QRScanResult } from '../services/attendanceService'
import { groupService } from '../services/groupService'
import { useAuthStore } from '../stores/authStore'
import QRScanner from '../components/QRScanner'

const getDayLabel = (dayOfWeek: string): string => {
  const labels: Record<string, string> = {
    monday: 'Du',
    tuesday: 'Se',
    wednesday: 'Ch',
    thursday: 'Pa',
    friday: 'Ju',
    saturday: 'Sh',
    sunday: 'Ya',
  }
  return labels[dayOfWeek.toLowerCase()] || dayOfWeek.substring(0, 2)
}

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr)
  return date.getDate().toString().padStart(2, '0')
}

export default function AttendanceJournal() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  
  const [groupName, setGroupName] = useState('')
  const [journalData, setJournalData] = useState<AttendanceJournalData[]>([])
  const [lessonDates, setLessonDates] = useState<LessonDate[]>([])
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  })
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<AttendanceStats>({
    total_lessons: 0,
    total_present: 0,
    total_absent: 0,
    total_late: 0,
    total_excused: 0,
    attendance_rate: 0,
  })
  const [isQROpen, setIsQROpen] = useState(false)
  const [scanResult, setScanResult] = useState<QRScanResult | null>(null)

  useEffect(() => {
    if (groupId) {
      loadGroup()
      loadJournal()
    }
  }, [groupId, selectedMonth])

  const loadGroup = async () => {
    if (!groupId) return
    try {
      const group = await groupService.getGroup(groupId)
      if (group) {
        setGroupName(group.name)
      }
    } catch (error) {
      console.error('Error loading group:', error)
    }
  }

  const loadJournal = async () => {
    if (!groupId) return
    try {
      setLoading(true)

      const startDate = new Date(selectedMonth)
      const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0)
      const startDateStr = startDate.toISOString().split('T')[0]
      const endDateStr = endDate.toISOString().split('T')[0]

      const [dates, journal, statsData] = await Promise.all([
        attendanceService.getLessonDates(groupId, startDateStr, endDateStr),
        attendanceService.getGroupAttendanceJournal(groupId, selectedMonth),
        attendanceService.getGroupAttendanceStats(groupId, startDateStr, endDateStr),
      ])

      setLessonDates(dates)
      setJournalData(journal)
      setStats(statsData)
    } catch (error) {
      console.error('Error loading journal:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusClick = async (
    studentId: string,
    lessonDate: string,
    currentStatus: string
  ) => {
    const statusCycle = ['not_marked', 'present', 'late', 'absent', 'excused']
    const currentIndex = statusCycle.indexOf(currentStatus)
    const nextStatus = statusCycle[(currentIndex + 1) % statusCycle.length]

    if (nextStatus === 'not_marked') return

    try {
      window.Telegram?.WebApp.HapticFeedback.impactOccurred('light')
      
      await attendanceService.markSingleAttendance(
        studentId,
        groupId!,
        lessonDate,
        nextStatus as 'present' | 'absent' | 'late' | 'excused',
        user?.id || ''
      )

      await loadJournal()
    } catch (error) {
      console.error('Error updating attendance:', error)
      window.Telegram?.WebApp.HapticFeedback.notificationOccurred('error')
    }
  }

  const handleQRScan = async (data: string) => {
    if (!groupId || !user?.id) return

    try {
      // QR kod to'g'ridan-to'g'ri qr_code maydoni (katta harf va sonlar)
      const qrCode = data.trim()
      
      const result = await attendanceService.markAttendanceByQR(
        qrCode,
        groupId,
        user.id
      )

      setScanResult(result)

      if (result.success) {
        if (result.isLate) {
          window.Telegram?.WebApp.HapticFeedback.notificationOccurred('warning')
        } else {
          window.Telegram?.WebApp.HapticFeedback.notificationOccurred('success')
        }
        // Jurnalni yangilash
        await loadJournal()
      } else {
        window.Telegram?.WebApp.HapticFeedback.notificationOccurred('error')
      }

      // 3 sekunddan keyin natijani yashirish
      setTimeout(() => {
        setScanResult(null)
      }, 3000)
    } catch (error) {
      console.error('Error processing QR:', error)
      setScanResult({
        success: false,
        message: 'QR kodni qayta ishlashda xatolik'
      })
      window.Telegram?.WebApp.HapticFeedback.notificationOccurred('error')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-primary-500 border-t-transparent animate-spin" />
          <p className="text-dark-400">Jurnal yuklanmoqda...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/groups')}
          className="p-2 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-colors"
        >
          <ArrowLeft size={20} className="text-dark-300" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">Davomat jurnali</h1>
          <p className="text-dark-400 text-sm">{groupName}</p>
        </div>
        <button
          onClick={() => setIsQROpen(true)}
          className="p-2.5 rounded-xl bg-accent-500/20 text-accent-400 border border-accent-500/30"
        >
          <QrCode size={20} />
        </button>
      </div>

      {/* Month Selector & Stats */}
      <div className="glass-card p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="text-primary-400" />
            <span className="font-medium text-white">Oy tanlang</span>
          </div>
          <input
            type="month"
            value={selectedMonth.substring(0, 7)}
            onChange={(e) => setSelectedMonth(`${e.target.value}-01`)}
            className="input-field w-auto text-sm py-2 px-3"
          />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-dark-700/30 rounded-xl p-3 text-center">
            <div className="w-8 h-8 mx-auto mb-1 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <Calendar size={16} className="text-primary-400" />
            </div>
            <p className="text-lg font-bold text-white">{stats.total_lessons}</p>
            <p className="text-[10px] text-dark-400">Darslar</p>
          </div>
          <div className="bg-dark-700/30 rounded-xl p-3 text-center">
            <div className="w-8 h-8 mx-auto mb-1 rounded-lg bg-success-500/20 flex items-center justify-center">
              <CheckCircle size={16} className="text-success-400" />
            </div>
            <p className="text-lg font-bold text-success-400">{stats.total_present}</p>
            <p className="text-[10px] text-dark-400">Keldi</p>
          </div>
          <div className="bg-dark-700/30 rounded-xl p-3 text-center">
            <div className="w-8 h-8 mx-auto mb-1 rounded-lg bg-danger-500/20 flex items-center justify-center">
              <XCircle size={16} className="text-danger-400" />
            </div>
            <p className="text-lg font-bold text-danger-400">{stats.total_absent}</p>
            <p className="text-[10px] text-dark-400">Kelmadi</p>
          </div>
          <div className="bg-dark-700/30 rounded-xl p-3 text-center">
            <div className="w-8 h-8 mx-auto mb-1 rounded-lg bg-primary-500/20 flex items-center justify-center">
              <TrendingUp size={16} className="text-primary-400" />
            </div>
            <p className="text-lg font-bold text-primary-400">{stats.attendance_rate}%</p>
            <p className="text-[10px] text-dark-400">Foiz</p>
          </div>
        </div>
      </div>

      {/* Journal Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-dark-700/50 border-b border-dark-600/50">
              <tr>
                <th className="sticky left-0 z-20 bg-dark-800 px-3 py-3 text-left text-xs font-semibold text-dark-300 uppercase min-w-[140px] border-r border-dark-600/50">
                  O'quvchi
                </th>
                {lessonDates.map((ld, index) => (
                  <th
                    key={index}
                    className="px-2 py-3 text-center text-xs font-medium text-dark-400 min-w-[44px] border-r border-dark-700/30"
                  >
                    <div className="text-dark-500 text-[10px]">{getDayLabel(ld.day_of_week)}</div>
                    <div className="text-dark-300">{formatDate(ld.lesson_date)}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {journalData.length === 0 ? (
                <tr>
                  <td
                    colSpan={lessonDates.length + 1}
                    className="px-6 py-12 text-center text-dark-500"
                  >
                    Bu guruhda o'quvchilar yo'q
                  </td>
                </tr>
              ) : (
                journalData.map((student, studentIndex) => (
                  <motion.tr 
                    key={student.student_id} 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: studentIndex * 0.02 }}
                    className="border-b border-dark-700/30 hover:bg-dark-700/20"
                  >
                    <td className="sticky left-0 z-10 bg-dark-800/95 backdrop-blur-sm px-3 py-2 border-r border-dark-600/50">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center text-[10px] font-semibold">
                          {studentIndex + 1}
                        </div>
                        <span className="text-sm text-white truncate max-w-[100px]">
                          {student.student_name}
                        </span>
                      </div>
                    </td>
                    {lessonDates.map((ld, dateIndex) => {
                      const status = student.attendance_data[ld.lesson_date] || 'not_marked'
                      return (
                        <td key={dateIndex} className="px-1 py-1 text-center border-r border-dark-700/30">
                          <button
                            onClick={() => handleStatusClick(student.student_id, ld.lesson_date, status)}
                            className={`w-full h-9 rounded-lg font-semibold text-sm border transition-all active:scale-95 ${attendanceService.getStatusColor(status)}`}
                            title={attendanceService.getStatusFullLabel(status)}
                          >
                            {attendanceService.getStatusLabel(status)}
                          </button>
                        </td>
                      )
                    })}
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="glass-card p-4">
        <p className="text-xs text-dark-400 mb-3">Belgilar:</p>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-md bg-success-500/20 text-success-400 border border-success-500/30 flex items-center justify-center text-xs font-semibold">✓</div>
            <span className="text-xs text-dark-400">Keldi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-md bg-warning-500/20 text-warning-400 border border-warning-500/30 flex items-center justify-center text-xs font-semibold">◔</div>
            <span className="text-xs text-dark-400">Kech</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-md bg-danger-500/20 text-danger-400 border border-danger-500/30 flex items-center justify-center text-xs font-semibold">✗</div>
            <span className="text-xs text-dark-400">Kelmadi</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-md bg-primary-500/20 text-primary-400 border border-primary-500/30 flex items-center justify-center text-xs font-semibold">S</div>
            <span className="text-xs text-dark-400">Sababli</span>
          </div>
        </div>
        <p className="text-[10px] text-dark-500 mt-2">
          💡 Katakchani bosib statusni o'zgartiring
        </p>
      </div>

      {/* QR Scanner */}
      <QRScanner 
        isOpen={isQROpen} 
        onClose={() => setIsQROpen(false)}
        onScan={handleQRScan}
      />

      {/* Scan Result Toast */}
      <AnimatePresence>
        {scanResult && (
          <motion.div
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 50, x: '-50%' }}
            className={`fixed bottom-28 left-1/2 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 ${
              scanResult.success
                ? scanResult.isLate
                  ? 'bg-warning-500/90 text-white'
                  : 'bg-success-500/90 text-white'
                : 'bg-danger-500/90 text-white'
            }`}
          >
            {scanResult.success ? (
              scanResult.isLate ? (
                <AlertCircle size={20} />
              ) : (
                <CheckCircle size={20} />
              )
            ) : (
              <XCircle size={20} />
            )}
            <span className="font-medium text-sm">{scanResult.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
