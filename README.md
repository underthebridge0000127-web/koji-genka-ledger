# 工事収支ノート（模擬システム）

工事ごとの **請負金額・実行予算・原価・入金・粗利** を管理する、建設業向け工事原価管理の模擬システムです。
Cloudflare（Workers + D1）に配置すると、データはクラウドに保存され、同じURLを開く人全員で共有できます。HTMLファイルを直接開いた場合はブラウザ内（localStorage）に保存されます。会社名・人名などのサンプルデータはすべて架空です。

## 主な機能

| 画面 | 内容 |
| --- | --- |
| ダッシュボード | 受注総額・原価累計・着地見込粗利・未入金残の集計、月別原価グラフ、要注意工事の一覧、工事別収支一覧 |
| 工事一覧・台帳 | 工事の登録／編集／削除、検索・状態での絞り込み、CSV出力 |
| 工事台帳（詳細） | 収支概要、実行予算（工種×原価区分）、原価明細、予算実績対比（区分別・工種別）、入金管理 |
| 原価入力 | 全工事横断の原価入力と検索（工事・月・区分・取引先） |
| マスタ | 得意先、取引先（既定の原価区分つき） |
| データ管理 | JSON バックアップ／復元、サンプルデータで初期化 |

画面左下に保存先（クラウド保存済み／ブラウザ内に保存）が表示されます。

## 計算ルール

- 金額はすべて税抜・円
- 予定粗利 = 請負金額 − 実行予算
- 現時点粗利 = 請負金額 − 原価累計
- 着地見込原価 = 工種×原価区分ごとに「実行予算」と「原価実績」の大きい方を合計
- 着地見込粗利 = 請負金額 − 着地見込原価
- 警告: 赤字見込み、粗利率10%未満の見込み、予算消化率90%超（施工中）、原価区分ごとの予算超過、実行予算未登録

## Cloudflare への配置

構成: 1 つの Worker が画面（`dist/`）を配信し、`/api/ledger` で D1 データベースに台帳データを保存します。
同時に編集して競合した場合は、後から保存した側に最新データを読み込み直して知らせます（楽観的排他）。

### 手元のパソコンから配置する（初回はこちらが簡単）

```bash
npm install
npx wrangler login                          # ブラウザで Cloudflare にログイン
npx wrangler d1 create koji-genka-ledger    # 表示された database_id を wrangler.jsonc に貼る
npx wrangler secret put BASIC_AUTH_PASS     # 画面を開くときのパスワード（ユーザー名は admin）
npm run deploy                              # ビルド → D1 のテーブル作成 → デプロイ
```

完了すると `https://koji-genka-ledger.<あなたのサブドメイン>.workers.dev` で開けます。
ユーザー名を変えたいときは `npx wrangler secret put BASIC_AUTH_USER` を実行します。
`BASIC_AUTH_PASS` を設定しないと、URL を知っている人は誰でも開けるので注意してください。

### GitHub へのプッシュで自動デプロイする

`.github/workflows/deploy.yml` が main へのプッシュでテストとデプロイを行います。リポジトリの Settings > Secrets and variables > Actions に次を登録してください。

| 種類 | 名前 | 値 |
| --- | --- | --- |
| Secret | `CLOUDFLARE_API_TOKEN` | Cloudflare の API トークン（「Workers を編集」テンプレート＋ D1 の編集権限） |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare のアカウント ID |
| Variable | `D1_DATABASE_ID` | `wrangler d1 create` で表示された ID |

パスワード（`BASIC_AUTH_PASS`）は上の `wrangler secret put` で一度設定すれば、以降のデプロイでも保持されます。

## 開発

```bash
npm install
npm run dev          # 開発サーバー
npm test             # 計算ロジックのテスト（Vitest）
npm run build        # dist/ に通常ビルド
npm run build:single # dist-single/index.html に 1 ファイルでビルド（ダブルクリックで開ける）
npm run cf:dev       # Cloudflare と同じ構成（Worker + ローカル D1）で起動 http://localhost:8787
                     # パスワードを試すときは .dev.vars に BASIC_AUTH_PASS=... を書く
```

技術構成: React 19 + TypeScript + Vite、Cloudflare Workers（静的アセット配信）+ D1。
