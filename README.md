# Eternal Decks

2–4 人的多人連線卡牌遊戲。前端 Angular、後端 NestJS + Socket.IO。

## 功能

- **即時多人對戰**：建立或加入房間，2–4 人滿員後開局，所有操作經由 Socket.IO 即時同步。
- **房間大廳**：房間列表即時顯示人數與狀態（等待中／遊戲中）。
- **回到遊戲**：開局後重新整理分頁，或回到房間列表再按「加入」，都能回到原本的遊戲；所有玩家都離線 30 秒後，房間與遊戲才會被清除。
- **權威伺服器**：遊戲規則與狀態只存在後端，前端只送出玩家意圖、渲染伺服器推送的結果；每位玩家收到的資料是個別產生的，他人手牌會被隱藏。
- **卡片動畫**：以 GSAP Flip 實作卡片、寶石與星星的移動動畫，伺服器推送的更新會排隊依序播放。

## 操作方法

畫面上方會顯示目前該做什麼（例如「請打出一張牌，或是使用愛心，或是生成水晶。」），當下可以操作的物件會以高亮標示。

| 操作 | 方式 |
| --- | --- |
| 出牌到場地 | 將手牌拖曳到可放置的場地上 |
| 出牌到河流區 | 將手牌拖曳到河流區，出牌後回合結束 |
| 選擇手牌 | 點擊手牌（可多選），例如生成寶石前先選好要打出的牌 |
| 使用能力牌 | 點擊能力牌上的 ✓ 按鈕 |
| 旋轉手牌 | 點擊一般牌上的旋轉按鈕 |
| 使用愛心、生成寶石 | 點擊高亮的愛心或寶石 |
| 選擇玩家、場上的牌、神獸、河流區的牌 | 能力或規則要求選擇時，點擊高亮的目標 |
| 確認、結束回合 | 點擊畫面上方出現的按鈕 |
| 放置標記 | 將玩家區的玩家標記拖曳到棋盤上任意位置，其他玩家也看得到 |
| 查看卡牌 | 滑鼠停在卡牌上約 1 秒，會顯示放大圖 |

## 技術

| 部分 | 技術 |
| --- | --- |
| 前端 | Angular 22（standalone 元件、signal）、SCSS、GSAP |
| 後端 | NestJS 11、Socket.IO 4、JWT 訪客登入 |
| 共用 | TypeScript、Nx monorepo |

## 專案結構

```
apps/
  frontend/          Angular 前端（port 4200）
  backend/           NestJS 後端（port 3000，REST 前綴 /api），遊戲規則與狀態在 src/game/
libs/
  shared-types/      前後端共用的型別與 enum（@shared/types）
```

### 架構重點

- **玩家狀態機**：遊戲流程以 State pattern 實作（`apps/backend/src/game/PlayerState/`）。每位玩家持有一個 `PlayerState`，基底類別的操作都是空實作，子類別只覆寫當下允許的操作，不合時機的操作自然會被忽略。
- **兩個推送頻道**：`updateGameData` 推送棋盤資料，`getAvailableMove` 推送目前可做的操作（提示訊息、按鈕、可選物件），前端據此決定哪些物件可以點擊。
- **規則與傳輸層分離**：`Game` 只發出事件，不碰 socket，由 `GameManagerService` 轉送給各玩家。

## 開始使用

需要 Node.js 與 npm。

```sh
npm install
```

在根目錄建立 `.env`：

```sh
JWT_SECRET=任意字串                    # 必填
FRONTEND_URL=http://localhost:4200     # 選填，CORS 來源
PORT=3000                              # 選填
```

分別啟動後端與前端：

```sh
npx nx serve backend
npx nx serve frontend
```

開啟 http://localhost:4200 。每個瀏覽器分頁是獨立的玩家，開 2–4 個分頁加入同一個房間即可開局。

## 建置

```sh
npx nx build frontend              # dist/apps/frontend
npx nx build backend               # dist/apps/backend
```

前端正式版連線的後端網址設定在 `apps/frontend/src/app/core/api-config.ts`。
