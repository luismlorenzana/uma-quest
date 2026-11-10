#!/usr/bin/env python3
"""Persists owner-approved adult traveler source art to the private source-art area (Q52, D46).

The same release format ChatGPT used for Q46's batch 2 (uma-adult-traveler-source-art-release/1): an immutable tar.gz
of the approved sets, its inventory (every member's SHA-256), a manifest and a `latest` channel, under
gs://uma-platform-master-data/source-art/adult-travelers/<batch>/. Scope: only the named outfits' art folders, without
their prompts, generation receipts, input copies of master data or QA scratch, plus the shared references (the owner's
samples and the body standard). It refuses an outfit whose set isn't approved, uploads nothing that exists, reads every
member back after upload, and never touches the game's release channel. Nothing it reads or writes goes in git.

    python3 tools/traveler-keys/archive.py --batch batch-1 --outfits 106801,106701,112901,111501,113401 [--dry-run]
"""
import argparse, base64, gzip, hashlib, io, json, os, subprocess, sys, tarfile, tempfile
from datetime import datetime, timezone
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument('--from', dest='root', default=os.environ.get('TRAVELER_KEYS_DIR', '../uma-platform/content/authoring/traveler-keys'))
ap.add_argument('--batch', required=True)
ap.add_argument('--outfits', required=True)
ap.add_argument('--bucket', default='uma-platform-master-data')
ap.add_argument('--out', default='content/source-art')
ap.add_argument('--dry-run', action='store_true')
args = ap.parse_args()
ROOT = Path(args.root).resolve()
OUTFITS = [int(x) for x in args.outfits.split(',')]
EXCLUDE_DIRS = {'prompts', 'receipts', 'inputs', 'qa'}
ALLOWED = {'.png', '.webp', '.json', '.mjs', '.md', '.html', '.css', '.jpg'}
ENV = {**os.environ, 'CLOUDSDK_ACTIVE_CONFIG_NAME': 'default', 'CLOUDSDK_CORE_PROJECT': os.environ.get('CLOUDSDK_CORE_PROJECT', 'uma-rpg')}


def sha(path, alg='sha256'):
    h = hashlib.new(alg)
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode()


def gcloud(*a, capture=True):
    r = subprocess.run(['gcloud', 'storage', *a], env=ENV, capture_output=capture, text=True)
    if r.returncode != 0:
        raise RuntimeError(f'gcloud storage {" ".join(a)} failed: {r.stderr.strip()}')
    return r.stdout


def approval_of(outfit):
    """The owner's set approval for an outfit: the pilot's gate, or a batch approval record."""
    if outfit == 106801:
        m = json.loads((ROOT / '106801/manifest.json').read_text())
        g = m.get('gates', {}).get('set', {})
        if g.get('state') == 'approved':
            return {'outfitId': outfit, 'revision': m['revision'], 'ownerWord': g.get('ownerWord'), 'recordedAt': g.get('recordedAt'),
                    'manifest': '106801/manifest.json', 'personality': m.get('personality', {}).get('proposed')}
    for rec in ['approvals/q46-full-sets-r1.json', 'approvals/q46-batch2-full-sets-r1.json']:
        p = ROOT / rec
        if not p.exists():
            continue
        r = json.loads(p.read_text())
        for a in r.get('approvals', []):
            if a.get('outfitId') == outfit and a.get('state') == 'approved' and r.get('state') == 'approved':
                return {'outfitId': outfit, 'revision': a['revision'], 'ownerWord': a.get('ownerWord'), 'recordedAt': a.get('recordedAt'),
                        'manifest': f'{outfit}/revisions/{a["revision"]}/manifest.json', 'approvalRecord': rec, 'personality': a.get('personality')}
    raise SystemExit(f'{outfit} has no approved set: nothing is published')


catalog = [approval_of(o) for o in OUTFITS]
records = sorted({c['approvalRecord'] for c in catalog if 'approvalRecord' in c} | {'approvals/q46-shared-body-r2.json'})
roots = [str(o) for o in OUTFITS] + ['references'] + [r for r in records if (ROOT / r).exists()]
files = []
for top in roots:
    base = ROOT / top
    paths = [base] if base.is_file() else sorted(p for p in base.rglob('*') if p.is_file())
    for p in paths:
        rel = p.relative_to(ROOT)
        if any(part in EXCLUDE_DIRS for part in rel.parts) or any(part.startswith('.') for part in rel.parts):
            continue
        if p.suffix.lower() not in ALLOWED or p.is_symlink() or 'generation-ledger' in p.name:
            continue
        files.append({'file': rel.as_posix(), 'bytes': p.stat().st_size, 'sha256': sha(p)})

seed = {'files': files, 'catalog': catalog}
version = f'{args.batch}-' + hashlib.sha256(encoded(seed)).hexdigest()[:16]
prefix = f'gs://{args.bucket}/source-art/adult-travelers/{args.batch}'
release = f'{prefix}/releases/{version}'
total = sum(f['bytes'] for f in files)
print(json.dumps({'version': version, 'outfits': OUTFITS, 'files': len(files), 'bytes': total}))
if args.dry_run:
    sys.exit(0)

out = Path(args.out).resolve() / args.batch / version
out.mkdir(parents=True, exist_ok=True)
inventory = {'format': 'uma-adult-traveler-source-art/1', 'version': version, 'scope': 'approved-source-art', 'deliveryCatalog': catalog,
             'files': files, 'notes': 'Owner-approved adult traveler sets with their references; prompts, generation receipts, input copies of master data and QA scratch excluded.'}
ib = encoded(inventory)
(out / 'inventory.json').write_bytes(ib)
archive = out / f'{version}.tar.gz'
if not archive.exists():
    with archive.open('wb') as dst, gzip.GzipFile(filename='', mode='wb', fileobj=dst, compresslevel=1, mtime=0) as gz, \
            tarfile.open(fileobj=gz, mode='w|', format=tarfile.PAX_FORMAT) as tf:
        info = tarfile.TarInfo('delivery-inventory.json'); info.size = len(ib); info.mode = 0o644; info.mtime = 0
        tf.addfile(info, io.BytesIO(ib))
        for row in files:
            info = tarfile.TarInfo('traveler-keys/' + row['file']); info.size = row['bytes']; info.mode = 0o644; info.mtime = 0
            with (ROOT / row['file']).open('rb') as f:
                tf.addfile(info, f)
archive_sha = sha(archive)
manifest = {'format': 'uma-adult-traveler-source-art-release/1', 'version': version, 'scope': 'approved-source-art', 'deliveryCatalog': catalog,
            'inventory': {'uri': f'{release}/inventory.json', 'sha256': hashlib.sha256(ib).hexdigest(), 'files': len(files), 'bytes': total},
            'archive': {'uri': f'{release}/{archive.name}', 'sha256': archive_sha, 'md5': base64.b64encode(bytes.fromhex(sha(archive, 'md5'))).decode(), 'bytes': archive.stat().st_size},
            'runtime': 'uma-quest builds its key pack from these sets (Q45, D45); game release channels are unchanged.'}
mb = encoded(manifest)
(out / 'manifest.json').write_bytes(mb)
channel = {'version': version, 'scope': 'approved-source-art', 'manifest': f'{release}/manifest.json', 'manifestSha256': hashlib.sha256(mb).hexdigest(),
           'outfitIds': OUTFITS, 'updatedAt': datetime.now(timezone.utc).isoformat()}
(out / 'channel.json').write_bytes(encoded(channel))

# Upload: the release's files never overwritten, then the channel; then everything read back.
for name in [archive.name, 'inventory.json', 'manifest.json']:
    gcloud('cp', '--no-clobber', str(out / name), f'{release}/{name}')
gcloud('cp', str(out / 'channel.json'), f'{prefix}/channels/latest.json')
with tempfile.TemporaryDirectory() as tmp:
    back = Path(tmp) / archive.name
    gcloud('cp', f'{release}/{archive.name}', str(back))
    if sha(back) != archive_sha:
        raise RuntimeError('The archive read back differs')
    want = {f'traveler-keys/{r["file"]}': r['sha256'] for r in files}
    checked = 0
    with tarfile.open(back, 'r:gz') as tf:
        for m in tf:
            if m.name in want:
                h = hashlib.sha256(tf.extractfile(m).read()).hexdigest()
                if h != want[m.name]:
                    raise RuntimeError(f'{m.name} differs after upload')
                checked += 1
    if checked != len(files):
        raise RuntimeError(f'Only {checked} of {len(files)} members read back')
if json.loads(gcloud('cat', f'{prefix}/channels/latest.json'))['version'] != version:
    raise RuntimeError('The channel read back differs')
receipt = {'version': version, 'release': release, 'channel': f'{prefix}/channels/latest.json', 'members': len(files), 'membersVerified': checked,
           'archiveSha256': archive_sha, 'publishedAt': datetime.now(timezone.utc).isoformat()}
(out / 'publication-receipt.json').write_bytes(encoded(receipt))
gcloud('cp', '--no-clobber', str(out / 'publication-receipt.json'), f'{release}/publication-receipt.json')
print(json.dumps(receipt))
