"""Install Sunroom for the official Linux ChatGPT desktop app."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

BASE = Path(__file__).resolve().parent
DATA = Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local/share')
INSTALL = DATA / 'sunroom'
BIN = Path.home() / '.local/bin/sunroom'
APPLICATIONS = DATA / 'applications'
SUNROOM_DESKTOP = APPLICATIONS / 'sunroom.desktop'
CHATGPT_DESKTOP = APPLICATIONS / 'chatgpt.desktop'
SYSTEM_CHATGPT_DESKTOP = Path('/usr/share/applications/chatgpt.desktop')
MANIFEST = 'runtime.json'

# Files owned by the user inside the install folder; never overwritten or removed.
KEEP = {'fonts.v1.json', 'local-art.png', 'daily-mute.sqlite3', 'whisper-session.bin',
        'state.txt', '.sunroom-launch.lock', '.sunroom-install.lock'}


def runtime():
    meta = json.loads((BASE / MANIFEST).read_text('utf8'))
    files = meta.get('files')
    if not isinstance(files, dict) or not files:
        raise SystemExit('runtime.json 无效')
    return meta


def check():
    problems = []
    if sys.version_info < (3, 11):
        problems.append('需要 Python 3.11 或更新版本')
    try:
        import cryptography  # noqa: F401
    except ImportError:
        problems.append('缺少 cryptography（python-cryptography）')
    if not shutil.which('fc-list'):
        problems.append('缺少 fc-list（fontconfig），本机字体列表不可用')
    try:
        from launch import client
        spec = client()
        print('已识别 Linux ChatGPT:', spec['exe'])
        print('已在运行的 ChatGPT 主进程数:', spec['running'])
    except Exception as err:
        problems.append(str(err))
    for problem in problems:
        print('问题：' + problem)
    return problems


def icon_path():
    return INSTALL / 'mascot.png'


def launcher_text():
    return ('#!/bin/sh\n'
            f'exec python3 -I -B "{INSTALL / "start.py"}" "$@"\n')


def chatgpt_desktop_text():
    try:
        lines = SYSTEM_CHATGPT_DESKTOP.read_text('utf8').splitlines()
    except OSError:
        lines = ['[Desktop Entry]', 'Name=ChatGPT', 'Comment=ChatGPT by OpenAI',
                 'GenericName=AI assistant', 'Exec=chatgpt %U', 'Icon=chatgpt',
                 'Type=Application', 'StartupNotify=true', 'Categories=Utility;Development;']
    out = []
    replaced = False
    for line in lines:
        if line.startswith('Exec='):
            out.append(f'Exec={BIN} %U')
            replaced = True
        else:
            out.append(line)
    if not replaced:
        out.append(f'Exec={BIN} %U')
    return '\n'.join(out) + '\n'


def desktop_dirs():
    dirs = []
    try:
        out = subprocess.check_output(['xdg-user-dir', 'DESKTOP'], text=True, timeout=5).strip()
        if out and Path(out).is_dir() and Path(out) != Path.home():
            dirs.append(Path(out))
    except (OSError, subprocess.SubprocessError):
        pass
    for name in ('Desktop', '桌面'):
        candidate = Path.home() / name
        if candidate.is_dir() and candidate not in dirs:
            dirs.append(candidate)
    return dirs


def remove_old_desktop_copies():
    # Earlier releases put a separate Sunroom icon on the desktop; remove it.
    for folder in desktop_dirs():
        target = folder / 'sunroom.desktop'
        try:
            text = target.read_text('utf8')
            if f'Exec={BIN}' in text:
                target.unlink()
        except (OSError, UnicodeError):
            pass


def refresh_menus():
    commands = [['update-desktop-database', str(APPLICATIONS)],
                ['kbuildsycoca6', '--noincremental']]
    for command in commands:
        if not shutil.which(command[0]):
            continue
        try:
            subprocess.run(command, timeout=20, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except (OSError, subprocess.SubprocessError):
            pass


def install():
    meta = runtime()
    names = sorted(meta['files'])
    missing = [name for name in names if not (BASE / name).is_file()]
    if missing:
        raise SystemExit('缺少运行文件：' + '、'.join(missing))
    INSTALL.mkdir(parents=True, exist_ok=True)
    # Remove files from a previous installation that this release no longer ships.
    try:
        old = json.loads((INSTALL / MANIFEST).read_text('utf8'))['files']
    except (OSError, ValueError, KeyError, TypeError):
        old = {}
    for name in set(old) - set(names) - KEEP:
        try:
            (INSTALL / name).unlink()
        except OSError:
            pass
    for name in names:
        if name in KEEP:
            continue
        shutil.copy2(BASE / name, INSTALL / name)
    (INSTALL / MANIFEST).write_bytes((BASE / MANIFEST).read_bytes())
    BIN.parent.mkdir(parents=True, exist_ok=True)
    BIN.write_text(launcher_text(), encoding='utf8')
    BIN.chmod(0o755)
    APPLICATIONS.mkdir(parents=True, exist_ok=True)
    CHATGPT_DESKTOP.write_text(chatgpt_desktop_text(), encoding='utf8')
    CHATGPT_DESKTOP.chmod(0o644)
    try:
        SUNROOM_DESKTOP.unlink()
    except FileNotFoundError:
        pass
    remove_old_desktop_copies()
    refresh_menus()
    print('已安装到', INSTALL)
    print('启动器:', BIN)
    print('默认 ChatGPT 入口已改为晴空之室（用户级覆盖，不改动系统包文件）')
    print('请先完全退出 ChatGPT，再用 ChatGPT 图标启动。')


def uninstall():
    meta = runtime()
    for name in list(meta['files']) + [MANIFEST]:
        if name in KEEP:
            continue
        try:
            (INSTALL / name).unlink()
        except FileNotFoundError:
            pass
    for path in (BIN, SUNROOM_DESKTOP):
        try:
            path.unlink()
        except FileNotFoundError:
            pass
    try:
        if f'Exec={BIN}' in CHATGPT_DESKTOP.read_text('utf8'):
            CHATGPT_DESKTOP.unlink()
    except (OSError, UnicodeError):
        pass
    remove_old_desktop_copies()
    refresh_menus()
    print('已卸载，ChatGPT 恢复为系统自带的启动入口。')
    print('个人偏好、自选窗景、静音记录保留在', INSTALL)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=('check', 'install', 'uninstall'))
    action = parser.parse_args().action
    if action == 'check':
        problems = check()
        if problems:
            raise SystemExit(1)
        print('检查通过')
    elif action == 'install':
        install()
    else:
        uninstall()


if __name__ == '__main__':
    main()
