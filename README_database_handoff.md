# 数据库对接说明文档

本文档用于指导管理端从当前 Mock 数据环境平滑切换到真实数据库（计划使用 Prisma 或类似 ORM）。

## 1. 数据层依赖现状
当前页面的数据获取已与 UI 解耦，完全依赖以下数据层文件：
- **Dashboard (/dashboard)** -> `src/lib/data/dashboard.ts`
- **Records (/records)** -> `src/lib/data/records.ts`

## 2. 待替换核心函数
接入真实数据库时，请优先重写并替换以下两个数据获取函数：
- `getDashboardData()`（位于 `dashboard.ts`）
- `getRecords()`（位于 `records.ts`）

## 3. 数据库连接所需信息
接手真实数据库时，需准备以下连接配置信息：
- **Database Type**（数据库类型，如 MySQL, PostgreSQL 等）
- **Host**（主机地址/IP）
- **Port**（端口号）
- **Database Name**（数据库名称）
- **Username**（用户名）
- **Password**（密码）
- **是否可远程访问**（需确认管理端服务器所在的 IP 是否有权限访问该数据库）

## 4. 数据表及字段映射
系统主要涉及以下三张核心业务表：

### `users` 表
- `userNfcid`: 用户 NFC ID (主键/唯一标识)
- `mail`: 邮箱
- `userName`: 用户名
- `bookCount`: 借阅数量

### `book` 表
- `bookNfcid`: 图书 NFC ID (主键/唯一标识)
- `name`: 书名
- `info`: 额外信息
- `isOut`: 是否已借出
- `place`: 存放位置
- `ISBN`: 国际标准书号

### `link` 表 (借阅记录)
- `id`: 记录 ID
- `time`: 借阅时间
- `userNfc`: 借阅人 NFC ID (关联 users)
- `bookNfc`: 图书 NFC ID (关联 book)
- `didReturn`: 是否已归还
- `returnTime`: 归还时间

## 5. Dashboard 真实数据口径
在重写 `getDashboardData()` 时，请遵循以下统计规则：
- **聚合规则**：按 `title` + `author` 进行聚合统计。
- **Title 取值**：优先使用 `book.name`，若为空则 Fallback 到 `info.name`。
- **Author 取值**：优先解析 `info.author`，若为空则显示 `Unknown`。
- **Summary 数据**：需要提供 `totalBooks`（总藏书量）、`borrowedBooks`（已借出数量）、`overdue`（逾期数量）。
- **Overdue (逾期)**：未来需直接由数据库查询计算得出。

## 6. Records 页需要的真实字段
在重写 `getRecords()` 时，列表数据需要联合查询出以下字段以供展示：
- `borrowTime`（对应 `link.time`）
- `userName`（对应 `users.userName`）
- `bookTitle`（对应 `book.name` 或 `info.name`）
- `status`（借阅状态）
- `returnTime`（对应 `link.returnTime`）

## 7. 接数据库前待确认事项 Checklist
- [ ] 确认选用并初始化目标 ORM 工具（如 Prisma）。
- [ ] 获取数据库真实连接凭证，并测试网络连通性。
- [ ] 确认 `users`、`book`、`link` 三张表的结构已在真实环境中创建完成。
- [ ] 确认 `book.info` 字段的具体数据结构（例如是否为 JSON 字符串，以便准确解析 `author` 和 `name`）。
- [ ] 明确逾期状态和借阅状态 `status` 的具体判定规则（如借出多少天算逾期），以供数据库计算。