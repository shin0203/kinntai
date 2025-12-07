# 勤怠管理アプリ

自社専用の勤怠管理システムです。Next.js、Tailwind CSS、shadcn/ui、Supabase を使用して構築されています。

## 技術スタック

- **Next.js 14** (App Router)
- **Tailwind CSS**
- **shadcn/ui**
- **Supabase** (Auth, Database)
- **TypeScript**

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Supabase の設定

1. [Supabase](https://supabase.com) でプロジェクトを作成
2. `.env.local` ファイルを作成し、以下の環境変数を設定：

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Supabase データベースのセットアップ

Supabase の SQL Editor で以下の SQL を実行してください：

```sql
-- profiles テーブルの作成
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- attendance テーブルの作成
CREATE TABLE attendance (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clock_in TIMESTAMP WITH TIME ZONE NOT NULL,
  clock_out TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS (Row Level Security) の有効化
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- profiles テーブルのポリシー
-- 全員が自分のプロフィールを読める
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- 全員が自分のプロフィールを更新できる
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Admin のみが全プロフィールを読める
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin のみがプロフィールを作成できる
CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin のみがプロフィールを削除できる
CREATE POLICY "Admins can delete profiles"
  ON profiles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- attendance テーブルのポリシー
-- 全員が自分の勤怠データを読める
CREATE POLICY "Users can view own attendance"
  ON attendance FOR SELECT
  USING (auth.uid() = user_id);

-- 全員が自分の勤怠データを挿入できる
CREATE POLICY "Users can insert own attendance"
  ON attendance FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 全員が自分の勤怠データを更新できる
CREATE POLICY "Users can update own attendance"
  ON attendance FOR UPDATE
  USING (auth.uid() = user_id);

-- Admin のみが全勤怠データを読める
CREATE POLICY "Admins can view all attendance"
  ON attendance FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

### 4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開いてください。

## 機能

### 従業員 (Employee)

- ログイン
- 出勤・退勤の記録
- 当日の勤怠状況の確認

### 管理者 (Admin)

- ログイン
- 勤怠一覧の閲覧（日付フィルター付き）
- ユーザー管理（追加・削除）

## デプロイ手順（初心者向け）

このセクションでは、アプリケーションを Vercel にデプロイする手順を詳しく説明します。

### 前提条件

- GitHub アカウント（まだ持っていない場合は [GitHub](https://github.com) で作成）
- Supabase アカウント（まだ持っていない場合は [Supabase](https://supabase.com) で作成）
- Vercel アカウント（まだ持っていない場合は [Vercel](https://vercel.com) で作成）

---

## ステップ 1: Supabase プロジェクトの作成と設定

### 1-1. Supabase プロジェクトを作成

1. [Supabase](https://supabase.com) にアクセス
2. 「Start your project」または「New Project」をクリック
3. GitHub アカウントでログイン（初回の場合）
4. 「New Project」をクリック
5. 以下の情報を入力：
   - **Name**: プロジェクト名（例: `kinntai-app`）
   - **Database Password**: 強力なパスワードを設定（必ずメモしておく）
   - **Region**: 最寄りのリージョンを選択（例: `Northeast Asia (Tokyo)`）
6. 「Create new project」をクリック
7. プロジェクトの作成完了まで 2-3 分待つ

### 1-2. Supabase の API キーを取得

1. プロジェクトが作成されたら、左側のメニューから「Settings」（⚙️ アイコン）をクリック
2. 「API」をクリック
3. 以下の情報をコピーしてメモ帳などに保存：
   - **Project URL**（例: `https://xxxxxxxxxxxxx.supabase.co`）
   - **anon public** キー（`eyJhbGc...` で始まる長い文字列）

### 1-3. データベースのセットアップ

1. 左側のメニューから「SQL Editor」をクリック
2. 「New query」をクリック
3. 以下の SQL をコピー＆ペースト：

```sql
-- profiles テーブルの作成
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- attendance テーブルの作成
CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  clock_in TIMESTAMP WITH TIME ZONE NOT NULL,
  clock_out TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS (Row Level Security) の有効化
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- profiles テーブルのポリシー
-- 全員が自分のプロフィールを読める
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- 全員が自分のプロフィールを更新できる
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Admin のみが全プロフィールを読める
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin のみがプロフィールを作成できる
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
CREATE POLICY "Admins can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Admin のみがプロフィールを削除できる
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
CREATE POLICY "Admins can delete profiles"
  ON profiles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- attendance テーブルのポリシー
-- 全員が自分の勤怠データを読める
DROP POLICY IF EXISTS "Users can view own attendance" ON attendance;
CREATE POLICY "Users can view own attendance"
  ON attendance FOR SELECT
  USING (auth.uid() = user_id);

-- 全員が自分の勤怠データを挿入できる
DROP POLICY IF EXISTS "Users can insert own attendance" ON attendance;
CREATE POLICY "Users can insert own attendance"
  ON attendance FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 全員が自分の勤怠データを更新できる
DROP POLICY IF EXISTS "Users can update own attendance" ON attendance;
CREATE POLICY "Users can update own attendance"
  ON attendance FOR UPDATE
  USING (auth.uid() = user_id);

-- Admin のみが全勤怠データを読める
DROP POLICY IF EXISTS "Admins can view all attendance" ON attendance;
CREATE POLICY "Admins can view all attendance"
  ON attendance FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );
```

4. 「Run」ボタンをクリック（または `Ctrl + Enter` / `Cmd + Enter`）
5. 「Success. No rows returned」というメッセージが表示されれば成功

### 1-4. 初回管理者ユーザーの作成（重要）

アプリをデプロイした後、最初の管理者ユーザーを作成する必要があります。

#### 方法 A: Supabase の UI から作成（推奨）

1. Supabase の左側メニューから「Authentication」をクリック
2. 「Users」タブをクリック
3. 「Add user」→「Create new user」をクリック
4. 以下の情報を入力：
   - **Email**: 管理者のメールアドレス（例: `admin@example.com`）
   - **Password**: パスワード（6文字以上）
   - **Auto Confirm User** や **Confirm email** などのチェックボックスがあれば ✅ チェックを入れる
   - チェックボックスが見つからない場合は、そのまま進みます（後で SQL で確認状態にします）
5. 「Create user」をクリック
6. 作成されたユーザーの **UUID**（`id` 列の値）をコピー
7. 「SQL Editor」に戻る
8. 以下の SQL を実行（`YOUR_USER_UUID` を先ほどコピーした UUID に置き換える）：

```sql
-- ユーザーを確認済みにする（メール確認をスキップ）
UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE id = 'YOUR_USER_UUID';

-- profiles テーブルに管理者として追加
INSERT INTO profiles (id, email, name, role)
VALUES ('YOUR_USER_UUID', 'admin@example.com', '管理者', 'admin');
```

**注意**: 
- `YOUR_USER_UUID` と `admin@example.com` を実際の値に置き換えてください
- 2つの SQL 文を順番に実行してください

#### 方法 B: SQL で直接作成（上級者向け）

1. 「SQL Editor」を開く
2. 以下の SQL を実行（メールアドレスとパスワードを変更してください）：

```sql
-- ユーザーを作成（Supabase の auth.users テーブルに直接挿入）
-- 注意: この方法は Supabase のバージョンによっては動作しない場合があります
DO $$
DECLARE
  new_user_id UUID;
BEGIN
  -- ユーザーを作成（実際には Supabase Auth API を使用することを推奨）
  -- ここでは方法 A を推奨します
END $$;
```

**推奨**: 方法 A を使用してください。方法 B は複雑で、Supabase のバージョンによって動作しない場合があります。

---

## ステップ 2: ローカル環境での動作確認

### 2-1. プロジェクトのクローン（GitHub から取得した場合）

```bash
git clone https://github.com/your-username/kinntai.git
cd kinntai
```

### 2-2. 依存関係のインストール

```bash
npm install
```

### 2-3. 環境変数の設定

1. プロジェクトのルートディレクトリに `.env.local` ファイルを作成
2. 以下の内容を記述（`your_supabase_project_url` と `your_supabase_anon_key` を実際の値に置き換える）：

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

**重要**: `.env.local` ファイルは Git にコミットしないでください（`.gitignore` に含まれています）

### 2-4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開き、ログイン画面が表示されることを確認してください。

---

## ステップ 3: GitHub にプッシュ

### 3-1. Git リポジトリの初期化（まだの場合）

```bash
git init
```

### 3-2. GitHub でリポジトリを作成

1. [GitHub](https://github.com) にログイン
2. 右上の「+」→「New repository」をクリック
3. 以下の情報を入力：
   - **Repository name**: `kinntai`（任意の名前）
   - **Description**: 「勤怠管理アプリ」（任意）
   - **Visibility**: Public または Private を選択
4. 「Create repository」をクリック
5. 表示される URL をコピー（例: `https://github.com/your-username/kinntai.git`）

### 3-3. ファイルをコミットしてプッシュ

```bash
# すべてのファイルをステージング
git add .

# コミット
git commit -m "Initial commit: 勤怠管理アプリ"

# リモートリポジトリを追加（YOUR_REPO_URL を実際の URL に置き換える）
git remote add origin https://github.com/your-username/kinntai.git

# メインブランチにプッシュ
git branch -M main
git push -u origin main
```

**注意**: `.env.local` ファイルはコミットされません（`.gitignore` に含まれているため）

---

## ステップ 4: Vercel にデプロイ

### 4-1. Vercel アカウントの作成

1. [Vercel](https://vercel.com) にアクセス
2. 「Sign Up」をクリック
3. 「Continue with GitHub」をクリックして GitHub アカウントでログイン
4. 必要に応じて権限を許可

### 4-2. プロジェクトのインポート

1. Vercel のダッシュボードで「Add New...」→「Project」をクリック
2. 「Import Git Repository」から先ほど作成した GitHub リポジトリを選択
3. 「Import」をクリック

### 4-3. プロジェクト設定

1. **Framework Preset**: `Next.js` が自動選択されていることを確認
2. **Root Directory**: `./` のまま（変更不要）
3. **Build Command**: `npm run build`（自動入力されているはず）
4. **Output Directory**: `.next`（自動入力されているはず）
5. 「Environment Variables」セクションを展開

### 4-4. 環境変数の設定（重要）

以下の2つの環境変数を追加：

1. **NEXT_PUBLIC_SUPABASE_URL**
   - **Value**: Supabase の Project URL（ステップ 1-2 で取得した値）
   - **Environment**: Production, Preview, Development すべてにチェック

2. **NEXT_PUBLIC_SUPABASE_ANON_KEY**
   - **Value**: Supabase の anon public キー（ステップ 1-2 で取得した値）
   - **Environment**: Production, Preview, Development すべてにチェック

### 4-5. デプロイの実行

1. 「Deploy」ボタンをクリック
2. デプロイが完了するまで 2-3 分待つ
3. 「Congratulations!」というメッセージが表示されたら成功
4. 「Visit」ボタンをクリックしてアプリにアクセス

### 4-6. デプロイ後の確認

1. デプロイされた URL（例: `https://kinntai.vercel.app`）にアクセス
2. ログイン画面が表示されることを確認
3. ステップ 1-4 で作成した管理者アカウントでログイン
4. 管理者画面が表示されれば成功！

---

## トラブルシューティング

### エラー: "Invalid API key"

- **原因**: 環境変数が正しく設定されていない
- **解決方法**: 
  1. Vercel のダッシュボードで「Settings」→「Environment Variables」を確認
  2. 値が正しく入力されているか確認
  3. 再デプロイを実行

### エラー: "relation 'profiles' does not exist"

- **原因**: Supabase のデータベースセットアップが完了していない
- **解決方法**: ステップ 1-3 の SQL を実行しているか確認

### ログインできない

- **原因**: 初回管理者ユーザーが作成されていない
- **解決方法**: ステップ 1-4 を実行して管理者ユーザーを作成

### デプロイが失敗する

- **原因**: ビルドエラーや依存関係の問題
- **解決方法**:
  1. ローカルで `npm run build` を実行してエラーを確認
  2. `package.json` の依存関係が正しいか確認
  3. Vercel のデプロイログを確認

### 環境変数が反映されない

- **原因**: 環境変数の設定後に再デプロイしていない
- **解決方法**: Vercel のダッシュボードで「Redeploy」を実行

---

## デプロイ後の運用

### 新しいユーザーの追加

1. デプロイされたアプリに管理者アカウントでログイン
2. 「ユーザー管理」画面に移動
3. 「ユーザー追加」ボタンをクリック
4. 必要な情報を入力して追加

### カスタムドメインの設定（オプション）

1. Vercel のダッシュボードでプロジェクトを選択
2. 「Settings」→「Domains」をクリック
3. ドメイン名を入力
4. 表示される DNS 設定をドメイン提供者に設定

---

## ライセンス

このプロジェクトは自社専用です。

