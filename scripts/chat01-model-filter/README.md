# Chat01 模型筛选器

一个用于 Chat01 发现页的 Tampermonkey 脚本。它按问答卡片左上角显示的模型名称筛选页面内容，不会调用 Chat01 的私有接口，也不会主动加载更多会话。

## 安装

- 当前版本：<https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/chat01-model-filter/chat01-model-filter.user.js>
- 固定版本 `v1.1.3`：<https://raw.githubusercontent.com/zhishanqiongli/userscripts/chat01-model-filter-v1.1.3/scripts/chat01-model-filter/chat01-model-filter.user.js>

安装或更新后，如果当前 Chat01 标签页此前已经打开，先刷新一次，让 Tampermonkey 按最新的整站匹配规则注入脚本。

## 功能

- 按模型多选筛选，显示每个模型当前已加载的卡片数量。
- 提供“全选”和“清空”，页面重新加载后保留上次选择。
- 自动识别网站后续新增的卡片。
- 从 Chat01 任意页面启动，通过 SPA 站内跳转到发现页时自动启用。
- 使用 Navigation API、`popstate`、`hashchange`、`pageshow` 和 MutationObserver 跟踪路由与卡片变化。
- 面板使用 Shadow DOM，样式与页面隔离，并适配深色模式和窄屏。
- 不发送网络请求，不收集分析数据；筛选条件只保存在 Chat01 站点的 `localStorage` 中。

## 工作方式

脚本只读取当前页面已经渲染出来的 DOM。Chat01 网站自己决定是否翻页、滚动加载或保留卡片；网站把新卡片加入页面后，脚本会重新统计并应用当前筛选条件。它不会为了某个模型主动翻页，也不会从其他页面预先抓取内容。

如果在模型筛选之外隐藏了部分问答，再取消筛选时，脚本只解除自己添加的隐藏类，不修改卡片原有内容和链接。

## 版本与迁移

- `v1.1.3`：迁移到 `zhishanqiongli/userscripts`，运行逻辑与 `v1.1.2` 相同。
- `v1.1.2`：扩大为 Chat01 整站匹配，修复从其他页面 SPA 跳到发现页时脚本没有注入的问题。
- `v1.1.1`：将 `v1.1.0` 的运行时改动完整退回 `v1.0.0`，并保留更新元数据。
- `v1.1.0`：已撤回；只匹配发现页 URL，SPA 跳转到发现页时无法启用。
- `v1.0.0`：最初交付的可用基线。

旧版历史和固定安装仍保留在归档仓库：<https://github.com/zhishanqiongli/chat01-model-filter/releases>

## 已知边界

- 网站调整发现页 DOM、模型标签或卡片地址后，脚本可能需要更新。
- 模型名称来自卡片标签，不读取回答正文，也不会判断回答质量。
- 筛选只影响当前已经加载的卡片；未请求到浏览器的卡片不在统计范围内。

## License

MIT
