/** 仅保存公开入口和独立编写的检索元数据。选课依据与课程页核验方法见 docs/knowledge/course-catalog.md。 */
export const sources = {
  cs: "ossu/computer-science",
  csdiy: "PKUFlyingPig/cs-self-learning",
  video: "Developer-Y/cs-video-courses",
  math: "ossu/math",
  bio: "ossu/bioinformatics",
  ds: "ossu/data-science",
  ebooks: "EbookFoundation/free-programming-books",
} as const;

function course(title: string, url: string, tags: string, refs: (keyof typeof sources)[],
  level: "beginner" | "intermediate", language: "zh" | "en", evidence: string) {
  return { title, url, tags: tags.split("|"), refs, level, language, markers: evidence.split("|") };
}

export type Course = ReturnType<typeof course>;

export const courses: Course[] = [
  course("哈佛 CS50P · Python 编程", "https://cs50.harvard.edu/python/",
    "Python|CS50P|Python 编程", ["csdiy", "video"], "beginner", "en", "Programming with Python|Final Project"),
  course("哈佛 CS50x · 计算机科学导论", "https://cs50.harvard.edu/x/",
    "CS50|CS50x|计算机科学导论|计算机入门|计算机科学入门", ["csdiy", "video"], "beginner", "en", "CS50x|Data Structures"),
  course("哈佛 CS50 AI · Python 人工智能", "https://cs50.harvard.edu/ai/",
    "人工智能|CS50 AI|CS50AI|人工智能导论|artificial intelligence", ["csdiy", "video"], "intermediate", "en", "Artificial Intelligence with Python|Neural Networks"),
  course("fast.ai · 深度学习实践", "https://course.fast.ai/",
    "深度学习|fast.ai|计算机视觉|deep learning", ["video"], "intermediate", "en", "Practical Deep Learning|Convolutions"),
  course("赫尔辛基大学 · 全栈公开课", "https://fullstackopen.com/zh/",
    "全栈|React|Node.js|NodeJS|GraphQL|full stack|全栈开发|前端开发", ["cs", "video"], "intermediate", "zh", "全栈公开课|开始课程"),
  course("MIT Missing Semester · 开发工具", "https://missing.csail.mit.edu/",
    "Missing Semester|Shell|Git|命令行|Linux 工具|版本控制", ["cs", "csdiy", "video"], "beginner", "en", "Syllabus|Shell"),
  course("MIT 18.01SC · 单变量微积分", "https://ocw.mit.edu/courses/18-01sc-single-variable-calculus-fall-2010/",
    "微积分|单变量微积分|高等数学|高数|导数|定积分|calculus|18.01SC", ["cs"], "beginner", "en", "Single Variable Calculus|Problem Sets"),
  course("MIT 18.02SC · 多变量微积分", "https://ocw.mit.edu/courses/18-02sc-multivariable-calculus-fall-2010/",
    "多变量微积分|多元微积分|重积分|偏导数|向量微积分|Multivariable Calculus|18.02SC", ["math", "ds"], "intermediate", "en", "Multivariable Calculus|Problem Sets"),
  course("MIT 18.03SC · 微分方程", "https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/",
    "常微分方程|微分方程|Differential Equations|18.03SC", ["math", "bio"], "intermediate", "en", "Differential Equations|Problem Sets"),
  course("MIT 18.06SC · 线性代数", "https://ocw.mit.edu/courses/18-06sc-linear-algebra-fall-2011/",
    "线性代数|线代|矩阵运算|特征值|linear algebra|18.06SC", ["math", "cs", "ds", "bio", "video"], "beginner", "en", "Linear Algebra|Problem Sets"),
  course("MIT 6.042J · 计算机数学", "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/",
    "离散数学|计算机数学|组合数学|图论|discrete mathematics|6.042J", ["math", "cs", "video"], "intermediate", "en", "Mathematics for Computer Science|Assignments"),
  course("MIT 6.006 · 算法导论", "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/",
    "数据结构|算法导论|基础算法|数据结构与算法|算法设计|排序算法|动态规划|算法入门|哈希表|algorithms|6.006", ["video", "csdiy"], "intermediate", "en", "Introduction to Algorithms|Assignments"),
  course("动手学深度学习 · 中文版", "https://zh.d2l.ai/",
    "深度学习|PyTorch|卷积神经网络|神经网络|深度学习实战|deep learning|d2l", ["ebooks"], "intermediate", "zh", "动手学深度学习|卷积神经网络"),
  course("Google · 机器学习速成课程", "https://developers.google.com/machine-learning/crash-course?hl=zh-cn",
    "机器学习|线性回归|逻辑回归|machine learning|过拟合|监督学习", ["ebooks"], "beginner", "zh", "机器学习速成课程|逻辑回归"),
  course("MIT 7.01SC · 生物学基础", "https://ocw.mit.edu/courses/7-01sc-fundamentals-of-biology-fall-2011/",
    "生物学|遗传学|细胞生物学|分子生物学|生物化学|biology|7.01SC", ["bio"], "beginner", "en", "Fundamentals of Biology|Problem Sets"),
  course("MIT 5.111SC · 化学原理", "https://ocw.mit.edu/courses/5-111sc-principles-of-chemical-science-fall-2014/",
    "普通化学|化学原理|化学基础|基础化学|无机化学|化学键|5.111SC", ["bio"], "beginner", "en", "Principles of Chemical Science|Problem Sets"),
  course("MIT 6.0001 · Python 与计算机科学", "https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/",
    "Python|计算机科学导论|6.0001", ["bio", "video"], "beginner", "en", "Programming in Python|Assignments"),
  course("MIT 5.12 · 有机化学", "https://ocw.mit.edu/courses/5-12-organic-chemistry-i-spring-2005/",
    "有机化学|organic chemistry|有机反应", ["bio"], "intermediate", "en", "Organic Chemistry|Lecture Handouts"),
  course("计算机教育中缺失的一课 · 中文译版", "https://missing-semester-cn.github.io/",
    "Missing Semester|Shell|Git|命令行|Linux 工具|版本控制", ["csdiy"], "beginner", "zh", "计算机教育中缺失的一课|习题解答"),
  course("南京大学 · 操作系统设计与实现（2022 讲义）", "https://jyywiki.cn/OS/2022/index.html",
    "操作系统|并发控制|进程管理|NJU OS|操作系统设计|operating systems", ["csdiy"], "intermediate", "zh", "操作系统概述|课程讲义"),
  course("GAMES101 · 现代计算机图形学", "https://sites.cs.ucsb.edu/~lingqi/teaching/games101.html",
    "计算机图形学|图形学|光栅化|光线追踪|games101|computer graphics", ["csdiy"], "intermediate", "zh", "GAMES101|光栅化"),
  course("台大李宏毅 · 机器学习（2023 讲义）", "https://speech.ee.ntu.edu.tw/~hylee/ml/2023-spring.php",
    "机器学习|李宏毅|machine learning|深度学习基础", ["csdiy"], "intermediate", "zh", "ML 2023 Spring|機器學習"),
  course("台大李宏毅 · 生成式 AI（2025 讲义）", "https://speech.ee.ntu.edu.tw/~hylee/ml/2025-spring.php",
    "生成式 AI|生成式人工智能|大语言模型|大模型|生成式AI|LLM|generative ai", ["csdiy"], "intermediate", "zh", "ML 2025 Spring|Pretrain"),
  course("OSTEP · 操作系统三大主题", "https://pages.cs.wisc.edu/~remzi/OSTEP/",
    "操作系统|虚拟内存|文件系统|进程调度|OSTEP|operating systems", ["cs", "csdiy"], "intermediate", "en", "Virtualization|Concurrency"),
];

const byUrl = new Map(courses.map((item) => [item.url, item]));

export function catalogEntry(url?: string | null) {
  return url ? byUrl.get(url) : undefined;
}

export function hasStudyMaterial(entry: Course, text: string) {
  if (/当前开课已结束|已关闭该学期|该学期已关闭|课程已(?:下架|关闭|结束|结课)|course (?:has ended|is closed|is no longer available)|access denied/i.test(text)) return false;
  const decoded = text.replace(/&#(\d{1,6});/g, (_, digits) => String.fromCodePoint(Number(digits)));
  return entry.markers.every((marker) => decoded.toLowerCase().includes(marker.toLowerCase()));
}
