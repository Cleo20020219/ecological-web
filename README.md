# 生态发展话语英译的表达策略与传播呈现

以《习近平谈治国理政》中的观点性表达和四字格为例。网站按“提取语料 → 分析表达 → 归纳做法 → 双语传播”的研究流程组织，当前为阶段性网页雏形。

## 本地预览

安装 Hugo 后，在项目根目录运行：

```sh
hugo server
```

浏览器打开终端提示的本地地址即可预览。网站为静态页面，不需要 API 密钥、付费服务或 Node 依赖。

Windows 可在 PowerShell 中运行 `winget install -e --id Hugo.Hugo` 安装 Hugo；重新打开 PowerShell 后运行 `hugo version` 确认安装成功。

## 替换占位内容

案例与背景内容分开放在 `data/` 下，修改数据即可更新网页卡片，不用改页面模板。

| 文件 | 内容 |
| --- | --- |
| `data/cases.yaml` | 4 条观点性表达与 5 条四字格案例；均标注来源链接与核验状态 |
| `data/background.yaml` | 三条历史线索、双语引文、阅读问题及来源链接 |
| `data/research.json` | 提取步骤、词典参照与查阅截图 |
| `data/strategies.yaml` | 根据案例卡完整翻译观察归纳的 6 条策略工作假设 |
| `static/data/quiz.json` | 英文观点理解、翻译学习两种轻量答题模式；每种 2 道演示题 |

每个案例字段包含 `id`、`category`、`theme`、`chineseOriginal`、`publishedEnglish`、`function`、`stanceOrTone`、完整的 `translationObservation`、`selectionReason`、`expressionType`、`focusExpression`、`tone`、`toneSignals`、`readerNote`、`sourceTitle`、`edition`、`chapter`、`page`、`sourceUrl`、可选的 `sourceUrlSecondary` 和 `verificationStatus`。当前案例来自项目组提供的案例卡；小组已确认当前案例收录于《习近平谈治国理政》。页面将出处核验与中英文版次、页码记录分别标注。英文按案例材料展示，补录所用版本时需逐字核对。

背景卡字段包括时期、标题、说明、双语引文、引导问题、来源名称、一个或多个来源链接和核验状态。策略条目链接回支持它的案例，说明适用情形、操作思路和表达取舍；它们是待核验的工作假设，不外推为普遍规律。

背景数据还包括 `threadId`、`guidingQuestion` 和 `relatedCaseIds`。请先核对背景材料和案例原文、正式译文及出处；只有明确建立了关联、且对应案例的 `verificationStatus` 已按核验范围标注后，才将案例 ID 写入 `relatedCaseIds`。页面会过滤未核验项，不把尚未确认的历史关系展示为研究结论。

## 页面功能

- 首页把案例剖析、策略归纳和生态闯关放在主线，历史脉络与过程透明作为辅助专题；顶部导航在同一网页画面切换。
- 9 条案例可按类别、正向立场/警示批评筛选，也可搜索原文、译文和完整分析；四字格/成语在原文中加粗标注。
- 每条案例显示材料中的完整立场、情感、语气与翻译观察，并说明入选角度；小组已核验出处，版次和页码记录待补录。
- 案例区支持中英对照、只看中文、只看英文三种阅读方式，并显示当前模式。
- 策略归纳展示 6 条工作假设，分别说明适用情形、操作思路、取舍和案例依据。
- 生态闯关包含英文“Ecological viewpoints”和中文翻译练习两种模式；观点题以英文呈现，中文辅助需主动展开。逐题提交并即时显示解释，完成后可重玩、切换模式或跳回案例。
- 首页研究流程卡片可点击展开，查看各阶段的具体操作与记录要求。
- 中英文并排显示，窄屏自动改为上下排列。
- 来源信息可以展开查看，并支持一个主来源和补充来源。
- 页面支持键盘焦点提示和减少动态效果偏好。
- 过程透明板块说明两类语料的提取步骤、检索示例、词典参照和 AI 辅助边界。观点性表达按小组记录使用 ParaConc，四字格流程为拟定步骤。工具版本和检索日志可据实补录。

## GitHub Pages

项目已包含 `.github/workflows/hugo.yaml`。推送到 `main` 后会由 GitHub Actions 构建并发布；首次使用前，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。Hugo 会在构建时生成 `public/`，该目录已加入 `.gitignore`，无需提交。使用 `hugo server` 在本地预览时，打开终端提示的地址（默认 `http://localhost:1313/`）。

当前草稿分支另有 `.github/workflows/hugo-check.yaml`，推送到 `codex/**` 分支时只运行构建检查，不会部署网站。

## 生态精灵导览与词典截图

- 首页右下角的导览由 `layouts/partials/fairy-guide.html`、`fairy-figure.html` 和 `static/js/fairy-guide.js` 组成。封面和导览使用同一张精灵图。点击后精灵飞入，讲解结束后向上飞离并留下金色星尘。系统启用减少动态效果时会跳过飞行动画。
- 中英文讲解均为预生成的连续合成音轨，字幕随播放时间切换。访客可以暂停、跳句、重听或切换语言。音频加载失败时尝试设备语音。
- 讲解词和字幕时间点保存在 `data/fairy.json`。使用 Kokoro、PyTorch、spaCy 的 `en_core_web_sm`、`misaki[zh]` 和 FFmpeg 后，分别运行 `python scripts/build-guide-audio.py` 与 `python scripts/build-guide-zh.py` 可更新音轨和时间点。首次运行需下载公开模型。语音来源见 `static/audio/fairy/CREDITS.txt`。
- 精灵的飞入、离场和星尘使用开源 Motion 的 animate 与 stagger，按本站布局调整路径和时序。库及 MIT 许可分别位于 `static/js/vendor/motion-15.0.3.js` 和 `MOTION-LICENSE.md`。精灵采用封面插画配合浮动动画，不包含可转动的三维骨骼或逐音素口型。原图位于 `static/images/fairy/ecology-guide.webp`。
- 词典查阅截图位于 `static/images/dictionary/`，对应词条链接和分析在 `data/research.json` 的 `dictionaryEvidence` 中。截图来自公开辞典词条，链接可放大查看。请保留来源，并核对后续新增截图的使用权限。
- 过程页在观点性表达和四字格各自的步骤说明前，按小组提供的顺序显示四张检索截图。点击图片可查看原图。截图信息在 `data/research.json` 的 `processes[].screenshots` 中维护，原图位于 `static/images/research/`。
