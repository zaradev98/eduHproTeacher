import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowLeft, 
  FileText,
  Plus,
  Calendar,
  Target,
  Users,
  X,
  Save
} from 'lucide-react'
import { testResultService } from '../services/testResultService'
import type { TestResult, TestSession } from '../services/testResultService'
import { groupService } from '../services/groupService'
import { useAuthStore } from '../stores/authStore'

interface StudentScore {
  student_id: string
  student_name: string
  score: number
}

export default function TestResults() {
  const { groupId } = useParams<{ groupId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  
  const [groupName, setGroupName] = useState('')
  const [testSessions, setTestSessions] = useState<TestSession[]>([])
  const [loading, setLoading] = useState(true)
  
  // New test modal
  const [showNewTestModal, setShowNewTestModal] = useState(false)
  const [newTestDate, setNewTestDate] = useState(() => new Date().toISOString().split('T')[0])
  const [newTestTopic, setNewTestTopic] = useState('')
  const [newTestMaxScore, setNewTestMaxScore] = useState(100)
  const [students, setStudents] = useState<{ id: string; full_name: string }[]>([])
  const [studentScores, setStudentScores] = useState<StudentScore[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (groupId) {
      loadData()
    }
  }, [groupId])

  const loadData = async () => {
    if (!groupId) return
    try {
      setLoading(true)
      
      const [group, sessions, groupStudents] = await Promise.all([
        groupService.getGroup(groupId),
        testResultService.getGroupTestSessions(groupId),
        groupService.getGroupStudents(groupId),
      ])

      if (group) {
        setGroupName(group.name)
      }
      setTestSessions(sessions)
      setStudents(groupStudents)
      
      // Initialize scores
      setStudentScores(groupStudents.map((s: any) => ({
        student_id: s.id,
        student_name: s.full_name,
        score: 0,
      })))
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleOpenNewTest = () => {
    setNewTestDate(new Date().toISOString().split('T')[0])
    setNewTestTopic('')
    setNewTestMaxScore(100)
    setStudentScores(students.map(s => ({
      student_id: s.id,
      student_name: s.full_name,
      score: 0,
    })))
    setShowNewTestModal(true)
  }

  const handleScoreChange = (studentId: string, score: number) => {
    setStudentScores(prev => 
      prev.map(s => 
        s.student_id === studentId 
          ? { ...s, score: Math.min(Math.max(0, score), newTestMaxScore) }
          : s
      )
    )
  }

  const handleSaveTest = async () => {
    if (!groupId || !newTestTopic.trim() || !user) {
      window.Telegram?.WebApp.HapticFeedback.notificationOccurred('error')
      return
    }

    try {
      setSaving(true)
      
      const results: TestResult[] = studentScores.map(s => ({
        group_id: groupId,
        student_id: s.student_id,
        test_date: newTestDate,
        test_topic: newTestTopic.trim(),
        score: s.score,
        max_score: newTestMaxScore,
        teacher_id: user.id,
      }))

      await testResultService.saveTestResults(results)
      
      window.Telegram?.WebApp.HapticFeedback.notificationOccurred('success')
      setShowNewTestModal(false)
      await loadData()
    } catch (error) {
      console.error('Error saving test:', error)
      window.Telegram?.WebApp.HapticFeedback.notificationOccurred('error')
    } finally {
      setSaving(false)
    }
  }

  const getScoreColor = (score: number, maxScore: number) => {
    const percent = (score / maxScore) * 100
    if (percent >= 80) return 'text-success-400'
    if (percent >= 60) return 'text-warning-400'
    return 'text-danger-400'
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-full border-4 border-primary-500 border-t-transparent animate-spin" />
          <p className="text-dark-400">Yuklanmoqda...</p>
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
          <h1 className="text-xl font-bold text-white">Test natijalari</h1>
          <p className="text-dark-400 text-sm">{groupName}</p>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={handleOpenNewTest}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 text-white font-medium shadow-lg shadow-accent-500/25"
        >
          <Plus size={18} />
          <span>Yangi</span>
        </motion.button>
      </div>

      {/* Test Sessions List */}
      {testSessions.length > 0 ? (
        <div className="space-y-3">
          {testSessions.map((session, index) => (
            <motion.div
              key={session.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-card p-4"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-white">{session.test_topic}</h3>
                  <div className="flex items-center gap-2 mt-1 text-sm text-dark-400">
                    <Calendar size={14} />
                    <span>{new Date(session.test_date).toLocaleDateString('uz-UZ')}</span>
                  </div>
                </div>
                <div className="badge-primary">
                  <Target size={12} className="mr-1" />
                  Max: {session.max_score}
                </div>
              </div>

              {/* Quick Stats would go here */}
              <div className="flex items-center gap-4 text-xs text-dark-400">
                <div className="flex items-center gap-1">
                  <Users size={12} />
                  <span>Natijalar mavjud</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-8 text-center"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-dark-700/50 flex items-center justify-center">
            <FileText size={32} className="text-dark-500" />
          </div>
          <h3 className="font-medium text-dark-300 mb-1">Test natijalari yo'q</h3>
          <p className="text-sm text-dark-500 mb-4">
            "Yangi" tugmasini bosib test natijalarini kiriting
          </p>
          <button
            onClick={handleOpenNewTest}
            className="btn-accent inline-flex items-center gap-2"
          >
            <Plus size={18} />
            Test natijasi qo'shish
          </button>
        </motion.div>
      )}

      {/* New Test Modal */}
      <AnimatePresence>
        {showNewTestModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-dark-950/90 backdrop-blur-md"
              onClick={() => setShowNewTestModal(false)}
            />

            {/* Modal */}
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-lg max-h-[85vh] glass-card overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-dark-700/50">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-accent-500/20">
                    <FileText size={18} className="text-accent-400" />
                  </div>
                  <h3 className="font-semibold text-lg text-white">Test natijasini kiritish</h3>
                </div>
                <button
                  onClick={() => setShowNewTestModal(false)}
                  className="p-2 rounded-xl bg-dark-700/50 hover:bg-dark-600/50 transition-colors"
                >
                  <X size={18} className="text-dark-400" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Test Info */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-dark-400 mb-1.5">Sana</label>
                    <input
                      type="date"
                      value={newTestDate}
                      onChange={(e) => setNewTestDate(e.target.value)}
                      className="input-field text-sm py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-dark-400 mb-1.5">Max ball</label>
                    <input
                      type="number"
                      value={newTestMaxScore}
                      onChange={(e) => setNewTestMaxScore(parseInt(e.target.value) || 100)}
                      min={1}
                      max={1000}
                      className="input-field text-sm py-2.5"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-dark-400 mb-1.5">Test mavzusi</label>
                  <input
                    type="text"
                    value={newTestTopic}
                    onChange={(e) => setNewTestTopic(e.target.value)}
                    placeholder="Masalan: 1-bob bo'yicha test"
                    className="input-field text-sm py-2.5"
                  />
                </div>

                {/* Students Scores Table */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs text-dark-400">O'quvchilar natijalari</label>
                    <span className="text-xs text-dark-500">{studentScores.length} ta o'quvchi</span>
                  </div>
                  
                  <div className="bg-dark-700/30 rounded-xl overflow-hidden">
                    <div className="grid grid-cols-[1fr,80px] gap-2 p-3 bg-dark-700/50 border-b border-dark-600/50">
                      <span className="text-xs font-medium text-dark-300">O'quvchi</span>
                      <span className="text-xs font-medium text-dark-300 text-center">Ball</span>
                    </div>
                    
                    <div className="max-h-[300px] overflow-y-auto">
                      {studentScores.map((student, index) => (
                        <div 
                          key={student.student_id}
                          className="grid grid-cols-[1fr,80px] gap-2 p-3 items-center border-b border-dark-700/30 last:border-b-0"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-primary-500/20 text-primary-400 flex items-center justify-center text-[10px] font-semibold">
                              {index + 1}
                            </span>
                            <span className="text-sm text-white truncate">{student.student_name}</span>
                          </div>
                          <input
                            type="number"
                            value={student.score}
                            onChange={(e) => handleScoreChange(student.student_id, parseInt(e.target.value) || 0)}
                            min={0}
                            max={newTestMaxScore}
                            className={`w-full text-center py-1.5 px-2 rounded-lg bg-dark-800/80 border border-dark-600/50 text-sm font-medium ${getScoreColor(student.score, newTestMaxScore)} focus:outline-none focus:border-primary-500/50`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-dark-700/50">
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowNewTestModal(false)}
                    className="flex-1 btn-ghost py-3"
                    disabled={saving}
                  >
                    Bekor qilish
                  </button>
                  <button
                    onClick={handleSaveTest}
                    disabled={saving || !newTestTopic.trim()}
                    className="flex-1 btn-primary py-3 flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Saqlanmoqda...</span>
                      </>
                    ) : (
                      <>
                        <Save size={18} />
                        <span>Saqlash</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
