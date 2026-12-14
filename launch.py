"""User-launched, per-process theme for the Linux ChatGPT desktop app."""
import datetime
import fcntl
import os
import queue
import shutil
import subprocess
import sys
import time
from pathlib import Path
from engine import Rooms
from transport import WindowListTimeout, Pipes
from engine import here

APP = Path('/usr/lib/chatgpt/ChatGPT')
STARTUP_REPLY_SECONDS = 30
PROBE_READY_SECONDS = 60
LAUNCH_READY_SECONDS = 90


class StartupError(Exception):
    pass


def dialog_args(title, msg, mode):
    kdialog = shutil.which('kdialog')
    if kdialog:
        if mode == 48:
            return [kdialog, '--title', title, '--error', msg]
        return [kdialog, '--title', title, '--msgbox', msg]
    zenity = shutil.which('zenity')
    if zenity:
        base = [zenity, '--title', title]
        if mode == 48:
            return base + ['--error', '--text', msg]
        return base + ['--info', '--text', msg]
    return None


def notice(msg, mode=64):
    args = dialog_args('晴空之室 · ChatGPT', msg, mode)
    if args:
        try:
            subprocess.run(args, timeout=1800)
            return
        except (OSError, subprocess.SubprocessError):
            pass
    print(msg, file=sys.stderr, flush=True)


def retry(msg):
    kdialog = shutil.which('kdialog')
    try:
        if kdialog:
            answer = subprocess.run([kdialog, '--title', '晴空之室 · ChatGPT',
                                     '--warningcontinuecancel', msg], timeout=1800)
            return answer.returncode == 0
        zenity = shutil.which('zenity')
        if zenity:
            answer = subprocess.run([zenity, '--title', '晴空之室 · ChatGPT',
                                     '--question', '--ok-label', '重试',
                                     '--cancel-label', '取消', '--text', msg], timeout=1800)
            return answer.returncode == 0
    except (OSError, subprocess.SubprocessError):
        pass
    print(msg, file=sys.stderr, flush=True)
    return False


def log(text):
    try:
        (here / 'state.txt').write_text(
            datetime.datetime.now().isoformat(timespec='seconds') + ' ' + text,
            encoding='utf8')
    except OSError:
        pass


def find_exe():
    candidates = [APP]
    which = shutil.which('chatgpt')
    if which:
        real = Path(which).resolve()
        candidates.append(real.parent / 'ChatGPT')
        candidates.append(real)
    for path in candidates:
        if path.is_file() and os.access(path, os.X_OK):
            return path
    raise StartupError('找不到 Linux 版 ChatGPT 桌面端。请先安装官方 ChatGPT。')


def running_count(exe):
    target = os.path.realpath(exe)
    count = 0
    try:
        names = os.listdir('/proc')
    except OSError:
        return 0
    for name in names:
        if not name.isdigit():
            continue
        try:
            if os.stat(f'/proc/{name}').st_uid != os.getuid():
                continue
            if os.readlink(f'/proc/{name}/exe') != target:
                continue
            with open(f'/proc/{name}/cmdline', 'rb') as handle:
                raw = handle.read()
            # Electron rewrites argv[0] into one command line string on Linux,
            # so child process type markers appear inside that string.
            if b'--type=' in raw:
                continue
            count += 1
        except OSError:
            continue
    return count


def client():
    exe = find_exe()
    return {'exe': str(exe), 'running': running_count(exe)}


def initial_targets(p):
    try:
        return p.call('Target.getTargets', timeout=STARTUP_REPLY_SECONDS)['targetInfos']
    except (queue.Empty, EOFError, OSError) as err:
        code = p.proc.poll()
        if code is not None:
            detail = f'ChatGPT 启动进程已退出（退出码 {code}）'
        elif isinstance(err, queue.Empty):
            detail = f'等待 {STARTUP_REPLY_SECONDS} 秒仍未收到回复，启动进程仍在运行'
        else:
            detail = '启动通信管道已断开或读写失败'
        raise StartupError('获取窗口列表（Target.getTargets）失败：' + detail) from None


def theme(exe, probe=False, extra_args=None):
    p = Pipes(exe, isolated=probe, extra_args=None if probe else extra_args)
    started = time.monotonic()
    launch_time = datetime.datetime.now().isoformat(timespec='seconds')
    reason = 'closed'
    renderer = None
    try:
        last = ''
        loaded = False
        results = []
        first_targets = initial_targets(p)
        p.reply_timeout = STARTUP_REPLY_SECONDS
        p.reply_deadline = time.monotonic() + (PROBE_READY_SECONDS if probe else LAUNCH_READY_SECONDS)
        renderer = Rooms(p)
        if not probe:
            renderer.start_chats()
        while p.proc.poll() is None:
            try:
                targets, first_targets = first_targets, None
                results = renderer.tick(targets)
                active = any(isinstance(r, dict) and r.get('active') and r.get('painted') for r in results)
                ready = any(isinstance(r, dict) and r.get('css') for r in results)
                loaded |= ready or active
                if loaded:
                    p.reply_timeout = p.DEFAULT_REPLY_SECONDS
                    if not probe:
                        p.reply_deadline = None
                state = 'active' if active else 'theme-ready' if ready else 'away' if loaded else 'waiting'
                if active:
                    page = next(r for r in results if isinstance(r, dict) and r.get('active') and r.get('painted'))
                    slot = page.get('settingsSlot')
                    if slot not in ('sidebar', 'compact', 'appearance'):
                        slot = 'none'
                    known = {'attach', 'copy', 'new-chat', 'search', 'send', 'settings', 'sidebar', 'stop', 'home',
                             'library', 'scheduled', 'filter', 'folder', 'folder-open', 'more', 'share', 'panel',
                             'like', 'listen', 'mic', 'voice', 'select', 'permissions', 'reasoning', 'dislike',
                             'space', 'plugins', 'branches', 'orbit', 'outline', 'back', 'forward', 'activity'}
                    kinds = sorted(known.intersection(page.get('iconKinds', [])))
                    state += f" settings={slot} composer={int(bool(page.get('composerStyled')))} editor={int(bool(page.get('editorReady')))}"
                    if 'iconKinds' in page:
                        state += ' icons=' + (','.join(kinds) or 'none')
                if state != last:
                    log(('test ' if probe else '') + state)
                    last = state
                if ready and probe:
                    print('blank profile theme ready', results, 'profile:', p.profile, flush=True)
                    return
                if not loaded and time.monotonic() >= p.reply_deadline and not renderer.saw_theme_page:
                    raise WindowListTimeout('尚未发现可加载主题的页面')
            except (ValueError, RuntimeError, KeyError):
                renderer.seen.clear()
            except (BrokenPipeError, EOFError, OSError, queue.Empty) as err:
                if isinstance(err, queue.Empty) and (probe or not loaded):
                    progress = '已识别到可加载主题的页面' if renderer.saw_theme_page else '此前的窗口列表里尚无可加载主题的页面'
                    raise StartupError(f'{progress}。主题初始化超时：{err}') from None
                if probe:
                    break
                reason = 'closed pipe' if loaded else 'closed before ready'
                if isinstance(err, queue.Empty) and p.proc.poll() is None:
                    time.sleep(.7)
                    continue
                break
            if p.reply_deadline is not None and time.monotonic() >= p.reply_deadline:
                detail = '已识别到可加载主题的页面，但主题未就绪' if renderer.saw_theme_page else '尚未发现可加载主题的页面'
                raise StartupError('已收到窗口列表，启动等待结束：' + detail)
            editing = any(isinstance(r, dict) and r.get('editing') for r in results)
            fast = editing or renderer.context_usage.pending or renderer.chat_relay and renderer.values['whisperMode'] != 'off'
            time.sleep(.25 if fast else .7 if probe or last == 'waiting' else 1.2)
        if not loaded:
            code = p.proc.poll()
            detail = '通信管道已关闭' if code is None else f'启动进程退出码 {code}'
            raise StartupError('已收到窗口列表，但主题就绪前连接结束：' + detail)
        if probe:
            raise RuntimeError('Unexpected exit')
    except StartupError as err:
        if probe:
            raise
        code = p.proc.poll()
        if code is None:
            state = '进程仍在运行'
        else:
            state = f'进程已退出，退出码 {code}'
        raise StartupError(f'{err}。本次启动 {launch_time}，PID {p.proc.pid}，{state}') from None
    finally:
        if renderer:
            renderer.close_chats()
        try:
            if probe:
                p.endtest()
            elif loaded and p.proc.poll() is None:
                p.proc.wait()
        finally:
            p.close()
        if not probe:
            log(reason)


def acquire_lock():
    path = here / '.sunroom-launch.lock'
    handle = None
    try:
        handle = open(path, 'a+')
        fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        if handle is not None:
            handle.close()
        return None
    return handle


def raise_existing():
    try:
        spec = client()
        if not spec['running']:
            return
        # A second launch of the app hands the request to the single-instance
        # owner, which brings the existing (themed) window to the front.
        subprocess.Popen([spec['exe']], stdin=subprocess.DEVNULL,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                         start_new_session=True)
    except (OSError, StartupError):
        pass


def main():
    if '--check' in sys.argv:
        spec = client()
        print('已识别 Linux ChatGPT:', spec['exe'], '相关进程数', spec['running'], flush=True)
        theme(spec['exe'], True)
        return
    extra = [arg for arg in sys.argv[1:] if arg != '--check']
    lock = acquire_lock()
    if lock is None:
        raise_existing()
        return
    try:
        spec = client()
        while spec['running']:
            if not retry('当前 ChatGPT 仍在运行。请先保存工作并完全退出 ChatGPT，然后点“重试”。\n\n'
                         '取消会保留当前窗口，不会强制结束任何任务。'):
                return
            spec = client()
        theme(spec['exe'], extra_args=extra)
    finally:
        lock.close()


def run():
    try:
        main()
    except StartupError as err:
        log(str(err))
        if '--check' in sys.argv:
            raise SystemExit(str(err)) from None
        notice(str(err) + '。可用原来的 ChatGPT 图标打开。', 48)
    except Exception as err:
        log('error ' + type(err).__name__)
        if '--check' in sys.argv:
            raise
        notice('主题未能启动。请用原来的 ChatGPT 图标打开。\n错误类型：' + type(err).__name__, 48)


if __name__ == '__main__':
    run()
