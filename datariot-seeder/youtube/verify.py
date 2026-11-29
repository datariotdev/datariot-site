"""Check that every YouTube link in a curated selection is public and allows embedding.

Uses YouTube's official oEmbed endpoint: 200 means the video is public and embeddable,
401 means the owner disabled embedding, 400/404 means it is private, removed or malformed.

usage: python3 datariot-seeder/youtube/verify.py src/lib/curated/youtube.json
"""
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor


def check(url):
    endpoint = "https://www.youtube.com/oembed?" + urllib.parse.urlencode({"url": url, "format": "json"})
    try:
        with urllib.request.urlopen(endpoint, timeout=30) as response:
            data = json.load(response)
            return url, response.status, data.get("author_name", "")
    except urllib.error.HTTPError as error:
        return url, error.code, ""


def main(path):
    items = json.load(open(path, encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(check, [item["source_url"] for item in items]))
    failed = [result for result in results if result[1] != 200]
    for url, status, author in results:
        print(f"{'ok ' if status == 200 else 'BAD'} {status} {url} {author}")
    print(f"\n{len(results) - len(failed)} of {len(results)} videos are public and embeddable.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
