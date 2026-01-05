import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Wallet, 
  Users, 
  TrendingUp, 
  UserPlus,
  Award,
  AlertTriangle,
  Calendar,
  Download,
  CheckCircle,
  Target,
  Loader2
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { salaryService } from '../services/salaryService'
import type { SalaryData } from '../services/salaryService'

const formatMoney = (amount: number) => {
  return new Intl.NumberFormat('uz-UZ').format(amount)
}

const kpiIcons: Record<string, any> = {
  CheckCircle,
  Users,
  Target,
  Award,
}

export default function Salary() {
  const [loading, setLoading] = useState(true)
  const [salaryData, setSalaryData] = useState<SalaryData | null>(null)
  
  const { user } = useAuthStore()

  useEffect(() => {
    loadSalary()
  }, [user])

  const loadSalary = async () => {
    try {
      setLoading(true)
      if (user?.id) {
        const data = await salaryService.getTeacherSalary(user.id)
        setSalaryData(data)
      } else {
        setSalaryData(salaryService.getEmptySalary())
      }
    } catch (error) {
      console.error('Error loading salary:', error)
      setSalaryData(salaryService.getEmptySalary())
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  const current = salaryData?.current || salaryService.getEmptySalary().current
  const history = salaryData?.history || []
  const kpiDetails = salaryData?.kpiDetails || []
  
  const remainingAmount = current.total - current.paidAmount
  const paidPercent = current.total > 0 ? (current.paidAmount / current.total) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Wallet size={22} className="text-primary-400" />
            Oylik hisobi
          </h1>
          <p className="text-dark-400 text-sm mt-0.5">
            {current.month}
          </p>
        </div>
        <button className="p-2 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-colors">
          <Download size={18} className="text-dark-400" />
        </button>
      </div>

      {/* Main Salary Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-5 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary-500/20 to-accent-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-gradient-to-tr from-accent-500/10 to-primary-500/10 rounded-full blur-2xl" />
        
        <div className="relative">
          <div className="text-center mb-6">
            <p className="text-dark-400 text-sm mb-2">Jami oylik</p>
            <motion.p 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="text-4xl font-bold gradient-text money-value"
            >
              {formatMoney(current.total)}
            </motion.p>
            <p className="text-dark-400 text-sm mt-1">so'm</p>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-dark-400">To'langan</span>
              <span className="text-success-400 font-medium money-value">{formatMoney(current.paidAmount)}</span>
            </div>
            <div className="h-3 bg-dark-700/50 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${paidPercent}%` }}
                transition={{ duration: 1, delay: 0.3 }}
                className="h-full bg-gradient-to-r from-success-500 to-success-400 rounded-full"
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-dark-500">Qoldi: {formatMoney(remainingAmount)} so'm</span>
              <span className="text-dark-400">{Math.round(paidPercent)}%</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm">
            <Calendar size={14} className="text-primary-400" />
            <span className="text-dark-400">Keyingi to'lov:</span>
            <span className="text-primary-400 font-medium">
              {new Date(current.nextPaymentDate).toLocaleDateString('uz-UZ')}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Salary Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-4"
      >
        <h2 className="font-semibold text-white mb-4">Oylik tarkibi</h2>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-dark-700/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary-500/20">
                <Users size={16} className="text-primary-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Asosiy oylik</p>
                <p className="text-xs text-dark-400">{current.totalStudents} o'quvchi × {formatMoney(current.perStudent)}</p>
              </div>
            </div>
            <span className="font-semibold text-white money-value">{formatMoney(current.baseAmount)}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-dark-700/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-success-500/20">
                <TrendingUp size={16} className="text-success-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">KPI bonus</p>
                <p className="text-xs text-dark-400">{current.kpiPercent}% natija</p>
              </div>
            </div>
            <span className="font-semibold text-success-400 money-value">+{formatMoney(current.kpiBonus)}</span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-dark-700/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent-500/20">
                <UserPlus size={16} className="text-accent-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Yangi o'quvchi</p>
                <p className="text-xs text-dark-400">{current.newStudents} ta yangi</p>
              </div>
            </div>
            <span className="font-semibold text-accent-400 money-value">+{formatMoney(current.newStudentBonus)}</span>
          </div>

          {current.penalty > 0 && (
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-danger-500/20">
                  <AlertTriangle size={16} className="text-danger-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Jarima</p>
                  <p className="text-xs text-dark-400">Ushlanmalar</p>
                </div>
              </div>
              <span className="font-semibold text-danger-400 money-value">-{formatMoney(current.penalty)}</span>
            </div>
          )}
        </div>
      </motion.div>

      {/* KPI Details */}
      {kpiDetails.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-4"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">KPI ko'rsatkichlari</h2>
            <span className="text-lg font-bold text-primary-400">{current.kpiPercent}%</span>
          </div>

          <div className="space-y-3">
            {kpiDetails.map((kpi, index) => {
              const Icon = kpiIcons[kpi.icon] || Award
              const percent = kpi.maxScore > 0 ? (kpi.score / kpi.maxScore) * 100 : 0
              
              return (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Icon size={14} className="text-primary-400" />
                      <span className="text-dark-300">{kpi.name}</span>
                    </div>
                    <span className="text-white font-medium">{kpi.score}/{kpi.maxScore}</span>
                  </div>
                  <div className="h-1.5 bg-dark-700/50 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percent}%` }}
                      transition={{ duration: 0.8, delay: 0.3 + index * 0.1 }}
                      className={`h-full rounded-full ${
                        percent >= 80 ? 'bg-success-500' : percent >= 50 ? 'bg-warning-500' : 'bg-danger-500'
                      }`}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* History */}
      {history.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-4"
        >
          <h2 className="font-semibold text-white mb-4">Tarix</h2>
          
          <div className="space-y-2">
            {history.map((item, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-dark-700/30 last:border-0">
                <div>
                  <p className="text-sm font-medium text-white">{item.month}</p>
                  <p className="text-xs text-dark-400">{item.date}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-white money-value">{formatMoney(item.total)}</p>
                  <p className={`text-xs ${item.paid ? 'text-success-400' : 'text-warning-400'}`}>
                    {item.paid ? 'To\'langan' : 'Kutilmoqda'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
