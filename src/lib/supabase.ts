import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://gzhmfhetfgdnedezlrgh.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_TQLjPVJlN5IJodLtVN_UXw_V9pm7tam'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Real-time subscription helper
export const subscribeToTable = (
  table: string,
  callback: (payload: any) => void
) => {
  return supabase
    .channel(`public:${table}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: table },
      callback
    )
    .subscribe()
}

// Unsubscribe helper
export const unsubscribeFromChannel = (channel: any) => {
  if (channel) {
    supabase.removeChannel(channel)
  }
}
