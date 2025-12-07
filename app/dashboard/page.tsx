'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Toast } from '@/components/ui/toast'
import { LogIn, LogOut } from 'lucide-react'

interface AttendanceStatus {
  clockIn: string | null
  clockOut: string | null
  canClockIn: boolean
  canClockOut: boolean
}

export default function DashboardPage() {
  const [attendance, setAttendance] = useState<AttendanceStatus>({
    clockIn: null,
    clockOut: null,
    canClockIn: true,
    canClockOut: false,
  })
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    checkAuthAndLoadAttendance()
  }, [])

  const checkAuthAndLoadAttendance = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    await loadTodayAttendance(user.id)
  }

  const loadTodayAttendance = async (userId: string) => {
    try {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      const { data, error } = await supabase
        .from('attendance')
        .select('clock_in, clock_out')
        .eq('user_id', userId)
        .gte('clock_in', today.toISOString())
        .lt('clock_in', tomorrow.toISOString())
        .order('clock_in', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setAttendance({
          clockIn: data.clock_in,
          clockOut: data.clock_out,
          canClockIn: false,
          canClockOut: !data.clock_out,
        })
      } else {
        setAttendance({
          clockIn: null,
          clockOut: null,
          canClockIn: true,
          canClockOut: false,
        })
      }
    } catch (error: any) {
      setToast({ message: '勤怠情報の取得に失敗しました', variant: 'error' })
      setTimeout(() => setToast(null), 3000)
    } finally {
      setLoading(false)
    }
  }

  const handleClockIn = async () => {
    setActionLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { error } = await supabase.from('attendance').insert({
        user_id: user.id,
        clock_in: new Date().toISOString(),
      })

      if (error) throw error

      setToast({ message: '出勤を記録しました', variant: 'success' })
      setTimeout(() => setToast(null), 3000)
      await loadTodayAttendance(user.id)
    } catch (error: any) {
      setToast({ message: error.message || '出勤の記録に失敗しました', variant: 'error' })
      setTimeout(() => setToast(null), 3000)
    } finally {
      setActionLoading(false)
    }
  }

  const handleClockOut = async () => {
    setActionLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      const { data: attendanceData, error: fetchError } = await supabase
        .from('attendance')
        .select('id')
        .eq('user_id', user.id)
        .gte('clock_in', today.toISOString())
        .lt('clock_in', tomorrow.toISOString())
        .is('clock_out', null)
        .single()

      if (fetchError) throw fetchError

      const { error } = await supabase
        .from('attendance')
        .update({ clock_out: new Date().toISOString() })
        .eq('id', attendanceData.id)

      if (error) throw error

      setToast({ message: '退勤を記録しました', variant: 'success' })
      setTimeout(() => setToast(null), 3000)
      await loadTodayAttendance(user.id)
    } catch (error: any) {
      setToast({ message: error.message || '退勤の記録に失敗しました', variant: 'error' })
      setTimeout(() => setToast(null), 3000)
    } finally {
      setActionLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '-'
    const date = new Date(isoString)
    return date.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">読み込み中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="max-w-md mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">勤怠管理</h1>
          <Button variant="ghost" onClick={handleLogout} size="sm">
            ログアウト
          </Button>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>今日の勤怠</CardTitle>
            <CardDescription>{new Date().toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">出勤時刻</span>
              <span className="text-lg font-semibold">{formatTime(attendance.clockIn)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">退勤時刻</span>
              <span className="text-lg font-semibold">{formatTime(attendance.clockOut)}</span>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Button
            onClick={handleClockIn}
            disabled={!attendance.canClockIn || actionLoading}
            size="lg"
            className="w-full"
          >
            <LogIn className="mr-2 h-5 w-5" />
            出勤
          </Button>
          <Button
            onClick={handleClockOut}
            disabled={!attendance.canClockOut || actionLoading}
            size="lg"
            variant="destructive"
            className="w-full"
          >
            <LogOut className="mr-2 h-5 w-5" />
            退勤
          </Button>
        </div>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

