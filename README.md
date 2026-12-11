# EkiMeet

首都圏の用途別 集合駅ファインダー。

EkiMeet は、複数人がそれぞれ異なる駅から集合する場所を「移動時間の公平性」「乗換の少なさ」「目的に合った周辺施設」から探すアプリです。居酒屋、カラオケ、カフェ・ランチ、映画、アミューズメント、ショッピング、公園などの目的を選ぶと、周辺の定番スポットデータも加味しておすすめの集合駅を提案します。

## 機能

- **おすすめモード**: 出発駅と目的から、移動時間のバランス・最速・乗換最少の観点で上位5駅を推薦
- **候補比較モード**: 指定した2〜5駅を、移動時間・時間差・乗換回数のみで並べ替えて比較
- **メンバー管理**: 2〜6名まで入力可能。追加時間で未収録駅からの移動も調整
- **保存グループ**: よく使う出発駅の組み合わせをブラウザの localStorage に保存・読み込み
- **共有URL**: 検索条件をURLクエリに同期。コピーして共有すると、相手が同じ条件で開ける
- **集合予定時刻**: Yahoo!乗換案内の到着時刻指定リンク、Googleマップ経路リンクと連携
- **周辺スポットリンク**: 駅周辺のGoogleマップ検索、スポット個別検索にワンクリックで移動

## 技術スタック

- [Vite](https://vitejs.dev/)
- [React](https://react.dev/) 19
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Lucide React](https://lucide.dev/)

## データクレジット

- **駅位置・路線ネットワーク**: 国土数値情報（国土交通省）鉄道データを参考に整理
- **施設統計・周辺スポット**: [OpenStreetMap](https://www.openstreetmap.org/) contributors ([ODbL](https://opendatacommons.org/licenses/odbl/))
- 所要時間は日中標準の概算値であり、ダイヤや運休状況により実際の所要時間と異なる場合があります

## scripts/ の使い方

### データ検証

```bash
node scripts/validate-data.mjs
# または
npm run validate
```

`public/data/` 配下の `stations.json` / `edges.json` / `osm_stats.json` / `curated_spots.json` を検証し、代表ケースの経路探索結果が正しいか確認します。CIやコミット前に実行してください。

WSL などで `node` コマンドが直接解決しない環境では、`npm run validate` を使うと package.json のスクリプト経由で同じ検証が実行されます。

### 静的データの再構築

```bash
node scripts/build-static-data.mjs
```

`scripts/sources/` の駅・エッジ・スポット定義から `public/data/` 配下の4ファイルを再生成します。駅や路線を追加・修正する際に使用します。

### OSM施設統計の取得

```bash
node scripts/fetch-osm-stats.mjs
```

OpenStreetMap の Overpass API から各駅半径700mの用途別施設件数を取得し、`public/data/osm_stats.json` を更新します。

**注意**: 本スクリプトは開発時の事前生成専用です。1駅ごとに2秒待機し、429/5xx には指数バックオフでリトライします。大量実行時は Overpass API の利用規約を守ってください。

## 開発・ビルド

```bash
# 型チェック
npx tsc --noEmit

# 本番ビルド
npm run build
```

本プロジェクトは完全フロントエンド完結です。アプリ実行時に外部APIへ通信することはありません。
