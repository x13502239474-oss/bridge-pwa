# bridge-pwa

唯一确定性验收命令：

```bash
bash scripts/check.sh
```

隐性约束：
- GitHub Pages 子路径部署依赖相对路径（`VITE_BASE_PATH=./`）与 `HashRouter`；禁止在 `index.html`、`manifest` 或静态资源中引入根绝对路径（`/assets/...`）。
- AI 层只能通过 `buildVisibleState(state)` 读取合法公开信息，禁止读取对手或未摊明手的隐藏手牌。
- 教学与训练牌例须保持 52 张牌无重复、每家 13 张，并与本学院自然叫牌入门体系（五张高花 + 12–14 点均型 1NT）一致。
- 纯前端离线运行，数据保存在浏览器 `IndexedDB` 与 `localStorage`，不依赖外部后端或 API。
