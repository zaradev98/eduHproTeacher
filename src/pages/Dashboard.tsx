import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Wallet, 
  Users, 
  TrendingUp, 
  UserPlus, 
  Award,
  AlertTriangle,
  ChevronRight,
  Sparkles,
  Calendar,
  Clock,
  BookOpen,
  Sun,
  Moon,
  Loader2,
  LogOut
} from 'lucide-react'
import { useThemeStore } from '../stores/themeStore'
import { useAuthStore } from '../stores/authStore'
import { salaryService } from '../services/salaryService'
import type { SalaryData } from '../services/salaryService'
import { scheduleService } from '../services/scheduleService'
import type { Lesson } from '../services/scheduleService'
import { useNavigate } from 'react-router-dom'

const formatMoney = (amount: number) => {
  return new Intl.NumberFormat('uz-UZ').format(amount)
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [salaryData, setSalaryData] = useState<SalaryData | null>(null)
  const [todayLessons, setTodayLessons] = useState<Lesson[]>([])
  
  const { theme, toggleTheme } = useThemeStore()
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const userName = user?.full_name?.split(' ')[0] || "O'qituvchi"

  useEffect(() => {
    loadDashboardData()
  }, [user])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      
      if (user?.id) {
        const [salary, lessons] = await Promise.all([
          salaryService.getTeacherSalary(user.id),
          scheduleService.getTodayLessons(user.id)
        ])
        
        setSalaryData(salary)
        setTodayLessons(lessons)
      } else {
        setSalaryData(salaryService.getEmptySalary())
        setTodayLessons([])
      }
    } catch (error) {
      console.error('Error loading dashboard:', error)
      setSalaryData(salaryService.getEmptySalary())
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  const current = salaryData?.current || salaryService.getEmptySalary().current
  const paidPercent = current.total > 0 ? (current.paidAmount / current.total) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white dark:text-white">
            Salom, {userName}! 👋
          </h1>
          <p className="text-dark-400 text-sm mt-0.5">
            {new Date().toLocaleDateString('uz-UZ', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long' 
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              toggleTheme()
              window.Telegram?.WebApp.HapticFeedback.impactOccurred('light')
            }}
            className="p-2.5 rounded-xl glass-card transition-all duration-300 hover:scale-105"
          >
            <AnimatePresence mode="wait">
              {theme === 'dark' ? (
                <motion.div
                  key="sun"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Sun size={18} className="text-warning-400" />
                </motion.div>
              ) : (
                <motion.div
                  key="moon"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Moon size={18} className="text-primary-500" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleLogout}
            className="p-2.5 rounded-xl glass-card transition-all duration-300 hover:scale-105"
            title="Chiqish"
          >
            <LogOut size={18} className="text-danger-400" />
          </motion.button>
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold shadow-glow"
          >
            {userName.charAt(0)}
          </motion.div>
        </div>
      </div>

      {/* Salary Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-4 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-primary-500/20 to-accent-500/20 rounded-full blur-3xl" />
        
        <div className="relative">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary-500/20">
                <Wallet size={18} className="text-primary-400" />
              </div>
              <span className="font-medium text-dark-200">Oylik hisobi</span>
            </div>
            <div className="badge-primary">
              <Sparkles size={12} className="mr-1" />
              {current.month}
            </div>
          </div>

          <div className="mb-4">
            <p className="text-dark-400 text-xs mb-1">Jami oylik</p>
            <p className="text-3xl font-bold gradient-text money-value">
              {formatMoney(current.total)} <span className="text-lg">so'm</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="bg-dark-700/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <Users size={14} className="text-primary-400" />
                <span className="text-xs text-dark-400">Asosiy</span>
              </div>
              <p className="text-sm font-semibold text-white money-value">
                {current.totalStudents} × {formatMoney(current.perStudent)}
              </p>
              <p className="text-xs text-dark-400 money-value">
                = {formatMoney(current.baseAmount)}
              </p>
            </div>

            <div className="bg-dark-700/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={14} className="text-success-400" />
                <span className="text-xs text-dark-400">KPI bonus</span>
              </div>
              <p className="text-sm font-semibold text-success-400 money-value">
                +{formatMoney(current.kpiBonus)}
              </p>
            </div>

            <div className="bg-dark-700/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <UserPlus size={14} className="text-accent-400" />
                <span className="text-xs text-dark-400">Yangi o'quvchi</span>
              </div>
              <p className="text-sm font-semibold text-accent-400 money-value">
                +{formatMoney(current.newStudentBonus)}
              </p>
            </div>

            <div className="bg-dark-700/30 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle size={14} className="text-dark-400" />
                <span className="text-xs text-dark-400">Jarima</span>
              </div>
              <p className="text-sm font-semibold text-dark-400 money-value">
                -{formatMoney(current.penalty)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-dark-400">Olingan</span>
              <span className="text-dark-300 money-value">
                {formatMoney(current.paidAmount)} / {formatMoney(current.total)}
              </span>
            </div>
            <div className="h-2 bg-dark-700/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${paidPercent}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full"
              />
            </div>
            <p className="text-xs text-dark-400">
              Keyingi to'lov: <span className="text-primary-400">{new Date(current.nextPaymentDate).toLocaleDateString('uz-UZ')}</span>
            </p>
          </div>
        </div>
      </motion.div>

      {/* Today's Schedule */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-white flex items-center gap-2">
            <Calendar size={18} className="text-primary-400" />
            Bugungi darslar
          </h2>
          <span className="text-xs text-dark-400">{todayLessons.length} ta dars</span>
        </div>

        {todayLessons.length === 0 ? (
          <div className="glass-card p-6 text-center">
            <Calendar size={32} className="mx-auto text-dark-500 mb-2" />
            <p className="text-dark-400 text-sm">Bugun darslar yo'q</p>
          </div>
        ) : (
          <div className="space-y-2">
            {todayLessons.map((lesson, index) => (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
                className="glass-card-hover p-3 flex items-center gap-3"
              >
                <div className="flex flex-col items-center min-w-[60px]">
                  <div className="text-xs text-primary-400 font-medium flex items-center gap-1">
                    <Clock size={12} />
                    {lesson.time.split(' - ')[0]}
                  </div>
                  <div className="text-[10px] text-dark-500">
                    {lesson.time.split(' - ')[1]}
                  </div>
                </div>

                <div className="w-0.5 h-10 bg-gradient-to-b from-primary-500 to-accent-500 rounded-full" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <BookOpen size={14} className="text-accent-400 flex-shrink-0" />
                    <p className="font-medium text-white truncate">{lesson.subject}</p>
                  </div>
                  <p className="text-xs text-dark-400 mt-0.5">
                    {lesson.group} {lesson.room ? `• ${lesson.room}-xona` : ''}
                  </p>
                </div>

                {lesson.students > 0 && (
                  <div className="flex items-center gap-1 text-dark-400">
                    <Users size={14} />
                    <span className="text-xs">{lesson.students}</span>
                  </div>
                )}

                <ChevronRight size={16} className="text-dark-500" />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-3 gap-2"
      >
        <div className="glass-card p-3 text-center">
          <div className="w-8 h-8 mx-auto mb-2 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Users size={16} className="text-primary-400" />
          </div>
          <p className="text-lg font-bold text-white">{current.totalStudents}</p>
          <p className="text-[10px] text-dark-400">O'quvchilar</p>
        </div>

        <div className="glass-card p-3 text-center">
          <div className="w-8 h-8 mx-auto mb-2 rounded-xl bg-success-500/20 flex items-center justify-center">
            <Award size={16} className="text-success-400" />
          </div>
          <p className="text-lg font-bold text-white">{current.kpiPercent}%</p>
          <p className="text-[10px] text-dark-400">KPI ball</p>
        </div>

        <div className="glass-card p-3 text-center">
          <div className="w-8 h-8 mx-auto mb-2 rounded-xl bg-accent-500/20 flex items-center justify-center">
            <TrendingUp size={16} className="text-accent-400" />
          </div>
          <p className="text-lg font-bold text-white">+{current.newStudents}</p>
          <p className="text-[10px] text-dark-400">Yangi</p>
        </div>
      </motion.div>
    </div>
  )
}
