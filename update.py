#!/usr/bin/env python3
"""Tambah atau ganti harga satu hari di data.json, dengan pemeriksaan wajar.

Contoh:
  python3 update.py --tanggal 2026-11-30 --beli 2520000 --buyback 2175000 \
      --pecahan '{"0.5":1310000,"1":2520000}'
"""
import argparse, datetime as dt, json, pathlib, re, sys

WIB = dt.timezone(dt.timedelta(hours=7))

def rupiah(text):
    """Terima 2514000, 2.514.000, atau Rp 2,514,000."""
    bersih = re.sub(r'(?i)rp|[\s.,]', '', str(text))
    if not re.fullmatch(r'[0-9]+', bersih):
        raise argparse.ArgumentTypeError(f'bukan angka rupiah: {text!r}')
    return int(bersih)

def daftar_pecahan(text):
    """Terima JSON {"gram": harga} atau 0.5=1307000; 5=12345000."""
    if text.strip().startswith('{'):
        return {float(g): rupiah(h) for g, h in json.loads(text).items()}
    hasil = {}
    for bagian in filter(str.strip, re.split(r'[;\n]', text)):
        g, sama, h = bagian.partition('=')
        if not sama:
            sys.exit('DITOLAK: format pecahan harus seperti 0.5=1307000; 5=12345000')
        hasil[float(g.strip().replace(',', '.'))] = rupiah(h)
    return hasil

p = argparse.ArgumentParser()
p.add_argument('--tanggal', default='', help='YYYY-MM-DD; kosong berarti hari ini (WIB)')
p.add_argument('--beli', type=rupiah, required=True)
p.add_argument('--buyback', type=rupiah, required=True)
p.add_argument('--pecahan', default='', help='JSON atau 0.5=1307000; 5=12345000; boleh sebagian')
p.add_argument('--sumber', default='', help='keterangan asal data yang tampil di situs')
p.add_argument('--paksa', action='store_true', help='terima perubahan di atas 10%%')
a = p.parse_args()

path = pathlib.Path(__file__).with_name('data.json')
d = json.loads(path.read_text(encoding='utf-8'))
today = dt.datetime.now(WIB).date()
a.tanggal = a.tanggal.strip() or today.isoformat()
try:
    day = dt.date.fromisoformat(a.tanggal)
except ValueError:
    sys.exit('DITOLAK: tanggal harus berformat YYYY-MM-DD')
a.tanggal = day.isoformat()
last = d['riwayat'][-1]

def stop(msg):
    sys.exit('DITOLAK: ' + msg)

if day > today: stop('tanggal ada di masa depan')
if a.tanggal < last[0]: stop('tanggal lebih lama daripada data terakhir ' + last[0])
if not 0 < a.buyback < a.beli: stop('buyback harus lebih kecil daripada harga beli')
for name, new, old in (('beli', a.beli, last[1]), ('buyback', a.buyback, last[2])):
    if abs(new / old - 1) > 0.10 and not a.paksa:
        stop(f'harga {name} berubah lebih dari 10%; cek ulang sumbernya')

sizes = daftar_pecahan(a.pecahan)
if sizes.get(1.0, a.beli) != a.beli: stop('harga pecahan 1 gram tidak sama dengan harga beli')
sizes[1.0] = a.beli  # harga 1 gram selalu mengikuti harga beli
for g, h in sizes.items():
    if not (g > 0 and 0.85 < h / (g * a.beli) < 1.15): stop(f'harga pecahan {g} gram tidak wajar')

row = [a.tanggal, a.beli, a.buyback]
if last[0] == a.tanggal: d['riwayat'][-1] = row
else: d['riwayat'].append(row)
merged = {float(g): h for g, h in d['pecahan']}
merged.update(sizes)
d['pecahan'] = [[int(g) if g == int(g) else g, h] for g, h in sorted(merged.items())]
# tanggal pecahan hanya maju bila semua pecahan ikut diperbarui
if set(merged) == set(sizes): d['pecahan_tanggal'] = a.tanggal
if a.sumber.strip(): d['sumber'] = a.sumber.strip()
d['diperbarui'] = dt.datetime.now(WIB).isoformat(timespec='seconds')

out = []
for k, v in d.items():
    if k == 'riwayat':
        v = '[\n' + ',\n'.join('    ' + json.dumps(r) for r in v) + '\n  ]'
    else:
        v = json.dumps(v, ensure_ascii=False)
    out.append(f'  "{k}": {v}')
path.write_text('{\n' + ',\n'.join(out) + '\n}\n', encoding='utf-8')
print('OK', row)
