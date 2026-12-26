import argparse
import hashlib
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_KWP = os.path.join(ROOT, 'payload', 'kwp')


def default_dist():
    local = os.environ.get('LOCALAPPDATA')
    if local:
        p = os.path.join(local, 'Programs', 'Kimi Code', 'resources', 'desktop-dist')
        if os.path.isdir(p):
            return p
    mac = '/Applications/Kimi Code.app/Contents/Resources/desktop-dist'
    if os.path.isdir(mac):
        return mac
    mac_user = os.path.expanduser('~/Applications/Kimi Code.app/Contents/Resources/desktop-dist')
    if os.path.isdir(mac_user):
        return mac_user
    return os.path.join(local or '', 'Programs', 'Kimi Code', 'resources', 'desktop-dist')


TAG_RE = re.compile(r'\s*<script src="/kwp/loader\.js[^"]*"></script>')


def main():
    ap = argparse.ArgumentParser(description='Install kwp (Kimi Wallpaper / 月与棱镜壁纸) into Kimi Code desktop-dist')
    ap.add_argument('--dir', default=default_dist(), help='Target desktop-dist directory')
    args = ap.parse_args()

    dist = os.path.abspath(args.dir)
    index_path = os.path.join(dist, 'index.html')
    if not os.path.isfile(index_path):
        raise SystemExit(f'index.html not found in {dist}. Pass --dir if custom install location.')
    loader_src = os.path.join(SRC_KWP, 'loader.js')
    if not os.path.isfile(loader_src):
        raise SystemExit(f'loader.js missing: {loader_src}')

    node = shutil.which('node')
    if node:
        try:
            subprocess.run([node, '--check', loader_src], check=True, capture_output=True, text=True)
        except Exception as e:
            raise SystemExit(f'loader.js failed node --check: {e}')

    with open(loader_src, 'rb') as f:
        hsh = hashlib.sha256(f.read())
    mp4p = os.path.join(SRC_KWP, 'wallpapers', 'moonlit-kimi.mp4')
    if os.path.isfile(mp4p):
        hsh.update(str(os.path.getsize(mp4p)).encode())
        hsh.update(open(mp4p, 'rb').read(65536))
    ver = hsh.hexdigest()[:10]

    bak_once = os.path.join(dist, 'index.html.bak-kwp')
    with open(index_path, 'r', encoding='utf-8') as f:
        html = f.read()
    if not os.path.exists(bak_once):
        shutil.copy2(index_path, bak_once)
    bak_dir = os.path.join(ROOT, 'backups')
    os.makedirs(bak_dir, exist_ok=True)
    ts = datetime.now().strftime('%Y%m%d_%H%M%S')
    with open(os.path.join(bak_dir, f'index.html.{ts}.html'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)

    had_kcm = '/kcm/loader.js' in html
    dst_kwp = os.path.join(dist, 'kwp')
    dst_walls = os.path.join(dst_kwp, 'wallpapers')
    src_walls = os.path.join(SRC_KWP, 'wallpapers')
    if os.path.isdir(dst_walls):
        keep = set(os.listdir(src_walls))
        for fname in os.listdir(dst_walls):
            if fname not in keep:
                fp = os.path.join(dst_walls, fname)
                if os.path.isfile(fp):
                    os.remove(fp)
    shutil.copytree(SRC_KWP, dst_kwp, dirs_exist_ok=True)

    clean_html = TAG_RE.sub('', html)
    tag = f'<script src="/kwp/loader.js?v={ver}"></script>'
    if '</head>' not in clean_html:
        raise SystemExit('</head> not found in index.html; aborted without writing')
    new_html = clean_html.replace('</head>', f'      {tag}\n</head>', 1)
    with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_html)

    with open(index_path, 'r', encoding='utf-8') as f:
        check_html = f.read()
    count_kwp = check_html.count('/kwp/loader.js')
    ok_kcm = ('/kcm/loader.js' in check_html) == had_kcm
    ok_files = all(os.path.isfile(os.path.join(dst_kwp, rel)) for rel in [
        'loader.js', 'style.css', 'wallpapers/moonlit-kimi.mp4'
    ])
    print('target:', dist)
    print('tag:', tag)
    print(f'kwp tag count: {count_kwp} (expect 1), KCM preserved: {ok_kcm}, files ok: {ok_files}')
    if count_kwp != 1 or not ok_kcm or not ok_files:
        raise SystemExit('post-install verification FAILED')
    print('INSTALL OK! Press Ctrl+R in your Kimi Code window to apply.')


if __name__ == '__main__':
    main()
