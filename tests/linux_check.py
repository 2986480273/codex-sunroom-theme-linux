"""Offline Linux checks: installer, launcher lock, process probe and fonts."""
import os
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import chatrelay
import fontprefs
import launch
import manage


class InstallerCheck(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix='sunroom-install-')
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.data = root / 'data'
        self.install_dir = self.data / 'sunroom'
        self.bin = root / 'bin' / 'sunroom'
        self.applications = root / 'applications'
        self.desktop = self.applications / 'chatgpt.desktop'
        self.system_desktop = root / 'system-chatgpt.desktop'
        self.system_desktop.write_text(
            '[Desktop Entry]\nType=Application\nName=ChatGPT\n'
            'Exec=chatgpt %U\nIcon=chatgpt\n', encoding='utf8')
        for target, value in (
                ('DATA', self.data), ('INSTALL', self.install_dir),
                ('BIN', self.bin), ('APPLICATIONS', self.applications),
                ('SUNROOM_DESKTOP', self.applications / 'sunroom.desktop'),
                ('CHATGPT_DESKTOP', self.desktop),
                ('SYSTEM_CHATGPT_DESKTOP', self.system_desktop)):
            patcher = patch.object(manage, target, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        for target in ('refresh_menus', 'desktop_dirs'):
            patcher = patch.object(manage, target, return_value=[])
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_install_copies_files_and_overrides_user_entry(self):
        manage.install()
        self.assertTrue((self.install_dir / 'launch.py').is_file())
        self.assertTrue((self.install_dir / 'runtime.json').is_file())
        self.assertTrue(os.access(self.bin, os.X_OK))
        launcher = self.bin.read_text('utf8')
        self.assertIn(str(self.install_dir / 'start.py'), launcher)
        entry = self.desktop.read_text('utf8')
        self.assertIn('Exec=' + str(self.bin) + ' %U', entry)
        self.assertIn('Name=ChatGPT', entry)
        entry_list = entry.splitlines()
        self.assertEqual(sum(line.startswith('Exec=') for line in entry_list), 1)

    def test_uninstall_restores_entry_and_keeps_preferences(self):
        manage.install()
        prefs = self.install_dir / 'fonts.v1.json'
        prefs.write_text('{"keep": true}', encoding='utf8')
        manage.uninstall()
        self.assertFalse(self.bin.exists())
        self.assertFalse(self.desktop.exists())
        self.assertFalse((self.install_dir / 'launch.py').exists())
        self.assertEqual(prefs.read_text('utf8'), '{"keep": true}')

    def test_check_reports_missing_chatgpt(self):
        with patch('launch.client',
                   side_effect=launch.StartupError('找不到 Linux 版 ChatGPT 桌面端。请先安装官方 ChatGPT。')):
            problems = manage.check()
        self.assertTrue(any('ChatGPT' in problem for problem in problems))


class LauncherCheck(unittest.TestCase):
    def test_lock_is_exclusive_between_launches(self):
        with tempfile.TemporaryDirectory() as temp:
            with patch.object(launch, 'here', Path(temp)):
                first = launch.acquire_lock()
                self.assertIsNotNone(first)
                try:
                    self.assertIsNone(launch.acquire_lock())
                finally:
                    first.close()
                again = launch.acquire_lock()
                self.assertIsNotNone(again)
                again.close()

    def test_live_process_recognises_current_process(self):
        self.assertIsInstance(chatrelay.live_process(os.getpid()), int)
        self.assertIsNone(chatrelay.live_process(0))
        self.assertIsNone(chatrelay.live_process('1'))

    def test_font_inventory_reads_fontconfig(self):
        if not shutil.which('fc-list'):
            self.skipTest('fc-list is not installed')
        families = fontprefs.inventory()
        self.assertIsInstance(families, list)
        for names in families[:5]:
            self.assertTrue(names and all(isinstance(name, str) and name for name in names))


if __name__ == '__main__':
    unittest.main()
