"""Local font inventory and validated Sunroom appearance preferences."""
import ctypes as C
import functools
import json
import os
import subprocess
from pathlib import Path
import tempfile

DEFAULT = dict(version=1, ui='', body='', code='', size=None, leading=None,
               language='auto', contextDisplay='compact', iconStyle='sunroom', backgroundLevel='standard', backgroundOpacity=35, inputFeedback=False, miniDragon=True,
               miniDragonPosition='follow', miniDragonPercent=50, characterMotion=True,
               environmentMotion=True, windStrength=75, interaction=True, followPointer=False, scene="auto", scenePalette=False, whisperMode="off", whisperWorking=False, whisperClosing=True, whisperActivity="natural")
OPTIONAL = ('contextDisplay', 'language', 'miniDragon', 'miniDragonPosition', 'miniDragonPercent', 'iconStyle', 'backgroundLevel', 'backgroundOpacity', 'inputFeedback',
            'characterMotion', 'environmentMotion', 'windStrength', 'interaction', 'followPointer', 'scene',
            'scenePalette', 'whisperMode', 'whisperWorking', 'whisperClosing', 'whisperActivity')
PATH = Path(__file__).with_name('fonts.v1.json')


def valid_name(value):
    return (isinstance(value, str) and len(value) <= 128
            and all(c.isprintable() and c not in '<>\\{};"' for c in value))


@functools.lru_cache(maxsize=1)
def inventory():
    if os.name != 'nt':
        result = {}
        try:
            completed = subprocess.run(['fc-list', '--format', '%{family}\n'],
                                       capture_output=True, text=True, timeout=15)
        except (OSError, subprocess.SubprocessError):
            return []
        for line in completed.stdout.splitlines():
            names = []
            for name in (part.strip() for part in line.split(',')):
                if name and valid_name(name) and name not in names:
                    names.append(name)
            if names:
                result.setdefault(names[0], names)
        return list(result.values())
    # GDI+ can return localized aliases for the same installed family.
    result = {}
    try:
        g = C.WinDLL('gdiplus')
        ptr = C.c_void_p
        token, collection = ptr(), ptr()
        class Startup(C.Structure):
            _fields_ = [('version', C.c_uint), ('callback', ptr),
                        ('noThread', C.c_int), ('noCodecs', C.c_int)]
        def check(status):
            if status:
                raise OSError(status)
        check(g.GdiplusStartup(C.byref(token), C.byref(Startup(1)), None))
        try:
            check(g.GdipNewInstalledFontCollection(C.byref(collection)))
            count = C.c_int()
            check(g.GdipGetFontCollectionFamilyCount(collection, C.byref(count)))
            families = (ptr * count.value)()
            check(g.GdipGetFontCollectionFamilyList(collection, count.value, families, C.byref(count)))
            for address in families[:count.value]:
                family = ptr(address)
                try:
                    names = []
                    for lang in (0x409, 0x804, 0):
                        buf = C.create_unicode_buffer(64)
                        if not g.GdipGetFamilyName(family, buf, lang):
                            name = buf.value.strip()
                            if name and valid_name(name) and name not in names:
                                names.append(name)
                    if names:
                        result[names[0]] = names
                finally:
                    g.GdipDeleteFontFamily(family)
        finally:
            g.GdiplusShutdown(token)
    except (OSError, AttributeError, ValueError):
        pass
    return list(result.values())


def validate(data):
    if (type(data) is not dict or data.keys() - OPTIONAL != DEFAULT.keys() - OPTIONAL
            or type(data['version']) is not int or data['version'] != 1
            or not all(valid_name(data[k]) for k in ('ui','body','code'))
            or data.get('language', 'auto') not in ('auto', 'zh-CN', 'en')
            or data.get('contextDisplay', DEFAULT['contextDisplay']) not in ('off', 'compact', 'detailed')
            or data.get('iconStyle', DEFAULT['iconStyle']) not in ('sunroom','native')
            or data.get('backgroundLevel', DEFAULT['backgroundLevel']) not in ('off','soft','standard','strong','custom')
            or type(data.get('backgroundOpacity',35)) is not int or not 0 <= data.get('backgroundOpacity',35) <= 100
            or type(data.get('whisperWorking',False)) is not bool
            or type(data.get('whisperClosing',True)) is not bool
            or data.get('whisperActivity','natural') not in ('sometimes','natural','often')
            or data.get('whisperMode','off') not in ('off','sometimes','natural','often')
            or data.get('scene','auto') not in ('auto','day','dawn','sunset','night')
            or type(data.get('scenePalette',False)) is not bool
            or type(data.get('interaction', True)) is not bool
            or type(data.get('followPointer', False)) is not bool
            or type(data.get('environmentMotion', True)) is not bool
            or type(data.get('windStrength', 75)) is not int
            or data.get('windStrength', 75) not in (0, 45, 75, 100)
            or type(data.get('miniDragon', True)) is not bool
            or data.get('miniDragonPosition', DEFAULT['miniDragonPosition']) not in ('follow','left','center','right','manual')
            or type(data.get('miniDragonPercent', DEFAULT['miniDragonPercent'])) is not int
            or not 0 <= data.get('miniDragonPercent', DEFAULT['miniDragonPercent']) <= 100
            or type(data.get('characterMotion', True)) is not bool
            or type(data.get('inputFeedback', DEFAULT['inputFeedback'])) is not bool):
        raise ValueError()
    size, leading = data['size'], data['leading']
    if size is not None and not (type(size) is int and 12 <= size <= 24):
        raise ValueError()
    if leading is not None and not (type(leading) in (float, int) and 1.2 <= leading <= 2.4):
        raise ValueError()
    return {**DEFAULT, **data}


def read(path=PATH):
    try:
        with path.open('rb') as f:
            raw = f.read(4097)
        if len(raw) > 4096:
            raise ValueError()
        data = json.loads(raw.decode('utf-8-sig'))
        # Other builds may store extra preferences. Validate supported fields as usual.
        if isinstance(data, dict):
            data = {k: v for k, v in data.items() if k in DEFAULT}
        return validate(data), False
    except FileNotFoundError:
        return DEFAULT.copy(), False
    except (OSError, ValueError, RecursionError):
        return DEFAULT.copy(), True


def save(data, path=PATH):
    tmp = None
    try:
        data = validate(data)
        # Default optional fields need no disk entry, including when reverting.
        for key in OPTIONAL:
            if data[key] == DEFAULT[key]:
                data.pop(key)
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, mode='w', encoding='utf8') as f:
            tmp = Path(f.name)
            json.dump(data, f, ensure_ascii=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
        return True
    except (ValueError, OSError):
        return False
    finally:
        if tmp:
            try:
                tmp.unlink(missing_ok=True)
            except OSError:
                pass
