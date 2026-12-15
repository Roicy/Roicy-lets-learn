# 题库来源与使用说明

本版收录 14 个科目，共 7,442 道练习。编写时下载了部分公开资料，用于选择知识点、核对概念和比对题单。题卡里的 `url` 指向相关章节、官方题页或选题大纲，联网时可打开延伸阅读。离线练习无需访问这些网站。

原有 425 题保留原编号，下表列出基础文件。1.3.0 另增 7,017 道练习，包括独立问答、选择辨析、案例任务及按规则演算的题目。部分题目共用材料、代码或模型，题数按独立作答和评分的任务统计。题目难度和自评标准供练习使用。[各科专题分布](COVERAGE.md)

| 题库文件 | 科目 | 数量 |
| --- | --- | ---: |
| [计算机基础](bank/base.json) | 操作系统、数据结构、计算机网络、数据库、计算机系统结构，各 25 道 | 125 |
| [编程语言与 AI](bank/advanced.json) | C++、Java、人工智能、强化学习，各 30 道 | 120 |
| [Hot 100](bank/hot.json) | 17 类算法专题 | 100 |
| [公考与智力](bank/public.json) | 行测 25 道、智力题 18 道、公共基础知识 22 道、申论 15 道 | 80 |

### 扩展题库

| 编题说明 | 新增练习 |
| --- | ---: |
| [系统基础](tools/bank/systems.md)覆盖操作系统、网络、数据库。SQL 题在本机内存数据库执行 | 1,425 |
| [语言与 AI](tools/bank/advanced.md)覆盖 C++、Java、AI、强化学习 | 1,980 |
| [算法和系统结构](tools/bank/algorithms.md)包含数据结构、体系结构与每道 Hot 100 的四项专项 | 1,505 |
| [行测](bank/apt-extra.json)含成语填空、类比、条件判断、图形叠加、资料分析与数量关系 | 528 |
| [智力题](bank/logic-extra.json)含约束求解、称量、路径、状态搜索、趣味推理等 | 520 |
| [公基](bank/public-extra.json)含知识线索、应用辨析、四项配对及行政地理 | 549 |
| [申论](bank/essay-extra.json)含 100 组模拟案例和 10 道独立长材料题 | 510 |

## 计算机基础

| 参考资料 | 选题范围 | 原资料许可 |
| --- | --- | --- |
| CyC2018 及贡献者的 [CS-Notes](https://github.com/CyC2018/CS-Notes/blob/master/README.md) | 操作系统、算法、网络协议、数据库 | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| krahets 及贡献者的 [Hello 算法](https://github.com/krahets/hello-algo/blob/main/README.md) | 线性结构、树、堆、图、查找 | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) |
| Lisa Yan 与加州大学伯克利分校课程团队的 [CS 61C Course Notes](https://github.com/61c-teach/course-notes/blob/main/myst.yml) | 数据表示、指令、处理器性能、缓存和并行 | [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/) |

两种 CC 许可都要求署名并限制商业使用。BY-NC-SA 对改编成果的分享有相同方式共享要求，BY-NC-ND 禁止分享改编版本。本项目根据这些知识点另行编写了问题、示例和解答。

## 编程语言、人工智能与强化学习

| 科目 | 核心参考资料 | 使用范围与许可 |
| --- | --- | --- |
| C++ | Standard C++ Foundation 与贡献者的 [C++ Core Guidelines](https://github.com/isocpp/CppCoreGuidelines/blob/master/CppCoreGuidelines.md) | 围绕资源管理、对象模型和并发编题。[仓库授权](https://github.com/isocpp/CppCoreGuidelines/blob/master/LICENSE)限个人或企业内部使用，未在此分发指南摘录。 |
| Java | Snailclimb 与贡献者的 [JavaGuide](https://github.com/Snailclimb/JavaGuide) | 覆盖语言基础、集合、并发和 JVM。仓库附 [Apache-2.0 许可](https://github.com/Snailclimb/JavaGuide/blob/main/LICENSE)，章节另有声明时请同时查阅。 |
| 人工智能 | Aston Zhang、Mu Li、Zachary C. Lipton、Alexander J. Smola 与社区贡献者的[《动手学深度学习》](https://github.com/d2l-ai/d2l-zh) | 涉及拟合、优化、网络结构和注意力机制。仓库附 [Apache-2.0 许可](https://github.com/d2l-ai/d2l-zh/blob/master/LICENSE)，书籍正文和出版版本的权利请另行核对。 |
| 强化学习 | Datawhale 社区的[《蘑菇书》](https://github.com/datawhalechina/easy-rl) | 涵盖决策过程、价值学习、策略优化等。原资料采用 [CC BY-NC-SA 4.0](https://github.com/datawhalechina/easy-rl/blob/master/LICENSE)。 |

各题还按主题链接到 [cppreference](https://en.cppreference.com/w/cpp/memory/shared_ptr.html)、[Java SE 8 API](https://docs.oracle.com/javase/8/docs/api/java/lang/Object.html)、[scikit-learn](https://scikit-learn.org/stable/modules/cross_validation.html)、[Transformers](https://huggingface.co/docs/transformers/kv_cache)、[Gymnasium](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/) 和 [Spinning Up](https://spinningup.openai.com/en/latest/algorithms/ppo.html)。语言特性、库接口和实现细节请结合相应版本阅读。

部分机器学习问题提供论文原址，包括 [LoRA](https://arxiv.org/abs/2106.09685)、[RAG](https://arxiv.org/abs/2005.11401)、[GAE](https://arxiv.org/abs/1506.02438) 和 [InstructGPT](https://arxiv.org/abs/2203.02155)。外部文档和论文仅作阅读指引，权利和许可归各来源分别管理。

## Hot 100

以[力扣官方学习计划](https://leetcode.cn/studyplan/top-100-liked/)为准，用 [ZeroJustMe 的 GitHub 题单](https://github.com/ZeroJustMe/leetcode-hot-100-solutions/blob/master/INDEX.md) 交叉核对分类和编号。2026 年 12 月 12 日核对时，两份索引均覆盖 17 类、100 个不同题号。官方题单后续可能调整。

题卡保留定位原题所需的题号、题名、分类、难度与链接。练习描述、思路、提示、复杂度分析和伪代码单独编写。伪代码用于回忆关键步骤，完整约束、样例和在线评测请查看每题的力扣链接。力扣题面与题解归相应权利人所有，核对时未在上述 GitHub 题单仓库根目录找到许可证，未收录其解法或代码。

## 公考与智力

编写时下载了[《江苏省2026年度考试录用公务员公共科目笔试考试大纲》](https://www.jszzb.gov.cn/tzgg/art/2025/art_4b4f6c1ef283b21741ec26bc3c0ecc30.html)，用其中的测查能力与题型作为选题框架，并补充智力题和公共基础知识。行测和申论的调研情境、数字、材料、参考作答均为模拟练习。申论要点供自评使用，未采用官方评分标准。

公共基础知识中的部分题目还直接链接到以下资料。

- 宪法常识参考外交部网站刊载的[《中华人民共和国宪法》](https://www.fmprc.gov.cn/ziliao_674904/zt_674979/dnzt_674981/qtzt/twwt/stflgf/202206/t20220606_10698959.html)。
- 公文文种和行文规则参考工业和信息化部网站刊载的[《党政机关公文处理工作条例》](https://www.miit.gov.cn/xwdt/szyw/art/2020/art_6afb8ee6d07540dcacccbeb47dbc0fd4.html)。
- 新发展理念相关题目参考国家发展改革委网站刊载的[《关于习近平经济思想若干重大理论观点的思考》](https://www.ndrc.gov.cn/wsdwhfz/202403/t20240329_1365346_ext.html)。
- 行政地理练习使用了 [modood 的省市对照数据](https://github.com/modood/Administrative-divisions-of-China/blob/master/dist/pc.json)核对城市归属。统计知识的延伸阅读见[国家统计局统计实务](https://www.stats.gov.cn/zs/tjws/)。

指向考试大纲的链接只说明选题范围，大纲不逐题提供练习答案。其他地区、年份和考试类别的要求可能不同，报考时请查阅对应的官方文件。以上网站资料按各自发布说明使用。

## 界面图标

界面使用 [Lucide](https://lucide.dev/) 图标。[随仓库保留的许可声明](src/lucide-LICENSE.txt)包含 ISC 条款及源自 Feather 的部分图标适用的 MIT 条款。
