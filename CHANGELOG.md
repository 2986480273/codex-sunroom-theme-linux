# 晴空之室更新日志

## Linux 移植 · 基于上游 v0.2.2（2026-12-14）

- 新增 Linux 版启动器、安装器与传输层：用 `/proc` 找主进程、`fcntl.flock` 单实例锁、继承 fd 3/4 的匿名 CDP 管道、XDG 安装目录、用户级 `chatgpt.desktop` 覆盖。
- 字体枚举改用 `fc-list`；悄悄话从 Windows 命名管道改为 `AF_UNIX` socket。
- 新增 `tests/linux_check.py`，覆盖安装、卸载、单实例锁、进程探测和字体枚举。
- README 与使用手册改为 Linux 安装说明。
- 移除仅适用于 Windows 的旧启动器与安装器测试。

## v0.2.2 · 右键菜单与图片预览修复（2026-12-14）

- **右键时保留窗景。** 在左侧栏打开聊天菜单，背景、侧栏配色、图标和输入框样式会保留。按 Esc 或点空白处收起菜单后，可以直接继续输入。
- **关闭图片预览时不再重新加载主题。** 查看大图时，聊天的上下文读数会保留。输入框上的小龙娘暂时让开，关闭预览后回到原位。
- **减少重复绘制。** 打开和收起这些弹窗时，晴空之室会复用已有的图标。宽屏窗景两侧的取色也合并为一次读取。

**安装或升级**　下载并解压 [Sunroom-v0.2.2.zip](https://github.com/sunmy0619/codex-sunroom-theme/releases/download/v0.2.2/Sunroom-v0.2.2.zip)。保存工作，从系统托盘完全退出 Codex，在解压后的目录运行 `python -B manage.py install`，再打开桌面的「晴空之室」。已有设置会保留。

**English**　Sunroom v0.2.2 keeps the theme in place while you use sidebar menus or preview images. Closing a preview preserves the current conversation’s context meter and restores the little dragon. The update also avoids repeated icon scans and batches color sampling for wide windows. To upgrade on Windows, extract the ZIP, quit Codex from the system tray, run `python -B manage.py install` in the extracted folder, and reopen Sunroom.

## v0.2.1 · 上下文显示修复（2026-12-12）

- **修复部分聊天不显示圆环的问题。** 切换聊天、打开独立窗口或浏览长对话时，即使当前回复还没加载，晴空之室也可以通过输入框和页面信息确认聊天。切换时若标识彼此冲突，圆环会先隐藏，避免显示上一条聊天的用量。
- **说明为什么没有百分比。** 「待更新」表示正在等 Codex 报告本轮用量，「暂无记录」表示暂时读不到本地日志，主题会自动重试。若历史聊天缺少窗口大小，会显示「上限未知」，有最近计数时仍可查看。
- **修复悬停时只出现问号的问题。** 鼠标移到圆环上会保持普通指针。即使暂时没有读数，悬停或用 Tab 键聚焦也能查看原因。

**安装或升级**　下载并解压 [Sunroom-v0.2.1.zip](https://github.com/sunmy0619/codex-sunroom-theme/releases/download/v0.2.1/Sunroom-v0.2.1.zip)。保存工作，从系统托盘完全退出 Codex，在解压后的目录运行 `python -B manage.py install`，再打开桌面的「晴空之室」。已有设置会保留。[上下文占用说明](https://github.com/sunmy0619/codex-sunroom-theme/blob/v0.2.1/docs/guide.md#查看当前聊天的上下文占用)

**English**　Sunroom v0.2.1 fixes missing context meters in some local chats and separate windows. The meter now explains pending usage, unavailable local records, and unknown window limits. Hover or focus it with Tab to see details. To upgrade, extract the ZIP, quit Codex from the system tray, run `python -B manage.py install` in the extracted folder, and reopen Sunroom.

## v0.2.0 · 小龙娘与上下文占用（2026-12-12）

- **看见当前聊天还剩多少空间。** 输入框旁默认显示上下文占用百分比。悬停或用 Tab 键聚焦圆环可看精确数字。在「设置 → 房间 → 上下文占用」选择「详细」可常显已用量、窗口大小和剩余量，也可以关闭。读数来自 Codex 本机记录，随本轮用量报告更新。[读数说明](https://github.com/sunmy0619/codex-sunroom-theme/blob/v0.2.0/docs/guide.md#查看当前聊天的上下文占用)
- **小龙娘有了自己的设置页。** 她会在输入框上沿散步、打盹，工作结束后伸个懒腰。在「小龙娘」页可以预览五种动作，调整位置和互动方式。
- **把窗景调到喜欢的浓淡。** 「房间」页新增 0–100% 背景不透明度滑杆，拖动时可以预览。
- **中英文随时切换。** 设置页支持跟随 Codex、中文和英文，悄悄话的连接与测试提示也会一起切换。
- **改善界面兼容性。** 遇到无法识别的 Codex 布局时，受影响的区域会回到原生样式，重新识别后自动恢复。

**安装或升级**　下载并解压 [Sunroom-v0.2.0.zip](https://github.com/sunmy0619/codex-sunroom-theme/releases/download/v0.2.0/Sunroom-v0.2.0.zip)。保存工作，从系统托盘完全退出 Codex，在解压后的目录运行 `python -B manage.py install`，再打开桌面的「晴空之室」。需要 Windows、微软商店版 Codex 和 Python 3.11 或更新版本。[使用手册](https://github.com/sunmy0619/codex-sunroom-theme/blob/v0.2.0/docs/guide.md)

**English**　Sunroom 0.2 adds a context meter for local chats, five dragon animations, adjustable background opacity and bilingual settings. In Room, choose Compact, Detailed or Off for the context meter. Download the ZIP above, extract it, quit Codex from the system tray and run `python -B manage.py install` in the extracted folder. Start Sunroom from the desktop shortcut named 晴空之室.

## v0.1.5 · 悄悄话连接测试（2026-12-11）

- **在设置里试一条悄悄话。** 打开一条已有消息的本地项目聊天，在「晴空之室设置 → 悄悄话」开启总开关和「回答后说一句」，保存后点「连接并测试」。首次连接会为当前受信任项目补上配置。看到审阅提示时，到 Codex 的「设置 → Hooks」信任晴空之室的收尾钩子，从系统托盘完全退出，再用桌面的「晴空之室」重开并测试。
- **用六个数字认出这次的气泡。** 测试会在当前聊天发送一条带随机六位中文数字的消息，使用一次模型对话。等回答结束，对一下气泡里的「云印」。对应气泡出现在界面后，设置页才会显示「测试气泡已显示」。
- **输入框里有灰色自动建议也能直接测。** 建议里的引用会随建议一起跳过。已采纳的建议、手写草稿、主动添加的附件，以及正在执行的任务都会让测试暂停。
- **修复深色聊天顶栏下的黑带。** 重开已有长对话时，窗景现在能从标题栏平滑延伸到正文。

**升级方法**　下载并解压 [Sunroom-v0.1.5.zip](https://github.com/sunmy0619/codex-sunroom-theme/releases/download/v0.1.5/Sunroom-v0.1.5.zip)，保存工作，从系统托盘完全退出 Codex，在解压后的目录运行 `python -B manage.py install`，再打开桌面的「晴空之室」。[悄悄话使用与排查](https://github.com/sunmy0619/codex-sunroom-theme/blob/v0.1.5/docs/guide.md#在一个项目里试收尾悄悄话)

## v0.1.4 · 长聊天切换性能优化（2026-12-11）

- 打开长聊天时，主题先处理画面附近的复制、朗读、点赞等按钮。往下滚动时，后续回复的图标会随之加载。按钮尺寸统一读取，减少了浏览器反复计算布局的次数。
- 降低了悄悄话和输入框旁小龙娘的后台开销。当前聊天的静音设置发生变化时才重新同步，检查回复归属时也减少了对历史消息尺寸的读取。

在同一台 Windows 电脑上，用包含 120 条回复的合成聊天反复测试，切换后等到画面绘制的中位数从约 39–44 毫秒降至 22–29 毫秒。实际聊天还包含 Codex 读取记录的时间。这次测试中，发送消息的耗时变化很小。

从 v0.1.3 升级时，下载并解压主题包，保存工作，从系统托盘完全退出 Codex。在解压后的目录运行 `python -B manage.py install`，再打开桌面的「晴空之室」。已有偏好和自选窗景会保留。[下载 Sunroom-v0.1.4.zip](https://github.com/sunmy0619/codex-sunroom-theme/releases/download/v0.1.4/Sunroom-v0.1.4.zip)

## v0.1.3 · 窗景与光标（2026-12-11）

- **慢启动的窗口也能等到了。** 部分电脑从桌面打开晴空之室时，Codex 窗口出现得较晚，主题会提前报超时。这版合入了 0.1.3 测试包的启动修复。感谢一直陪我们复测的使用者，最初反馈问题的那台电脑已通过测试包恢复正常启动。
- **整扇窗景连起来了。** 新建聊天页在浅色下的白条、深色下的黑条都已修复。进入聊天后，窗景延伸到顶栏和输入框背后，滚动时画面连续，点进输入框仍有聚焦光圈。设置、日历等页面沿用较淡的静态窗景。
- **输入框边的小龙娘可以自己选位置。** 默认跟随框内的鼠标和打字光标。喜欢她待在一处时，打开「晴空之室设置 → 房间 → 小龙娘位置」，可以选靠左、居中、靠右，或用滑杆选一个百分比。已保存的固定位置会继续生效。

感谢 a5307314 贡献窗景延伸和小龙娘定位功能。[原始贡献 #5](https://github.com/sunmy0619/codex-sunroom-theme/pull/5) · [深色窗景 #6](https://github.com/sunmy0619/codex-sunroom-theme/pull/6) · [光标跟随 #7](https://github.com/sunmy0619/codex-sunroom-theme/pull/7) · [新建聊天顶栏 #8](https://github.com/sunmy0619/codex-sunroom-theme/pull/8)

从 v0.1.2 或 v0.1.3-rc.2 升级时，下载 **Sunroom-v0.1.3.zip** 并解压，保存工作，从系统托盘完全退出 Codex。在解压后的目录运行 `python -B manage.py install`，再双击桌面的「晴空之室」。已有偏好和自选窗景会保留。[下载 v0.1.3](https://github.com/sunmy0619/codex-sunroom-theme/releases/tag/v0.1.3)

## v0.1.2 · 慢启动超时（2026-12-10）

延长了启动期间的响应等待时间。若主题仍然超时，提示会标出停在哪一步。[发布说明](https://github.com/sunmy0619/codex-sunroom-theme/releases/tag/v0.1.2)

## v0.1.1 · 桌面入口（2026-12-09）

桌面快捷方式改名为「晴空之室」，换上蓝紫色小云图标。升级会保留字体、窗景和个人偏好。[发布说明](https://github.com/sunmy0619/codex-sunroom-theme/releases/tag/v0.1.1)
