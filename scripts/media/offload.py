#!/usr/bin/env python3
"""Move Datariot clips from Supabase Storage to Cloudflare R2, keeping a small share in Supabase.

    plan  list the bucket and choose what stays (smallest clips, up to --keep-mb)
    copy  copy the rest to R2 and compare every file with the original; safe to re-run
    sql   print the link changes for the files that passed the check

R2 has no spending cap of its own, so copy counts what is already there and refuses to go past --max-gb
(10 GB are free). Supabase gives 5 GB of downloads per billing month, so one run stops at --download-gb;
clips that exist nowhere else go first, clips that can be fetched again from Wikimedia Commons go last.
Nothing is ever deleted from Supabase, so the old links keep working until someone cleans up by hand.
Environment: SUPABASE_URL, SUPABASE_ANON_KEY, and for copy also CF_ACCOUNT_ID, CF_API_TOKEN, R2_BUCKET.
"""
import argparse, concurrent.futures, hashlib, json, os, sys, urllib.parse, urllib.request
from pathlib import Path

BUCKET = 'videos'
MEDIA = os.environ.get('MEDIA_URL', 'https://pub-2ff5fcb0788246d298a7f5474e3e2db4.r2.dev').rstrip('/')
CLOUDFLARE = os.environ.get('CF_API_URL', 'https://api.cloudflare.com/client/v4')
AGENT = {'user-agent': 'media-offload/1.0'}


def env(name):
    return os.environ.get(name) or sys.exit(f'Set {name} first.')


def call(url, headers=None, body=None, method=None, timeout=60):
    request = urllib.request.Request(url, body, {**AGENT, **(headers or {})}, method=method)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.headers, response.read()


def source(path):
    return f"{env('SUPABASE_URL').rstrip('/')}/storage/v1/object/public/{BUCKET}/{urllib.parse.quote(path)}"


def target(path):
    return f'{MEDIA}/{BUCKET}/{urllib.parse.quote(path)}'


def list_files():
    key, folders = env('SUPABASE_ANON_KEY'), ['']
    headers = {'apikey': key, 'authorization': f'Bearer {key}', 'content-type': 'application/json'}
    while folders:
        folder, offset = folders.pop(), 0
        while True:
            query = {'prefix': folder, 'limit': 1000, 'offset': offset, 'sortBy': {'column': 'name', 'order': 'asc'}}
            rows = json.loads(call(f"{env('SUPABASE_URL').rstrip('/')}/storage/v1/object/list/{BUCKET}", headers, json.dumps(query).encode())[1])
            for row in rows:
                path = f"{folder}/{row['name']}" if folder else row['name']
                meta = row.get('metadata') or {}
                if row['id'] is None:
                    folders.append(path)
                elif str(meta.get('mimetype', '')).startswith('video/'):
                    yield {'path': path, 'size': meta['size'], 'mime': meta['mimetype']}
            if len(rows) < 1000:
                break
            offset += 1000


def make_plan(files, keep_bytes):
    kept = 0
    for item in sorted(files, key=lambda f: (f['size'], f['path'])):
        stays = kept + item['size'] <= keep_bytes
        kept += item['size'] if stays else 0
        yield {**item, 'keep': stays}


def r2_files():
    base = f"{CLOUDFLARE}/accounts/{env('CF_ACCOUNT_ID')}/r2/buckets/{env('R2_BUCKET')}/objects"
    sizes, cursor = {}, ''
    while True:
        query = urllib.parse.urlencode({'per_page': 1000, **({'cursor': cursor} if cursor else {})})
        page = json.loads(call(f'{base}?{query}', {'authorization': f"Bearer {env('CF_API_TOKEN')}"})[1])
        if not page.get('success'):
            sys.exit('Stopped: could not read how full R2 is.')
        sizes.update((row['key'], int(row['size'])) for row in page['result'])
        info = page.get('result_info') or {}
        cursor = info.get('cursor')
        if not cursor or not info.get('is_truncated'):
            return sizes


def urgency(item):
    return (item['path'].startswith('editorial/diverse-500-'), item['path'].startswith('editorial/'), item['path'])


def fit(items, limit_bytes):
    used = 0
    for item in items:
        if used + item['size'] <= limit_bytes:
            used += item['size']
            yield item


def copy_one(item):
    path = item['path']
    body = call(source(path), timeout=180)[1]
    if len(body) != item['size']:
        raise ValueError(f"downloaded {len(body)} of {item['size']} bytes")
    api = f"{CLOUDFLARE}/accounts/{env('CF_ACCOUNT_ID')}/r2/buckets/{env('R2_BUCKET')}/objects/{urllib.parse.quote(f'{BUCKET}/{path}')}"
    call(api, {'authorization': f"Bearer {env('CF_API_TOKEN')}", 'content-type': item['mime'],
               'cache-control': 'public, max-age=31536000, immutable'}, body, 'PUT', 180)
    stored = call(api, {'authorization': f"Bearer {env('CF_API_TOKEN')}"}, timeout=180)[1]
    if hashlib.sha256(stored).digest() != hashlib.sha256(body).digest():
        raise ValueError('the stored copy differs from the original')


def literal(value):
    return "'" + value.replace("'", "''") + "'"


def make_sql(paths):
    pairs = ',\n'.join(f'  ({literal(source(p))}, {literal(target(p))})' for p in sorted(paths))
    updates = '\n'.join(f'update public.{table} t set {column} = m.new_url from moved m where t.{column} = m.old_url;'
                        for table, column in (('videos', 'url'), ('videos', 's3_url'), ('posts', 'video_url')))
    return f'begin;\ncreate temp table moved (old_url text primary key, new_url text not null) on commit drop;\ninsert into moved values\n{pairs};\n{updates}\ncommit;\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('step', choices=['plan', 'copy', 'sql'])
    parser.add_argument('--dir', type=Path, required=True, help='folder for plan.json and done.txt')
    parser.add_argument('--keep-mb', type=int, default=600, help='how much video stays in Supabase')
    parser.add_argument('--limit', type=int, help='copy only this many files (for a trial run)')
    parser.add_argument('--max-gb', type=float, default=9, help='never store more than this in R2')
    parser.add_argument('--download-gb', type=float, default=4.5, help='download at most this much from Supabase per run')
    args = parser.parse_args()
    args.dir.mkdir(parents=True, exist_ok=True)
    plan_file, done_file = args.dir / 'plan.json', args.dir / 'done.txt'
    done = set(done_file.read_text().splitlines()) if done_file.exists() else set()

    if args.step == 'plan':
        plan = list(make_plan(list_files(), args.keep_mb * 10**6))
        plan_file.write_text(json.dumps(plan))
        for name, keep in (('stay in Supabase', True), ('move to R2', False)):
            group = [f['size'] for f in plan if f['keep'] is keep]
            print(f'{name}: {len(group)} clips, {sum(group) / 1e9:.2f} GB')
    elif args.step == 'copy':
        plan = json.loads(plan_file.read_text())
        waiting = sorted((f for f in plan if not f['keep'] and f['path'] not in done), key=urgency)
        todo = list(fit(waiting, args.download_gb * 10**9))[:args.limit]
        stored = r2_files()
        total = sum(stored.values()) + sum(f['size'] - stored.get(f"{BUCKET}/{f['path']}", 0) for f in todo)
        if total > args.max_gb * 10**9:
            sys.exit(f'Stopped before copying: R2 would hold {total / 1e9:.2f} GB, the limit is {args.max_gb:g} GB.')
        failed = 0
        with concurrent.futures.ThreadPoolExecutor(4) as pool, done_file.open('a') as log:
            jobs = {pool.submit(copy_one, item): item['path'] for item in todo}
            for job in concurrent.futures.as_completed(jobs):
                if job.exception():
                    failed += 1
                    print(f'failed {jobs[job]}: {job.exception()}', file=sys.stderr)
                else:
                    log.write(jobs[job] + '\n')
                    log.flush()
        print(f'copied {len(todo) - failed}, failed {failed}, left for the next run {len(waiting) - len(todo)}')
        sys.exit(1 if failed else 0)
    elif done:
        print(make_sql(done), end='')
    else:
        sys.exit('No checked copies yet: run copy first.')


if __name__ == '__main__':
    main()
