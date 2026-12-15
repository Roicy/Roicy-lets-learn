# 系统基础扩展题库

从项目根目录执行 `node tools/bank/systems.mjs` 即可生成 [systems-extra.json](../../bank/systems-extra.json)。使用 Node.js 22.13 或以上版本，内置 SQLite 必须可用。无需下载资料、连接数据库或安装 npm 包。脚本只读取本目录的编题数据、链接索引和原有 [base.json](../../bank/base.json)，执行自检后只重写扩展题库。运行应用无需 SQLite。

| 科目 | 编号 | 主题数 | 原理问答 | 情境单选 | 对照辨析 | 推演 | 新增 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 操作系统 | os-1001 至 1475 | 27 | 110 | 110 | 110 | 145 | 475 |
| 计算机网络 | net-1001 至 1475 | 26 | 110 | 110 | 110 | 145 | 475 |
| 数据库 | db-1001 至 1475 | 28 | 110 | 110 | 110 | 145 | 475 |

### 编题数据与校验

[操作系统](systems-os.txt)、[计算机网络](systems-net.txt)、[数据库](systems-db.txt) 每门有 22 组概念，每组 5 个。每个概念分别编写问题、核心答法、应用情境与原理补充。原理问答练习主动回忆，情境单选从同主题候选项中识别机制，对照辨析要举例并解释两个概念的不同。三种练习会重访相同概念，以便检验是否能在不同场合使用。单选答案下标从 0 起，选项用确定性伪随机顺序排列。

组头用竖线分隔专题、链接代号、提示。正文依次为概念名、问题、原理、情境、补充，末尾可选专属链接代号。原有行序和各个算例的生成次序决定现有编号，维护时不要重排。新增题目应在现有三组完整生成流程之后安排独立编号，避免覆盖旧进度。

- **操作系统**有 30 道调度、30 道缺页、30 道磁头移动、30 道连续分配与 25 道安全状态题。代码模拟逐拍运行、页面驻留、寻道和分配轨迹，枚举资源安全序列。题设使用教学模型，实际操作系统可能采用其他机制。
- **计算机网络**有 50 道前缀与路由、35 道链路时延、30 道 TCP 序号与 30 道分片题。在相同网络场景中分别练习地址边界、瓶颈、单次请求与流水交付、缺口、重复和序号回绕、偏移与分片开销。非整数结果通常保留至小数点后三位。
- **数据库**有 75 道表达式、聚合和窗口查询，50 道连接与集合运算，20 道事务轨迹。脚本在 SQLite 内存库中逐题执行 SQL，包含空表、空值、全空组、重复键、并列值以及嵌套回滚。SQL 练习以题中注明的方言为准，其他数据库的默认空值排序等规则可能不同。

生成时检查旧题与新题的编号、题干唯一性，单选项互异及正确项与答案一致，必填字段、等级和链接格式。相同的题设可能用于多个计算目标，解答按对应目标单独生成。

### 取材与边界

原理部分优先参考本地研读的 [CS-Notes](https://github.com/CyC2018/CS-Notes) 与 [CS 61C](https://github.com/61c-teach/course-notes)。许可与出处见[资料总表](../../SOURCES.md)。以下资料用于核查具体语义和提供延伸阅读。

- 操作系统补充阅读包括 [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/) 和 [Linux man-pages](https://man7.org/linux/man-pages/)，分别用于教学模型与系统调用、线程、事件、进程统计等接口语义。
- 网络协议以 [RFC Editor](https://www.rfc-editor.org/) 发布的对应标准为参考，例如 [RFC 791](https://www.rfc-editor.org/rfc/rfc791)、[RFC 9293](https://www.rfc-editor.org/rfc/rfc9293)、[RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) 和 [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000)。
- 数据库补充参考 [PostgreSQL 文档](https://www.postgresql.org/docs/current/)、[MySQL 8.4 执行计划](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html)、[SQLite 查询](https://www.sqlite.org/lang_select.html)、[SQLite 保存点](https://www.sqlite.org/lang_savepoint.html)、[Redis 文档](https://redis.io/docs/latest/) 和 [Microsoft 缓存旁路模式](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside)。

题干、练习数据、计算代码和解析独立编写。[逐项链接索引](systems-refs.json) 保存参考网址，每张卡片附相应主题的一个阅读入口。链接所指内容由各作者与平台按各自条款发布，扩展包不收录其原文。
