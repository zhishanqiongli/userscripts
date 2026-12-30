# Userscripts

我的 Tampermonkey 油猴脚本集合。每个脚本独立放在 `scripts/` 下的文件夹中，包含可安装脚本、说明和更新记录。

## 脚本列表

| 脚本 | 功能 | 当前版本 | 安装 |
| --- | --- | --- | --- |
| [Chat01 模型筛选器](scripts/chat01-model-filter/) | 在 Chat01 发现页按模型筛选公开问答卡片，兼容 SPA 站内跳转 | `1.1.3` | [安装](https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/chat01-model-filter/chat01-model-filter.user.js) |
| [v0 草稿会话清理器](scripts/v0-draft-chat-cleaner/) | 手动启动后逐条归档 v0 Draft 列表中的会话，支持数量上限、延迟和停止控制 | `0.2.0` | [安装](https://raw.githubusercontent.com/zhishanqiongli/userscripts/main/scripts/v0-draft-chat-cleaner/v0-draft-chat-cleaner.user.js) |

## 安装

1. 在浏览器中安装 Tampermonkey。
2. 打开上表的安装链接。
3. 在 Tampermonkey 安装页确认安装，然后刷新目标网站。

脚本本身包含 `@updateURL` 和 `@downloadURL`，后续更新由 Tampermonkey 按其设置检查。

## 目录结构

```text
.
├── README.md
├── LICENSE
└── scripts/
    ├── chat01-model-filter/
    │   ├── chat01-model-filter.user.js
    │   ├── README.md
    │   └── CHANGELOG.md
    └── v0-draft-chat-cleaner/
        ├── v0-draft-chat-cleaner.user.js
        ├── README.md
        └── CHANGELOG.md
```

## 脚本约定

- 每个脚本使用独立文件夹，文件夹名为小写 kebab-case。
- 可安装文件使用 `.user.js`，包含版本、匹配地址、安装地址和更新地址。
- 运行行为变化使用新的语义化版本；只调整元数据时也提升补丁版本，确保 Tampermonkey 能收到更新。
- 脚本不保存凭据，不在未说明的情况下发送用户数据。
- 每个脚本单独维护说明和更新记录；功能性变更同时创建对应标签和 Release。

## 旧仓库

原单脚本仓库 `chat01-model-filter` 已迁移到这里。旧仓库保留迁移桥接，让已经安装的 Tampermonkey 脚本能够切换到新地址；后续开发和更新只在本仓库进行。

## License

MIT
