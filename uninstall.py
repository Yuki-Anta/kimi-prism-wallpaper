import argparse
import os
import re
import shutil
from install import default_dist

TAG_RE = re.compile(r'\s*<script src="/kwp/loader\.js[^"]*"></script>')


def main():
    ap = argparse.ArgumentParser(description='Uninstall kwp (Kimi Wallpaper) without touching KCM or other patches')
    ap.add_argument('--dir', default=default_dist(), help='Target desktop-dist directory')
    ap.add_argument('--keep-files', action='store_true', help='Only remove the script tag, keep desktop-dist/kwp folder')
    args = ap.parse_args()

    dist = os.path.abspath(args.dir)
    index_path = os.path.join(dist, 'index.html')
    if not os.path.isfile(index_path):
        raise SystemExit(f'index.html not found in {dist}')

    with open(index_path, 'r', encoding='utf-8') as f:
        html = f.read()
    had_kcm = '/kcm/loader.js' in html
    new_html = TAG_RE.sub('', html)
    with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(new_html)

    dst_kwp = os.path.join(dist, 'kwp')
    if not args.keep_files and os.path.isdir(dst_kwp):
        shutil.rmtree(dst_kwp)

    with open(index_path, 'r', encoding='utf-8') as f:
        check_html = f.read()
    assert 'kwp/loader.js' not in check_html
    assert ('/kcm/loader.js' in check_html) == had_kcm
    print('UNINSTALL OK. Press Ctrl+R in your Kimi Code window to restore official appearance.')


if __name__ == '__main__':
    main()
