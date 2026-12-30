# v0 草稿会话清理器

一个用于 v0 Chats 列表的 Tampermonkey 脚本。点击 `Start` 后，脚本会从主列表顶部开始，逐条打开会话菜单并确认删除；可随时点击 `Stop` 停止。

## 安装

- 当前版本：<https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/v0-draft-chat-cleaner/v0-draft-chat-cleaner.user.js>
- 固定版本 `v0.2.0`：<https://raw.githubusercontent.com/zhishanqiongli/userscripts/v0-draft-chat-cleaner-v0.2.0/scripts/v0-draft-chat-cleaner/v0-draft-chat-cleaner.user.js>

## 使用

1. 打开 v0 的 Chats 页面，并按 `Draft` 筛选。
2. 页面右下角会出现清理面板，先设置本次最多处理的数量和操作间隔。
3. 点击 `Start`。脚本会处理主列表当前最上方的可见会话，处理完一条后再进入下一条。
4. 如需中止，点击 `Stop`。再次启动时，本次计数会从零开始。

建议先用 `Max = 5` 试跑，确认筛选范围和界面行为符合预期后再调大。

## 行为与边界

- v0 的“删除”实际会先把会话移入归档，归档的会话将在 30 天后永久删除。
- 脚本只操作当前页面已经渲染出来的主列表，不调用 v0 私有接口，也不发送网络请求。
- 脚本通过按钮文本和 DOM 结构识别菜单与确认弹窗；v0 调整界面或改变中英文文案后可能需要更新。
- 自动化仅在手动启动后运行，并带有数量上限、延迟和停止按钮。
- 页面重新渲染期间，脚本会等待菜单、确认框和列表进入下一步所需状态，不依赖固定次数重试。

## 版本

- `v0.2.0`：改为等待页面状态的串行流程，增加可配置上限、延迟、运行状态和停止控制。
- `v0.1.0`：基于固定定时器的初版原型；页面重渲染时可能误判列表为空。

## License

MIT
