import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const url = request.nextUrl.clone()
  const isLoginPage = url.pathname === '/login'
  const isAdminPage = url.pathname.startsWith('/admin')
  const isDashboardPage = url.pathname === '/dashboard'

  // 未認証ユーザーをログインページにリダイレクト
  if (!user && !isLoginPage) {
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // 認証済みユーザーがログインページにアクセスした場合
  if (user && isLoginPage) {
    // プロフィールを取得してロールを確認
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role === 'admin') {
      url.pathname = '/admin/attendance'
    } else {
      url.pathname = '/dashboard'
    }
    return NextResponse.redirect(url)
  }

  // 認証済みユーザーのロールチェック
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const userRole = profile?.role

    // Admin ページに Employee がアクセスした場合
    if (isAdminPage && userRole !== 'admin') {
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }

    // Dashboard に Admin がアクセスした場合
    if (isDashboardPage && userRole === 'admin') {
      url.pathname = '/admin/attendance'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

