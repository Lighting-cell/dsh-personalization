# DSH 插件收录提交材料

> 创建 GitHub 仓库后，将下方的 `<owner>` 替换为仓库所有者名称即可提交。

- Issue 标题：`[收录] dsh-personalization`
- 插件名称：`dsh-personalization`
- GitHub 仓库：`https://github.com/<owner>/dsh-personalization`
- npm 包名（可选）：未发布到 npm 时留空；发布后填写 `dsh-personalization`
- 功能描述：为 DSH Web 设置页添加个性化模块，支持图片/视频画廊背景、极光动态背景与参数可调的液态玻璃效果，所有配置和媒体数据均保存在浏览器本地。
- 分类：`UI & Skins（界面与皮肤）`

## 提交前确认

- [ ] GitHub 仓库已创建并设为公开。
- [ ] GitHub 仓库已添加 `dsh-plugin` topic。
- [x] `package.json` 已声明 `dsh.bundle.patch`，并包含 `cordis.patch.yml`。
- [x] 仓库包含 MIT `LICENSE`。
- [x] GitHub 源码安装所需的 `prepare` 脚本可自包含构建运行文件。
- [ ] 已将 `<owner>` 替换为真实 GitHub 用户名或组织名。
- [ ] 已推送当前目录的全部文件与 `lib/` 构建产物。
