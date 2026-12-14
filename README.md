<p align="center"><img src="docs/gallery/cover.webp" alt="晴空之室预览" width="960"></p>

<h1 align="center">晴空之室 · Sunroom · Linux 移植</h1>

<p align="center">给官方 Linux 版 ChatGPT 桌面端添一扇窗。</p>

这是 [sunmy0619/codex-sunroom-theme](https://github.com/sunmy0619/codex-sunroom-theme) v0.2.2 的 Linux 移植。窗景、字体、图标、小龙娘、上下文占用和悄悄话都来自上游；启动器、安装器和本地通信换成了 Linux 实现。

上游是 MIT 协议。美术素材与字体的许可见 [art-license.txt](art-license.txt)、[third-party.md](third-party.md) 和 [sunroom-fonts-notice.txt](sunroom-fonts-notice.txt)。

## 预览

![白昼预览，浅色窗景](docs/gallery/day.webp)

<details>
<summary>深色预览 · 星夜</summary>

![星夜预览，深色窗景](docs/gallery/night.webp)

</details>

## 需要什么

- 官方 Linux 版 ChatGPT 桌面端（Electron，支持 `--remote-debugging-pipe`）。默认找 `/usr/lib/chatgpt/ChatGPT`，也认 PATH 里的 `chatgpt`。
- Python 3.11 或更新版本
- `cryptography`（`python-cryptography`）
- fontconfig 的 `fc-list`
- 可选：`kdialog` 或 `zenity`，没有就用终端提示

已验证环境：Arch Linux、`chatgpt-bin 26.1209.41427`、Python 3.14、KDE Wayland。

## 安装

```bash
python3 -B manage.py check
python3 -B manage.py install
```

`check` 确认 Python 版本、`cryptography`、`fc-list` 和 ChatGPT 的路径。`install` 会做三件事：

- 把运行文件复制到 `~/.local/share/sunroom/`
- 写启动器 `~/.local/bin/sunroom`
- 写用户级 `~/.local/share/applications/chatgpt.desktop`，把 `Exec=` 换成 `sunroom`。不动 `/usr/share/applications/chatgpt.desktop`

先完全退出正在运行的 ChatGPT，再点 ChatGPT 图标启动，或直接运行 `~/.local/bin/sunroom`。同一时间只允许一个实例，第二次启动会把已有窗口提到前面。

自选窗景、字体、静音记录这些偏好都在 `~/.local/share/sunroom/`。

## 卸载

```bash
python3 -B manage.py uninstall
```

删掉安装文件、启动器和用户级 `chatgpt.desktop` 覆盖。偏好、自选窗景、静音记录保留在 `~/.local/share/sunroom/`；要清干净就手动删这个目录。暂时回官方界面可直接运行系统自带的 ChatGPT。

## 与上游的差异

- **启动器**：用 `/proc` 找 ChatGPT 主进程，`fcntl.flock` 做单实例锁，不依赖 PowerShell 和 `winreg`。
- **CDP**：继续用继承 fd 3/4 的匿名管道启动 Electron，不开放 TCP。
- **安装**：XDG 目录加用户级 `.desktop` 覆盖。
- **字体枚举**：`fc-list`。
- **悄悄话**：Windows 命名管道换成 `AF_UNIX` socket，放在 `$XDG_RUNTIME_DIR` 或 `/tmp`，权限 0600。
- **凭据存储**：上游在 Windows 用 DPAPI。Linux 没有等价实现，`chatrelay.protect()` 直接返回原文，靠 `~/.local/share/sunroom/` 和 `whisper-session.bin` 的文件权限（0600）。安全强度低于 Windows 版。
- **安装器命令**：只有 `check`、`install`、`uninstall`。上游 Windows 专用的 `rollback`、`remove-shortcut` 没有搬过来。

## 功能

- 当前聊天的上下文占用圆环
- 中英文设置
- 小龙娘：视线跟随、输入框边的小动作
- 四个时段的窗景，背景不透明度可调
- 三款内置字体，也能选本机字体
- 可选的收尾悄悄话

详细说明见 [docs/guide.md](docs/guide.md)。

## 测试

```bash
python3 tests/context_check.py
python3 tests/whisper_check.py
python3 tests/linux_check.py
python3 tests/smoke.py
```

`smoke.py --edge` 的页面渲染检查是针对上游 Windows 版 Edge 的，Linux 版没有适配。

## 致谢

上游项目：[sunmy0619/codex-sunroom-theme](https://github.com/sunmy0619/codex-sunroom-theme)

## English

Linux port of Sunroom, a cozy theme for the official Linux ChatGPT desktop app. It needs the official ChatGPT desktop app (Electron with `--remote-debugging-pipe`), Python 3.11+, `cryptography`, fontconfig, and optionally `kdialog` or `zenity`. Quit ChatGPT, then run `python3 -B manage.py check` and `python3 -B manage.py install`. It installs to `~/.local/share/sunroom`, writes `~/.local/bin/sunroom`, and overrides the user-level `chatgpt.desktop`. Uninstall with `python3 -B manage.py uninstall`. Based on the MIT-licensed upstream by sunmy0619; visual assets and fonts keep their original licenses.
