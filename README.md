# 今年やりたい100のこと

毎年の「やりたい100のこと」を、登録して、計画して、できたら記録して、あとから見返せるWebアプリです。
サーバーを持たないので、何人使っても運営費は0円です。データは「使う人の端末」と「使う人自身のGoogleドライブ」に保存されます。

## ファイル

| ファイル | 役割 |
|---|---|
| index.html | アプリ本体 |
| manifest.webmanifest | ホーム画面に追加したときの名前・アイコン |
| sw.js | 電波がなくても開けるようにする仕組み |
| icon-192.png / icon-512.png | アイコン |
| privacy.html | プライバシーポリシー（Googleの審査で必要） |

## 公開の手順

### 1. GitHub Pagesに置く
1. GitHubで新しいリポジトリを作る（例：`yaritai100`、Public）
2. このフォルダのファイルを全部アップロード
3. Settings → Pages → Branch を `main` / `(root)` にして Save
4. 数分後、`https://tsukinopoke.github.io/yaritai100/` で開けるようになる

この時点で、端末保存だけのアプリとして使えます。

### 2. Googleドライブ保存をオンにする
1. https://console.cloud.google.com/ を開き、新しいプロジェクトを作る（例：yaritai100）
2. 「APIとサービス」→「ライブラリ」→ **Google Drive API** を検索して「有効にする」
3. 「APIとサービス」→「OAuth同意画面」（Google Auth Platform）
   - アプリ名：今年やりたい100のこと
   - ユーザーサポートメール：自分のGmail
   - 対象：**外部**
   - 連絡先メール：自分のGmail
4. 「データアクセス」→「スコープを追加」→ `.../auth/drive.file` にチェック
5. 「対象」→「テストユーザー」に自分（と試してもらう人）のGmailを追加
6. 「クライアント」→「クライアントを作成」
   - 種類：**ウェブアプリケーション**
   - 承認済みのJavaScript生成元：`https://tsukinopoke.github.io`
7. できた「クライアントID」（`xxxx.apps.googleusercontent.com`）をコピー
8. index.html の上のほうにある
   `const GOOGLE_CLIENT_ID='';`
   の `''` の中に貼って、GitHubにアップし直す

これで、テストユーザーに入れた人はGoogleドライブ保存が使えます。

### 3. みんなに公開する（あとでOK）
- OAuth同意画面の「対象」で「アプリを公開」を押す
- ホームページ：`https://tsukinopoke.github.io/yaritai100/`
- プライバシーポリシー：`https://tsukinopoke.github.io/yaritai100/privacy.html`
- drive.file は「このアプリが作ったファイルだけ」を扱う権限なので、重い審査は不要。ブランドの確認（数日）だけで公開できる見込み

## しくみのメモ
- 保存先：ドライブの「今年やりたい100のこと」フォルダに `data.json`、写真は「写真」フォルダにJPEGで入る（アプリがなくなってもドライブで見られる）
- 複数の端末で使っても、項目ごとに新しいほうが残るように合体させる
- 機種変更したときは、最初の画面で「前に使っていた → Googleでログインして戻す」
