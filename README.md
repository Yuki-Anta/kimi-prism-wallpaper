# 月与棱镜壁纸（Kimi Wallpaper / kwp）

给 **Kimi Code Desktop** 加上漂亮动态背景与半透明皮肤层的轻量补丁：零后端进程、零网络上传、不改 `app.asar`、可与 KCM 用量面板共存。

https://github.com/Yuki-Anta/kimi-prism-wallpaper/releases/download/v0.1.0/kimi-prism-wallpaper-demo-voice.mp4

> ▶️ 点击上方链接播放/下载带解说演示视频（38s 1080p，亦可在 [Release v0.1.0](https://github.com/Yuki-Anta/kimi-prism-wallpaper/releases/tag/v0.1.0) 页面观看）

📺 **B站同步演示视频（带配音解说）**：https://www.bilibili.com/video/BV1wzSEzAEPJ
### 界面与效果预览

**设置面板全览**（配色 / 强调色 / 压暗模糊浓度滑杆 / 自适应切换）：
![设置面板](preview/panel-preview.jpg)

**三套半透明配色对比**：
![配色对比](preview/palettes-compare.jpg)

**总开关一键恢复官方原貌**（可逆、无残留）：
![开关对比](preview/switch-compare.jpg)

**自适应界面宽度**（左：宽屏原画铺满；下图：窄卡屏自动对焦立绘与弯月）：
![宽屏全屏效果](preview/wide-adaptive-preview.jpg)
![窄卡屏自适应效果（立绘与月亮完整保留）](preview/narrow-adaptive-preview.jpg)

## 功能亮点

- **默认原创 4K 动态壁纸「月与棱镜 · 月光」**：3840×2160 原生 4K、12 秒无缝循环，底图固定不晃动，带动态丁达尔月光束、呼吸月晕、飘落月尘与湖面波光（默认视频仅约 9.5MB）。
- **自适应界面宽度**：默认「自适应」模式根据窗口宽高比平滑调整对焦锚点——宽屏 100% 居中铺满原画，窄卡屏/竖窗自动把立绘与月亮对焦到侧栏旁的可视区域，全程纯原画铺满，无模糊填充边、无黑边。也可一键切换为始终居中的「铺满裁切」。
- **自带小红车 / 本地视频导入**：面板里一键导入本地 `.mp4` / `.webm` 或图片，直接原画质播放并持久化保存在浏览器 IndexedDB 中，重启客户端后依然在。
- **皮肤级半透明配色**：4 套配色预设（星夜蓝紫 / 深海冰蓝 / 雨夜灰蓝 / 仅换壁纸）+ 强调色圆点；背景遮罩压暗、背景模糊、面板背景浓度滑杆实时调节；浅色/深色模式自适应。
- **不挡交互**：壁纸层在负层级渲染，所有官方弹窗、菜单、按钮照常工作；磨砂与模糊只作用于底层媒体，不会导致弹窗 tooltip 错位。
- **跟随对话框的小入口**：对话框右上方的「壁纸」小胶囊，自动跟着输入框走（拉窗口、切分屏不跑偏）；支持拖动自定义位置，按 `Alt+K` 随时呼出/收起面板。
- **一键恢复原貌**：面板右上角总开关关掉立刻恢复官方外观；卸载脚本精准移除注入，不覆盖整个 `index.html`（不误伤 KCM 等其他补丁）。

## 安装（Windows）

### 方式一：PowerShell 一键脚本（零 Python 依赖，推荐）

1. 从本仓库 Releases 下载 `kimi-prism-wallpaper.zip` 并解压到任意文件夹。
2. 在解压后的文件夹里右键「在终端中打开」，执行：

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
   ```

   如果你的 Kimi Code 装在自定义目录，可加参数 `-DistDir "你的路径\resources\desktop-dist"`。
3. 回到 Kimi Code 窗口按一下 **`Ctrl+R`**（刷新界面），右下角输入框上方就会出现「壁纸」小胶囊。

### 方式二：直接让 Kimi Code 帮你装

把本仓库地址（或本地解压目录路径）发给你的 Kimi Code，让它阅读仓库里的 `SKILL.md` 后按指引安装即可。

### macOS / Python 环境

装有 Python 3 的环境可运行：

```bash
python3 install.py        # 自动探测常见安装路径，或加 --dir 指定 desktop-dist
python3 uninstall.py      # 卸载
```

## 使用小贴士

- **点「壁纸」胶囊**（或按 `Alt+K`）：打开/收起设置面板。
- **导入小红车（Wallpaper Engine）壁纸**：点击「导入本地视频」，到 Steam 目录 `steamapps\workshop\content\431960\<壁纸ID>\` 里选择 `.mp4` 文件即可实时播放。网页/场景 `.pkg` 类型壁纸建议使用静态预览图导入。
