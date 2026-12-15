# C++、Java、AI 和强化学习扩展题

在项目根目录运行 `node tools/bank/advanced.mjs`。脚本读取此目录的 UTF-8 文本与原有 `bank/advanced.json`，只覆盖 `bank/advanced-extra.json`。生成时不需要联网或第三方依赖。原有题目和编号保持不变。不要重排文本行，它们的顺序关联到已有学习记录。

| 学科 | 新增编号 | 专题 | 单选 | 简答与计算 |
| --- | --- | ---: | ---: | ---: |
| C++ | cpp-1001 至 cpp-1500 | 26 | 160 | 340 |
| Java | java-1001 至 java-1500 | 27 | 160 | 340 |
| AI | ai-1001 至 ai-1500 | 27 | 160 | 340 |
| 强化学习 | rl-1001 至 rl-1480 | 24 | 160 | 320 |

## 内容与复现

- 每科 1001 至 1320 使用 `advanced-科目代码.txt` 与 `advanced-practice.txt`。每个主题包含四项易混淆概念，各自有场景、机制说明和错误说法。练习依次涵盖场景识别、纠正误解、独立应用案例和多项知识辨析。原始文本含刻意设置的错误干扰项，学习时以生成题库的正确答案与解析为准。
- 每科 1321 至 1480 为两段式练习。C++、Java 先计算代码对数据的改变，再推导另一个表达式。AI 与强化学习先完成条件变换或中间估计，再做独立的评价、决策或更新。每组配对均使用不同的前后操作组合。中间量保留到最终计算，近似数显示到小数点后最多五位。代码以 C++20 与 Java 21 约定解释，Node 负责按这些示例的语义计算，并未调用原生编译器逐题执行。
- 三科 1481 至 1500 从 `advanced-interview.txt` 加入独立的深入问答，涉及值类别和模板、JVM 和容器内部实现、大模型训练推理与检索。
- 脚本使用固定种子的选择题乱序。生成过程检查编号范围、题干、标题、字段、引用和选项。题号与标题在各科内固定。扩展题按主题相关联，复习可使用随机顺序穿插不同主题以减少相邻题提示。

## 参考资料

基础背景材料和上游许可见 [本地资料说明](../../library/advanced/README.md)。扩展内容结合下列公开规范、课程和论文自行编写。卡片上的链接用于延伸阅读，部分链接指向所在主题的章节或索引。数值、示例、干扰项与案例解法为练习设计，不代表官方题目。原参考资料不随题库打包。

- C++ 参阅 [cppreference 语言说明](https://en.cppreference.com/w/cpp/language.html)、[模板实参推导](https://en.cppreference.com/w/cpp/language/template_argument_deduction.html)、[算法](https://en.cppreference.com/w/cpp/algorithm.html) 和 [并发支持](https://en.cppreference.com/w/cpp/thread.html)。
- Java 参阅 [Java 21 语言规范](https://docs.oracle.com/javase/specs/jls/se21/html/index.html)、[虚拟机规范](https://docs.oracle.com/javase/specs/jvms/se21/html/index.html)、[G1](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html) 与 [OpenJDK 集合实现](https://github.com/openjdk/jdk/tree/master/src/java.base/share/classes/java/util)。实现细节可能随版本变化。
- AI 参阅 [scikit-learn 指南](https://scikit-learn.org/stable/user_guide.html)、[动手学深度学习](https://zh.d2l.ai/)、[Hugging Face 推理优化](https://huggingface.co/docs/transformers/en/llm_optims)、[FlashAttention](https://arxiv.org/abs/2205.14135)、[分组查询注意力](https://arxiv.org/abs/2305.13245)、[检索增强综述](https://arxiv.org/abs/2312.10997)。
- 强化学习参阅 [Easy RL](https://github.com/datawhalechina/easy-rl)、[Spinning Up](https://spinningup.openai.com/en/latest/spinningup/rl_intro.html)、[Gymnasium 时限处理](https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/)、[Rainbow](https://arxiv.org/abs/1710.02298)、[事后回放](https://arxiv.org/abs/1707.01495)、[保守 Q 学习](https://arxiv.org/abs/2006.04779) 与 [偏好反馈训练](https://arxiv.org/abs/2203.02155)。
