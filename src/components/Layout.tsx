import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Home, Calendar, Users, BookOpen } from 'lucide-react'

const navItems = [
  { path: '/', icon: Home, label: 'Asosiy' },
  { path: '/groups', icon: BookOpen, label: 'Guruhlar' },
  { path: '/schedule', icon: Calendar, label: 'Jadval' },
  { path: '/students', icon: Users, label: "O'quvchilar" },
]

export default function Layout() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Main Content */}
      <main className="flex-1 pb-24 px-4 pt-8 safe-area-top">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
        <div className="mx-3 mb-3">
          <div className="glass-card px-2 py-2">
            <div className="flex items-center justify-around">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path || 
                  (item.path !== '/' && location.pathname.startsWith(item.path))
                const Icon = item.icon
                
                return (
                  <button
                    key={item.path}
                    onClick={() => {
                      navigate(item.path)
                      window.Telegram?.WebApp.HapticFeedback.selectionChanged()
                    }}
                    className={`flex flex-col items-center py-2 px-3 rounded-xl transition-all duration-300 ${
                      isActive 
                        ? 'bg-primary-500/20 text-primary-400' 
                        : 'text-dark-400 hover:text-dark-200'
                    }`}
                  >
                    <motion.div
                      whileTap={{ scale: 0.9 }}
                      className="relative"
                    >
                      <Icon 
                        size={20} 
                        strokeWidth={isActive ? 2.5 : 2}
                      />
                      {isActive && (
                        <motion.div
                          layoutId="navIndicator"
                          className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-primary-400 rounded-full"
                        />
                      )}
                    </motion.div>
                    <span className={`text-[10px] mt-1 font-medium ${
                      isActive ? 'text-primary-400' : ''
                    }`}>
                      {item.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </nav>
    </div>
  )
}
