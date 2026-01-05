import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  BookOpen, 
  Users, 
  Clock, 
  MapPin,
  Calendar,
  ClipboardList,
  FileText,
  Loader2
} from 'lucide-react'
import { groupService } from '../services/groupService'
import type { Group } from '../services/groupService'
import { useAuthStore } from '../stores/authStore'

const getDaysLabel = (schedule: Record<string, string> | null): string => {
  if (!schedule) return ''
  const dayLabels: Record<string, string> = {
    monday: 'Du',
    tuesday: 'Se',
    wednesday: 'Ch',
    thursday: 'Pa',
    friday: 'Ju',
    saturday: 'Sh',
    sunday: 'Ya',
  }
  return Object.keys(schedule).map(d => dayLabels[d.toLowerCase()] || d).join(', ')
}

export default function Groups() {
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const [groups, setGroups] = useState<Group[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadGroups()
  }, [user])

  const loadGroups = async () => {
    try {
      setLoading(true)
      if (user?.id) {
        const data = await groupService.getTeacherGroups(user.id)
        
        // O'quvchilar sonini olish
        const groupsWithCounts = await Promise.all(
          data.map(async (group) => {
            const count = await groupService.getGroupStudentsCount(group.id)
            return { ...group, students_count: count }
          })
        )
        
        setGroups(groupsWithCounts)
      }
    } catch (error) {
      console.error('Error loading groups:', error)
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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen size={22} className="text-primary-400" />
            Guruhlar
          </h1>
          <p className="text-dark-400 text-sm mt-0.5">
            Jami {groups.length} ta guruh
          </p>
        </div>
      </div>

      {/* Groups List */}
      {groups.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <BookOpen size={40} className="mx-auto text-dark-500 mb-3" />
          <p className="text-dark-400">Guruhlar topilmadi</p>
          <p className="text-xs text-dark-500 mt-1">Sizga biriktirilgan guruhlar yo'q</p>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map((group, index) => (
            <motion.div
              key={group.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-4"
            >
              {/* Group Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary-500/20 to-accent-500/20">
                    <BookOpen size={20} className="text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{group.name}</h3>
                    <p className="text-xs text-dark-400">{group.subject}</p>
                  </div>
                </div>
                <div className="badge-primary">
                  <Users size={12} className="mr-1" />
                  {group.students_count}
                </div>
              </div>

              {/* Group Info */}
              <div className="flex items-center gap-4 text-xs text-dark-400 mb-4">
                {group.schedule && (
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    {getDaysLabel(group.schedule)}
                  </span>
                )}
                {group.start_time && (
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {group.start_time}
                  </span>
                )}
                {group.room && (
                  <span className="flex items-center gap-1">
                    <MapPin size={12} />
                    {group.room}-xona
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/groups/${group.id}/journal`)}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary-500/20 text-primary-400 font-medium text-sm hover:bg-primary-500/30 transition-colors"
                >
                  <ClipboardList size={16} />
                  Davomat
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate(`/groups/${group.id}/tests`)}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-accent-500/20 text-accent-400 font-medium text-sm hover:bg-accent-500/30 transition-colors"
                >
                  <FileText size={16} />
                  Test natijasi
                </motion.button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
