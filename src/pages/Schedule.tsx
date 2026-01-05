import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Calendar, 
  Clock, 
  BookOpen, 
  Users, 
  MapPin,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { scheduleService } from '../services/scheduleService'
import type { Lesson } from '../services/scheduleService'

const weekDays = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']
const weekDaysFull = ['Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba', 'Yakshanba']

const colorClasses = {
  primary: 'bg-primary-500/20 border-primary-500/30 text-primary-300',
  accent: 'bg-accent-500/20 border-accent-500/30 text-accent-300',
  success: 'bg-success-500/20 border-success-500/30 text-success-300',
  warning: 'bg-warning-500/20 border-warning-500/30 text-warning-300',
}

const dotColors = {
  primary: 'bg-primary-400',
  accent: 'bg-accent-400',
  success: 'bg-success-400',
  warning: 'bg-warning-400',
}

export default function Schedule() {
  const today = new Date()
  const [selectedDay, setSelectedDay] = useState(today.getDay() === 0 ? 6 : today.getDay() - 1)
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const start = new Date(today)
    const day = start.getDay()
    const diff = start.getDate() - day + (day === 0 ? -6 : 1)
    start.setDate(diff)
    return start
  })
  const [loading, setLoading] = useState(true)
  const [scheduleData, setScheduleData] = useState<Record<number, Lesson[]>>({})
  
  const { user } = useAuthStore()

  useEffect(() => {
    loadSchedule()
  }, [user, currentWeekStart])

  const loadSchedule = async () => {
    try {
      setLoading(true)
      if (user?.id) {
        const data = await scheduleService.getWeeklySchedule(user.id, currentWeekStart)
        setScheduleData(data)
      }
    } catch (error) {
      console.error('Error loading schedule:', error)
    } finally {
      setLoading(false)
    }
  }

  const getWeekDates = () => {
    return weekDays.map((_, index) => {
      const date = new Date(currentWeekStart)
      date.setDate(currentWeekStart.getDate() + index)
      return date
    })
  }

  const weekDates = getWeekDates()
  const lessons = scheduleData[selectedDay] || []

  const goToPreviousWeek = () => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(newStart.getDate() - 7)
    setCurrentWeekStart(newStart)
  }

  const goToNextWeek = () => {
    const newStart = new Date(currentWeekStart)
    newStart.setDate(newStart.getDate() + 7)
    setCurrentWeekStart(newStart)
  }

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString()
  }

  const getLessonCountForDay = (dayIndex: number) => {
    return scheduleData[dayIndex]?.length || 0
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar size={22} className="text-primary-400" />
            Dars jadvali
          </h1>
          <p className="text-dark-400 text-sm mt-0.5">
            {weekDaysFull[selectedDay]}, {weekDates[selectedDay].toLocaleDateString('uz-UZ', { day: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>

      {/* Week Navigation */}
      <div className="glass-card p-3">
        <div className="flex items-center justify-between mb-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={goToPreviousWeek}
            className="p-2 rounded-lg bg-dark-700/50 hover:bg-dark-600/50 transition-colors"
          >
            <ChevronLeft size={18} className="text-dark-400" />
          </motion.button>
          
          <span className="text-sm font-medium text-white">
            {weekDates[0].toLocaleDateString('uz-UZ', { month: 'long', year: 'numeric' })}
          </span>
          
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={goToNextWeek}
            className="p-2 rounded-lg bg-dark-700/50 hover:bg-dark-600/50 transition-colors"
          >
            <ChevronRight size={18} className="text-dark-400" />
          </motion.button>
        </div>

        {/* Week Days */}
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day, index) => {
            const date = weekDates[index]
            const isSelected = selectedDay === index
            const isTodayDate = isToday(date)
            const lessonCount = getLessonCountForDay(index)
            
            return (
              <motion.button
                key={day}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedDay(index)}
                className={`
                  relative p-2 rounded-xl flex flex-col items-center gap-1 transition-all duration-200
                  ${isSelected 
                    ? 'bg-gradient-to-br from-primary-500 to-accent-500 shadow-glow' 
                    : 'bg-dark-700/30 hover:bg-dark-600/50'
                  }
                `}
              >
                <span className={`text-[10px] font-medium ${isSelected ? 'text-white' : 'text-dark-400'}`}>
                  {day}
                </span>
                <span className={`text-sm font-bold ${isSelected ? 'text-white' : isTodayDate ? 'text-primary-400' : 'text-white'}`}>
                  {date.getDate()}
                </span>
                
                {lessonCount > 0 && (
                  <div className="flex gap-0.5">
                    {Array.from({ length: Math.min(lessonCount, 3) }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-primary-400'}`}
                      />
                    ))}
                  </div>
                )}
                
                {isTodayDate && !isSelected && (
                  <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-primary-500" />
                )}
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Lessons List */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white">{weekDaysFull[selectedDay]}</h2>
          <span className="text-xs text-dark-400">{lessons.length} ta dars</span>
        </div>

        {lessons.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8 text-center"
          >
            <Calendar size={40} className="mx-auto text-dark-500 mb-3" />
            <p className="text-dark-400">Bu kunda darslar yo'q</p>
            <p className="text-xs text-dark-500 mt-1">Dam oling yoki boshqa kunni tanlang</p>
          </motion.div>
        ) : (
          <div className="space-y-2">
            {lessons.map((lesson, index) => (
              <motion.div
                key={lesson.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`glass-card p-3 border-l-4 ${colorClasses[lesson.color]}`}
              >
                <div className="flex items-start gap-3">
                  {/* Time */}
                  <div className="flex flex-col items-center min-w-[50px]">
                    <div className={`w-3 h-3 rounded-full ${dotColors[lesson.color]} mb-1`} />
                    <span className="text-xs font-medium text-white">{lesson.time.split(' - ')[0]}</span>
                    <span className="text-[10px] text-dark-400">{lesson.time.split(' - ')[1]}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <BookOpen size={14} className={dotColors[lesson.color].replace('bg-', 'text-')} />
                      <h3 className="font-semibold text-white">{lesson.subject}</h3>
                    </div>
                    
                    <div className="flex items-center gap-3 mt-2 text-xs text-dark-400">
                      <span className="flex items-center gap-1">
                        <Users size={12} />
                        {lesson.group}
                      </span>
                      {lesson.room && (
                        <span className="flex items-center gap-1">
                          <MapPin size={12} />
                          {lesson.room}-xona
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        45 daq
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
