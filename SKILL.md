---
name: kimi-wallpaper
description: 为 Kimi Code Desktop 安装、卸载、恢复「月与棱镜壁纸」（kwp）动态壁纸与皮肤层补丁。当用户要求给 Kimi Code 换动态壁纸/聊天背景皮肤、更新后壁纸消失需要恢复、或卸载壁纸补丁时使用。
---

# 月与棱镜壁纸（kwp）安装与维护指引（给 Kimi Code Agent）

本工具是对 `desktop-dist/index.html` 插入一行 `<script src="/kwp/loader.js">` 的轻量补丁，机制与 KCM 用量面板同级，可与 KCM 共存。**严禁修改 `app.asar` 或官方 JS/CSS bundle。**

## 1. 获取发布包

- 若用户提供本地解压目录：确认该目录下有 `payload/kwp/loader.js`、`install.ps1` 和 `install.py`。
- 若只有仓库地址：从该 GitHub 仓库的 Releases 下载最新 `kimi-prism-wallpaper.zip` 到临时目录并解压（检查 zip 内无目录逃逸路径），解压目录里应有 `payload/`、`install.ps1`、`uninstall.ps1`、`install.py`。

## 2. 环境预检

- 确认目标 `desktop-dist/index.html` 存在（Windows 默认 `%LOCALAPPDATA%\Programs\Kimi Code\resources\desktop-dist\index.html`）。
- 若用户改过 `index.html` 但存在 KCM 的 `<script src="/kcm/loader.js...">`，不要移除它。

## 3. 安装 / 更新后恢复

Windows（优先，无 Python 依赖）：
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "<解压目录>\install.ps1"
```

跨平台 / 有 Python：
```bash
python install.py    # 或 python3，非默认路径时加 --dir "<desktop-dist 路径>"
```

- 脚本幂等，重复运行不会重复插入标签；会自动清理我们 `kwp/wallpapers` 下已废弃的旧壁纸文件。
- 安装后告知用户：在 Kimi Code 窗口按 `Ctrl+R` 生效（或重启客户端）。**未经用户同意不要强行替用户重启客户端进程。**

## 4. 卸载

运行 `uninstall.ps1` 或 `uninstall.py`，提示用户按 `Ctrl+R`。不要用 `index.html.bak-kwp` 覆盖回去（那会覆盖掉安装后 KCM 的更新）；卸载脚本只精准移除 kwp 自己的 script 标签。

## 5. 实机验收标准

- `index.html` 中 `/kwp/loader.js` 恰好出现 1 次，若原文件有 `/kcm/loader.js` 则安装后仍在。
- `desktop-dist/kwp/loader.js`、`style.css`、`wallpapers/moonlit-kimi.mp4` 存在。
- 重载后右下角输入框上方出现「壁纸」小胶囊，点击可打开设置面板并切换/调节滑杆。
