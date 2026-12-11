# AGENTS.md — EkiMeet プロジェクト開発ルール

## 1. 開発環境・技術スタック
- **OS:** Windows (VS Code + OpenCode)
- **スタック:** Vite + React + TypeScript + Tailwind CSS + Lucide React (`lucide-react`)
- **構成:** 完全フロントエンド完結（外部API通信・APIキー・バックエンド不要）
- **デプロイ:** GitHub (`main` ブランチ単一運用) + Vercel

## 2. 絶対厳守の運用ルール
1. **ローカル開発サーバーの起動・常駐禁止**
   - `npm run dev`, `vite`, `vite preview` などの開発サーバーコマンドは**絶対に実行しない**こと（ポート占有・バックグラウンドプロセス残存防止のため、起動確認はユーザーが手動で行う）。
   - 動作確認は必ず `npx tsc --noEmit`（型チェック）、`npm run build`（本番ビルド）、および Node.js の単発検証スクリプト（`npx tsx scripts/validate-data.ts` 等）のみで完結させること。
2. **Git 操作の線引き**
   - 各フェーズの実装が完了し、`npx tsc --noEmit` および `npm run build` がエラーゼロで通過した区切りで、ローカルリポジトリへの `git add .` および `git commit -m "..."` までを自動実行すること。
   - `git push`、ブランチの強制操作（`--force` 等）、リモートへの操作は**絶対に行わない**こと。
3. **外部API・データ取得の安全性**
   - アプリ本体の実行時に外部API（Google Maps API や Overpass API 等）へ通信しないこと。
   - OSM（Overpass API）取得スクリプトは開発時の事前生成専用とし、1リクエストごとに 1.5〜2秒のスリープとリトライ処理を必ず実装すること。

## 3. デザイン規約（鉄道サインボード風ミニマルUI）
本アプリは「日本の鉄道案内サインと時刻表の機能美」をコンセプトとする。以下のトークンと禁止事項を厳守すること。

### カラーパレット
- **Canvas（全体背景）:** `#F6F6F4`
- **Surface（パネル・カード背景）:** `#FFFFFF`
- **Border（1px境界線）:** `#E2E2DF`
- **Ink Primary（主要文字・数値）:** `#141517`
- **Ink Muted（補足・路線名・ラベル）:** `#5C6066`
- **Signal Green（唯一のアクセント）:** `#007A4D`（ホバー時は `#006640`）
  - 1位バッジ、選択中のチップ・セグメント、メインCTA、モバイル下部固定バーにのみ限定使用すること。

### タイポグラフィ
- 和文: `'Noto Sans JP', sans-serif`（400 / 500 / 700）
- 欧文・数値: `'Inter', sans-serif`
- 所要時間・時間差・回数などの数値には必ず `tabular-nums`（等幅数字）を適用すること。

### 禁止事項（汎用AIテンプレート表現の排除）
- グラデーション背景、ドロップシャドウ（`shadow-md`, `shadow-lg` 等）は使用禁止。区切りは `1px solid #E2E2DF` と余白のみで行うこと。
- 角丸はシャープに統一（パネル `rounded-lg` / 8px、ボタン・入力欄・バッジ `rounded-md` / 6px）。`rounded-2xl` 等の過度な丸みは禁止。
- カード左端の太い装飾ボーダー（`border-l-4` 等）は禁止。
- 意味のない番号ラベル（`01 / 02`）、ALL CAPS の英語アイブロウラベル、見出しの1単語だけ色を変える装飾は禁止。
- カードごとの不要なホバー浮き上がりアニメーションや、セクションごとのフェードイン乱用は禁止。

## 4. ディレクトリ・命名規則
- 型定義は `src/types/transit.ts` に集約し、`any` 型の使用を禁止する。
- 静的データは `public/data/` 配下（`stations.json`, `edges.json`, `curated_spots.json`, `osm_stats.json`）に分離配置する。
