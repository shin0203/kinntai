'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Toast } from '@/components/ui/toast'
import { LogOut, Users } from 'lucide-react'
import Link from 'next/link'

interface AttendanceRecord {
  id: number
  user_name: string
  clock_in: string
  clock_out: string | null
}

export default function AdminAttendancePage() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0])
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (!loading) {
      loadAttendance()
    }
  }, [dateFilter])

  const checkAuth = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      router.push('/dashboard')
      return
    }

    setLoading(false)
  }

  const loadAttendance = async () => {
    try {
      const selectedDate = new Date(dateFilter)
      selectedDate.setHours(0, 0, 0, 0)
      const nextDay = new Date(selectedDate)
      nextDay.setDate(nextDay.getDate() + 1)

      const { data, error } = await supabase
        .from('attendance')
        .select(`
          id,
          clock_in,
          clock_out,
          profiles!user_id (
            name
          )
        `)
        .gte('clock_in', selectedDate.toISOString())
        .lt('clock_in', nextDay.toISOString())
        .order('clock_in', { ascending: false })

      if (error) throw error

      const formattedData: AttendanceRecord[] = (data || []).map((item: any) => ({
        id: item.id,
        user_name: item.profiles?.name || '不明',
        clock_in: item.clock_in,
        clock_out: item.clock_out,
      }))

      setAttendance(formattedData)
    } catch (error: any) {
      console.error('Error loading attendance:', error)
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
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">勤怠一覧</h1>
          <div className="flex gap-2">
            <Link href="/admin/users">
              <Button variant="outline" size="sm">
                <Users className="mr-2 h-4 w-4" />
                ユーザー管理
              </Button>
            </Link>
            <Button variant="ghost" onClick={handleLogout} size="sm">
              <LogOut className="mr-2 h-4 w-4" />
              ログアウト
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>勤怠データ</CardTitle>
            <CardDescription>
              <div className="mt-4">
                <label htmlFor="date" className="text-sm font-medium mr-2">
                  日付:
                </label>
                <Input
                  id="date"
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-auto inline-block"
                />
              </div>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>従業員名</TableHead>
                    <TableHead>出勤時刻</TableHead>
                    <TableHead>退勤時刻</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendance.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        データがありません
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendance.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="font-medium">{record.user_name}</TableCell>
                        <TableCell>{formatTime(record.clock_in)}</TableCell>
                        <TableCell>{formatTime(record.clock_out)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

