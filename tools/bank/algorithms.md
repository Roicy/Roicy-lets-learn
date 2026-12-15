# 数据结构、计算机系统结构与 Hot 100 专项

在项目中运行 `node tools/bank/algorithms.mjs` 可离线重新生成 `bank/algorithms-extra.json`。使用 Node.js 22 或更高版本，不需要安装依赖。生成器读取原有的 `bank/base.json`、`bank/hot.json` 和本目录的四个 UTF-8 文本文件，不修改原题。变更已发放练习时要保留原顺序，不要让旧学习记录指向不同问题。

| 范围 | 新卡数 | 专题数 | 组织形式 |
| --- | ---: | ---: | --- |
| 数据结构 | 552 | 28 | 500 道按步骤推演的练习、52 道概念和情境问答 |
| 计算机系统结构 | 553 | 27 | 500 道体系结构模型练习、53 道概念和易错辨析 |
| Hot 100 | 400 | 17 | 原题各有输入推演、代码填空、变式、复杂度分析四张专项卡 |

数据结构与系统结构的前 500 张按专题、任务和输入结构生成。每个模型选用五种具有不同性质的情境，围绕五种操作独立提问，例如对同一组图数据分别求定点序列、松弛轨迹或最短路。讲解给出原理以及可对照的过程或关联练习。下标、位宽、缓存映射、初始状态和舍入模型按各题约定。静态性能计算是教学模型，不能直接当作实机测量结果。

两科手写面试题见 `algorithms-ds.txt` 与 `algorithms-arch.txt`，每行依次是专题、阅读索引、难度、标题、问题、回答、讲解、提示。数字阅读索引对应原始科目内的卡片编号，表示采用该题的延伸阅读链接。

`hot-labs.txt` 每行指定原题号、推演问题与答案、原伪代码中要遮盖的关键行（从零计）、变式问题与答案。`hot-cost.txt` 为每题逐一解释时间和空间代价。每张专项通过 `parent` 保留原始题号并用 `kind` 区分类型。变式附原题伪代码和复杂度用于比较，不是变式的直接提交实现。

## 参考范围

基础资料已保存在 [library/base](../../library/base/README.md)。数据结构参考 [Hello 算法](https://github.com/krahets/hello-algo)、[CS-Notes](https://github.com/CyC2018/CS-Notes) 与 [CP-Algorithms 专题索引](https://cp-algorithms.com/)。扩展专题含图最短路、最小生成树、字符串匹配、线段树、树状数组和静态区间查询，具体阅读地址随题提供。

系统结构主要参考 [Berkeley CS 61C 课程资料](https://github.com/61c-teach/course-notes) 与 [RISC-V RV32I 指令语义](https://docs.riscv.org/reference/isa/unpriv/rv32.html)。分支预测与缓存一致性使用简化的[饱和计数器](https://en.wikipedia.org/wiki/Branch_predictor)与 [MESI 状态转换](https://en.wikipedia.org/wiki/MESI_protocol)模型，题干会列出采用的具体规则。

Hot 100 分类、题号与原题地址沿用[本地核对过的目录](../../library/hot/README.md)。新增问答和模拟程序单独编写。参考链接供延伸阅读，各来源保留其自身许可。

## 校验

生成器核验必填字段、题号、难度、站点协议、题干和专项类型，检查新题与原题的 ID 和完整题干冲突。热题另检查 100 个父题各含四类专项、示例代码、复杂度和独立原因说明。结果由生成器按指定模型计算，手写题与伪代码没有在力扣在线评测。
