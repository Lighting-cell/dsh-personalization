# dsh-personalization

DSH Web UI 插件：个性化设置模块——自定义图片/视频背景（含画廊）、极光动态，以及带可调参数的液态玻璃效果。

## 功能

- 设置里的「个性化」页面（真正的 `settings.section` 条目），包含两个分组：
  - **自定义背景**：模式「默认 / 极光动态 / 自定义图片 / 自定义视频」，图片与视频上传并带画廊（图片最多 30 张、视频最多 10 个），共用不透明度滑块。上传按钮仅在选中对应模式时出现。
  - **液态玻璃**：开关加模糊 / 饱和度 / 不透明度 / 色散四个滑块，把整个应用变为磨砂玻璃——包括应用按钮与消息框，通过主题 token 覆盖融入磨砂表面。
- 状态全部为浏览器本地：元数据存于 `localStorage`（`dsh.customBackground`），媒体 blob 存于 IndexedDB（`dsh-custom-bg`）——与历史上 `index.html` 定制使用的键相同，既有数据无缝迁移。
- 无宿主端行为；禁用或卸载插件会移除模块并还原已应用的背景。

## 安装

从 GitHub 安装（将 `<owner>` 替换为仓库所有者）：

```sh
dsh plugin --profile web add github:<owner>/dsh-personalization
```

pnpm 10 及以上版本首次从 GitHub 安装时，需要按照 CLI 提示在对应 profile 的
`pnpm-workspace.yaml` 中允许 `dsh-personalization` 执行 `prepare`，然后重新安装。

从本地 checkout 安装：

```sh
dsh plugin --profile web add link:/path/to/dsh-personalization
```

插件的 `cordis.patch.yml`（`dsh.bundle.patch`）负责插入名录行；重启 GUI 后加载新的 profile 层。移植到其他 DSH 安装时，复制整个包目录并在目标机器上执行同样的命令。

## 开发

- `npm install` —— 安装构建依赖。
- `npm run build` —— 自包含地打包 `lib/client.js`（`__ModuleLoader__.load` 交接格式）与 `lib/index.js`；GitHub 安装时的 `prepare` 也会执行此命令。
- `npm run typecheck` / `npm run build:types` —— 使用已发布的 DSH 类型包进行类型检查 / 生成声明文件。

## 结构

```
src/index.ts         宿主端（空操作）
src/client/index.ts  浏览器端：settings.section 注册、样式注入、启动应用
src/client/section.tsx  设置页面组件
src/client/background.ts 背景引擎：配置、IndexedDB、应用、动作
src/client/styles.ts     注入的全局样式表
src/client/locales.ts    中英文案
```
