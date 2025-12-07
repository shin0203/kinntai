# 勤怠管理アプリ 開発ガイド（Cursor 用）
##docs内にある要件定義・基本設計・詳細設計必ず読んで矛盾が起きないように開発して

# 技術スタック
- Next.js 14（App Router）
- Tailwind CSS
- shadcn/ui
- Supabase (Auth, Database)
- Vercel デプロイ

## ディレクトリ構成（生成してほしい構成）
/app
  /login
  /dashboard
  /admin/attendance
  /admin/users
/components
/lib
  supabase.ts
/styles

## 実装要件
- ログイン後、role に応じてリダイレクト
- Employee → /dashboard
- Admin → /admin/attendance

## Supabase
- Auth: email & password
- Table: profiles, attendance

## UI
- スマホ対応
- shadcn/ui を積極利用
- ボタンは大きくタップしやすく

## デプロイ
- GitHub push → Vercel 自動デプロイ
```
