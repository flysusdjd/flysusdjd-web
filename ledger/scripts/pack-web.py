"""把记账本前端打成一个可以直接拖到 Netlify 的 zip。

默认输出至项目根目录的 ledger-deploy.zip，可用 --out 指定其他路径。

为什么要放 Netlify：*.workers.dev 在国内被墙（TLS 直接被干扰），
所以静态文件放 Netlify（国内能开），API 仍跑在 Cloudflare Worker 上，
由 netlify/_redirects 把 /api/* 转发过去。

注意：_redirects 不能放在 web/ 里 —— wrangler 部署 Worker 时会把它当成
Workers 的 assets 规则，而 Workers 只允许指向相对路径的 200 代理，
会直接报 100324 部署失败。
"""
import argparse
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
OUT = ROOT.parent / "ledger-deploy.zip"

# 只发布应用、离线缓存和安装清单实际引用的资源。新增静态文件时同步更新。
PUBLIC_FILES = (
    "index.html", "styles.css", "orchard.css", "app.js", "orchard.js", "lunar.js",
    "sw.js", "manifest.webmanifest", "art/orchard.webp", "icons/orchard.svg",
    "icons/orchard-192.png", "icons/orchard-512.png",
    "icons/orchard-maskable-192.png", "icons/orchard-maskable-512.png",
)


def main():
    parser = argparse.ArgumentParser(description="打包家庭记账本 Netlify 前端")
    parser.add_argument("--out", type=Path, default=OUT, help="输出 zip 路径（默认 %(default)s）")
    out = parser.parse_args().out.resolve()
    files = {name: WEB / name for name in PUBLIC_FILES}
    # Netlify 的代理规则只写进压缩包，避免影响 Worker 静态资源。
    files["_redirects"] = ROOT / "netlify" / "_redirects"
    for path in files.values():
        if not path.is_file():
            parser.error(f"缺少发布文件 {path}")
    if out.suffix.lower() != ".zip":
        parser.error("--out 请指定 .zip 文件")
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for name, path in files.items():
            zf.write(path, name)
            print(f"  + {name}")
    print(f"saved {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
