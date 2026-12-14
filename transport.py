"""Linux transport: ChatGPT is started with an inherited anonymous CDP pipe."""
import fcntl
import json
import os
import queue
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path


class WindowListTimeout(queue.Empty):
    """A read-only window list request exhausted its reply budget."""


def _high_dup(fd):
    return fcntl.fcntl(fd, fcntl.F_DUPFD, 10)


class Pipes:
    DEFAULT_REPLY_SECONDS = 10
    reply_timeout = DEFAULT_REPLY_SECONDS
    reply_deadline = None

    def __init__(self, exe, isolated=True, user_data_dir=None, extra_args=None):
        self.exe = exe
        env = {k: v for k, v in os.environ.items()
               if not k.upper().startswith(('CODEX_', 'OPENAI_', 'ELECTRON_'))}
        if not isolated:
            env = os.environ.copy()
        self.q = queue.Queue()
        self.n = 0
        self.profile = None
        self.thread = None

        # Move parent descriptors out of the way so that moving the pipe ends
        # to fd 3/4 can never clobber one of the four ends.
        saved = {}
        for fd in (3, 4):
            try:
                saved[fd] = _high_dup(fd)
            except OSError:
                saved[fd] = None

        ends = [*os.pipe(), *os.pipe()]
        moved = []
        try:
            for fd in ends:
                moved.append(_high_dup(fd))
                os.close(fd)
        except BaseException:
            for fd in moved:
                os.close(fd)
            for fd in ends:
                try:
                    os.close(fd)
                except OSError:
                    pass
            for fd, copy in saved.items():
                if copy is not None:
                    os.close(copy)
            raise
        p2c_r, p2c_w, c2p_r, c2p_w = moved
        self.r = c2p_r
        self.w = p2c_w

        os.dup2(p2c_r, 3)   # child reads CDP requests from fd 3
        os.dup2(c2p_w, 4)   # child writes CDP replies to fd 4
        os.close(p2c_r)
        os.close(c2p_w)

        def restore():
            for fd in (3, 4):
                if saved[fd] is not None:
                    os.dup2(saved[fd], fd)
                    os.close(saved[fd])
                else:
                    os.close(fd)

        try:
            args = [exe, '--remote-debugging-pipe']
            if isolated:
                root = Path(tempfile.mkdtemp(prefix='SunroomProbe-'))
                self.profile = root / 'profile'
                self.profile.mkdir()
                (root / 'home').mkdir()
                env.update(CODEX_ELECTRON_USER_DATA_PATH=str(self.profile),
                           CODEX_HOME=str(root / 'home'))
                args.append('--user-data-dir=' + str(self.profile))
            elif user_data_dir:
                args.append('--user-data-dir=' + str(user_data_dir))
            if extra_args:
                args.extend(str(arg) for arg in extra_args)
            self.proc = subprocess.Popen(
                args, env=env, cwd=str(Path(exe).parent),
                pass_fds=(3, 4), close_fds=True,
                stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL)
        except BaseException:
            os.close(self.r)
            os.close(self.w)
            raise
        finally:
            restore()

        self.thread = threading.Thread(target=self.reader, daemon=True)
        self.thread.start()

    def close(self):
        if self.w is not None:
            os.close(self.w)
            self.w = None
        if self.thread:
            self.thread.join(timeout=1)

    def reader(self):
        buf = b''
        try:
            while True:
                data = os.read(self.r, 65536)
                if not data:
                    break
                parts = (buf + data).split(b'\0')
                buf = parts.pop()
                for part in parts:
                    msg = json.loads(part)
                    if 'id' in msg:
                        self.q.put(msg)
        except (OSError, ValueError):
            pass
        finally:
            os.close(self.r)
            self.r = None
            self.q.put(None)

    def send(self, method, params=None, session=None):
        self.n += 1
        msg = dict(id=self.n, method=method, params=params or {})
        if session:
            msg['sessionId'] = session
        raw = json.dumps(msg).encode() + b'\0'
        while raw:
            raw = raw[os.write(self.w, raw):]
        return msg['id']

    def call(self, method, params=None, session=None, timeout=None, *, stage=None):
        timeout = self.reply_timeout if timeout is None else timeout
        label = f'{stage}（{method}）' if stage else method
        timeout_error = WindowListTimeout if method == 'Target.getTargets' else queue.Empty
        if self.reply_deadline is not None and time.monotonic() >= self.reply_deadline:
            raise timeout_error(f'等待 {label} 前，启动时限已到')
        pending = {self.send(method, params, session)}
        started = time.monotonic()
        until = started + timeout
        if self.reply_deadline is not None:
            until = min(until, self.reply_deadline)
        while True:
            try:
                result = self.q.get(timeout=max(0, until - time.monotonic()))
            except queue.Empty:
                now = time.monotonic()
                # Only repeat the read-only startup snapshot. Accept a late answer to either ID.
                if (method == 'Target.getTargets' and self.reply_deadline is not None
                        and len(pending) == 1 and now < self.reply_deadline):
                    pending.add(self.send(method, params, session))
                    until = min(now + timeout, self.reply_deadline)
                    continue
                retry = '（已重新查询一次）' if len(pending) > 1 else ''
                raise timeout_error(f'{label} 等待 {now - started:.1f} 秒仍未收到回复{retry}') from None
            if result is None:
                raise EOFError('pipe ended')
            if result['id'] in pending:
                if 'error' in result:
                    raise ValueError(result['error'].get('message', 'protocol error'))
                return result['result']

    def endtest(self):
        if self.profile and self.proc.poll() is None:
            self.proc.terminate()
            self.proc.wait(timeout=8)


if __name__ == '__main__':
    p = Pipes(sys.argv[1])
    try:
        print('CDP via inherited fd 3/4', p.call('Browser.getVersion')['protocolVersion'])
        time.sleep(2)
        print('targets', [(t['type'], t['url'].split(':')[0])
                          for t in p.call('Target.getTargets')['targetInfos']][:10])
    finally:
        p.endtest()
        p.close()
