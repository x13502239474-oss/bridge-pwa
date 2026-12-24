# Code Review Guidelines

## Blocking Failures (Must Fix Before Merge)
1. **规则引擎违规**：破坏 52 张牌唯一性、顺时针行动、跟牌铁律、庄家/首攻/明手摊牌时机或复式计分公式。
2. **AI 公平性违规**：AI 路径读取未摊开的暗牌（绕过 `buildVisibleState`）或虚构超出实际能力的算法标签。
3. **教学内容错误**：牌例重复/缺张、HCP 算错、非法叫牌序列或与自然叫牌入门体系冲突。
4. **部署与离线破坏**：引入根绝对路径导致 GitHub Pages 子路径 404，或破坏 PWA `manifest.webmanifest` / `sw.js` 生成。

## Evidence & Scope Rules
- 每条评审意见必须附带精确 `file:line` 证据与触发路径。
- 跳过 `scripts/check.sh` 已自动检查的类型、单测与构建问题，聚焦逻辑边界与用户体验。
- 纯代码风格类 Nit 最多列出 5 条。
