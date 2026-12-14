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
| `data/strategies.yaml` | 由案例支持的翻译与传播做法 |
| `data/terms.yaml` | 10 条双语术语小词典草案，含案例关联与参考来源 |

每个案例字段包含 `id`、`category`、`theme`、`chineseOriginal`、`publishedEnglish`、`function`、`stanceOrTone`、`translationObservation`、`readerNote`、`sourceTitle`、`edition`、`chapter`、`page`、`sourceUrl`、可选的 `sourceUrlSecondary` 和 `verificationStatus`。当前案例来自项目组提供的案例卡；页面将英文标作“材料所列英文译文（待核）”，避免在核对前误称正式版本。录入前请核对实际采用的中英文版次；没有核对的材料保留“待录入/待核验”，不得把自行翻译的句子标为正式英译。

背景卡字段包括时期、标题、说明、双语引文、引导问题、来源名称、一个或多个来源链接和核验状态。术语字段包括中文词条、英文对应、项目语境释义、相关案例锚点及来源链接；释义草案不等于权威定义。策略总结需链接到支持该观察的案例；样本有限时只描述已观察案例，不外推为普遍规律。

背景数据还包括 `threadId`、`guidingQuestion` 和 `relatedCaseIds`。请先核对背景材料和案例原文、正式译文及出处；只有明确建立了关联、且对应案例的 `verificationStatus` 已设为 `已核验` 后，才将案例 ID 写入 `relatedCaseIds`。页面会过滤未核验项，不把尚未确认的历史关系展示为研究结论。

## 页面功能

- 顶部导航跳转到背景、案例、过程透明、策略/词典和方法说明。
- 背景区提供三条可切换的历史线索；选择后显示该线索的问题提示，并将案例区筛选为已核验且明确关联的案例。当前案例尚未核验，所以会如实显示暂无关联案例。
- 9 条案例可按类型筛选，也可搜索主题、原文、译文和分析字段；当前均保留“待核验”状态。
- 案例区支持中英对照、只看中文、只看英文三种阅读方式。
- 首页研究流程卡片可点击展开，查看各阶段的具体操作与记录要求。
- 中英文并排显示，窄屏自动改为上下排列。
- 来源信息可以展开查看，并支持一个主来源和补充来源；小词典包含 10 条双语术语草案及案例跳转。
- 页面支持键盘焦点提示和减少动态效果偏好。
- 过程透明板块说明语料检索、提取、对齐、交叉核验及 AI 辅助边界；实际工具、版本和检索日志待团队据实填写。

## GitHub Pages

项目已包含 `.github/workflows/hugo.yaml`。推送到 `main` 后会由 GitHub Actions 构建并发布；首次使用前，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。Hugo 会在构建时生成 `public/`，该目录已加入 `.gitignore`，无需提交。

当前草稿分支另有 `.github/workflows/hugo-check.yaml`，推送到 `codex/**` 分支时只运行构建检查，不会部署网站。
