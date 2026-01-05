import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Users, 
  Search, 
  Phone,
  CheckCircle,
  XCircle,
  Clock,
  Star,
  Loader2,
  AlertCircle
} from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { studentService } from '../services/studentService'
import type { Student } from '../services/studentService'

const attendanceIcons = {
  present: { icon: CheckCircle, color: 'text-success-400' },
  absent: { icon: XCircle, color: 'text-danger-400' },
  late: { icon: Clock, color: 'text-warning-400' },
  unknown: { icon: AlertCircle, color: 'text-dark-400' },
}

const formatMoney = (amount: number) => {
  return new Intl.NumberFormat('uz-UZ').format(amount)
}

export default function Students() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)
  const [loading, setLoading] = useState(true)
  const [students, setStudents] = useState<Student[]>([])
  
  const { user } = useAuthStore()

  useEffect(() => {
    loadStudents()
  }, [user])

  const loadStudents = async () => {
    try {
      setLoading(true)
      if (user?.id) {
        const data = await studentService.getTeacherStudents(user.id)
        setStudents(data)
      }
    } catch (error) {
      console.error('Error loading students:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.group.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const groups = [...new Set(students.map(s => s.group))]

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
            <Users size={22} className="text-primary-400" />
            O'quvchilar
          </h1>
          <p className="text-dark-400 text-sm mt-0.5">
            Jami {students.length} ta o'quvchi
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
        <input
          type="text"
          placeholder="O'quvchi yoki guruh qidirish..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="input-field pl-10"
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="glass-card p-3 text-center">
          <p className="text-lg font-bold text-white">{students.length}</p>
          <p className="text-[10px] text-dark-400">Jami</p>
        </div>
        <div className="glass-card p-3 text-center">
          <p className="text-lg font-bold text-success-400">
            {students.filter(s => s.lastAttendance === 'present').length}
          </p>
          <p className="text-[10px] text-dark-400">Keldi</p>
        </div>
        <div className="glass-card p-3 text-center">
          <p className="text-lg font-bold text-danger-400">
            {students.filter(s => s.debt > 0).length}
          </p>
          <p className="text-[10px] text-dark-400">Qarzdor</p>
        </div>
      </div>

      {/* Students List */}
      {filteredStudents.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <Users size={40} className="mx-auto text-dark-500 mb-3" />
          <p className="text-dark-400">O'quvchilar topilmadi</p>
        </div>
      ) : (
        <div className="space-y-2">
          {groups.map(group => {
            const groupStudents = filteredStudents.filter(s => s.group === group)
            if (groupStudents.length === 0) return null
            
            return (
              <div key={group} className="space-y-2">
                <div className="flex items-center gap-2 px-2">
                  <div className="h-px flex-1 bg-dark-700" />
                  <span className="text-xs font-medium text-dark-400">{group}</span>
                  <div className="h-px flex-1 bg-dark-700" />
                </div>
                
                {groupStudents.map((student, index) => {
                  const AttendanceIcon = attendanceIcons[student.lastAttendance]?.icon || AlertCircle
                  const attendanceColor = attendanceIcons[student.lastAttendance]?.color || 'text-dark-400'
                  
                  return (
                    <motion.div
                      key={student.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                      onClick={() => setSelectedStudent(student)}
                      className="glass-card-hover p-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 flex items-center justify-center text-white font-semibold text-sm">
                          {student.avatar ? (
                            <img src={student.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            student.name.split(' ').map(n => n[0]).join('').slice(0, 2)
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-white truncate">{student.name}</p>
                            {student.attendance >= 90 && (
                              <Star size={12} className="text-warning-400 flex-shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-dark-400">Davomat: {student.attendance}%</span>
                            {student.debt > 0 && (
                              <span className="text-xs text-danger-400">
                                Qarz: {formatMoney(student.debt)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Status */}
                        <AttendanceIcon size={18} className={attendanceColor} />
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            )
          })}
        </div>
      )}

      {/* Student Detail Modal */}
      <AnimatePresence>
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedStudent(null)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-dark-800 rounded-t-3xl p-6 safe-area-bottom"
            >
              {/* Handle */}
              <div className="w-12 h-1 bg-dark-600 rounded-full mx-auto mb-6" />

              {/* Avatar & Name */}
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white font-bold text-xl">
                  {selectedStudent.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{selectedStudent.name}</h2>
                  <p className="text-dark-400">{selectedStudent.group}</p>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle size={16} className="text-success-400" />
                    <span className="text-sm text-dark-400">Davomat</span>
                  </div>
                  <p className="text-2xl font-bold text-white">{selectedStudent.attendance}%</p>
                </div>
                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertCircle size={16} className={selectedStudent.debt > 0 ? 'text-danger-400' : 'text-success-400'} />
                    <span className="text-sm text-dark-400">Qarz</span>
                  </div>
                  <p className={`text-2xl font-bold ${selectedStudent.debt > 0 ? 'text-danger-400' : 'text-success-400'}`}>
                    {selectedStudent.debt > 0 ? formatMoney(selectedStudent.debt) : "Yo'q"}
                  </p>
                </div>
              </div>

              {/* Contact */}
              {selectedStudent.phone && (
                <a
                  href={`tel:${selectedStudent.phone}`}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                >
                  <Phone size={18} />
                  Qo'ng'iroq qilish
                </a>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
