"""Start the pack workshop: python -m jaeger_avatar.workshop [--port N] [--browser | --no-window]"""
import argparse
import time
import webbrowser
from pathlib import Path

from .server import Workshop

ROOT = Path(__file__).resolve().parents[2]


def main(argv=None):
    parser = argparse.ArgumentParser(description="Jaeger Avatar's pack workshop: view, test and edit avatar packs on the animation module.")
    parser.add_argument("--port", type=int, default=8791)
    parser.add_argument("--browser", action="store_true", help="open in a browser tab instead of a window of its own")
    parser.add_argument("--no-window", action="store_true", help="open nothing; the address is printed")
    args = parser.parse_args(argv)
    shop = Workshop(ROOT, port=args.port).start()
    print(f"Pack workshop: {shop.url}", flush=True)
    try:
        if args.browser:
            webbrowser.open(shop.url)
        if args.browser or args.no_window:
            while True:
                time.sleep(3600)
        import webview                                     # the app's own window, as Jaeger Agent's is
        webview.create_window("Jaeger Avatar · Pack workshop", shop.url, width=1440, height=900, min_size=(900, 600), background_color="#111722")
        webview.start()
    except KeyboardInterrupt:
        pass
    finally:
        shop.stop()


if __name__ == "__main__":
    main()
