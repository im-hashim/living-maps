#!/usr/bin/env python3
"""Print the service dates each transit timetable (GTFS) of a city covers:  python3 tools/gtfs-dates.py cities/<city>
It reads the addresses in city.json "transit" and bake.json "gtfs", downloads each once, and reads calendar.txt,
calendar_dates.txt and feed_info.txt. Nothing is kept."""
import csv, io, json, os, sys, urllib.request, zipfile, datetime

d = sys.argv[1]
urls = [t['gtfs'] for t in json.load(open(os.path.join(d, 'city.json'))).get('transit', []) if t.get('gtfs')]
bj = os.path.join(d, 'bake.json')
if os.path.exists(bj): urls += [u for u in json.load(open(bj)).get('gtfs', []) if u not in urls]
today = datetime.date.today().strftime('%Y%m%d')
for u in urls:
    print(f'\n{u}')
    try: b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'living-maps feed check'}), timeout=120).read()
    except Exception as e: print('  could not download:', e); continue
    if not zipfile.is_zipfile(io.BytesIO(b)): print(f'  not a zip ({len(b)} bytes, starts {b[:60]!r})'); continue
    z = zipfile.ZipFile(io.BytesIO(b)); names = z.namelist(); rd = lambda f: list(csv.DictReader(io.TextIOWrapper(z.open(f), 'utf-8-sig')))
    print(f'  {len(b) // 1024} kB, files: {", ".join(sorted(names))}')
    if 'feed_info.txt' in names:
        for r in rd('feed_info.txt'): print('  feed_info:', {k: v for k, v in r.items() if 'date' in k or 'version' in k})
    if 'calendar.txt' in names:
        c = rd('calendar.txt'); s = sorted(r['start_date'] for r in c); e = sorted(r['end_date'] for r in c)
        live = sum(1 for r in c if r['start_date'] <= today <= r['end_date'])
        print(f'  calendar: {len(c)} services, starts {s[0]} to {s[-1]}, ends {e[0]} to {e[-1]}; {live} cover today ({today})')
    if 'calendar_dates.txt' in names:
        cd = rd('calendar_dates.txt'); ds = sorted(r['date'] for r in cd)
        if ds: print(f'  calendar_dates: {len(cd)} rows, {ds[0]} to {ds[-1]}; {sum(1 for r in cd if r["date"] == today and r["exception_type"] == "1")} added today')
    if 'trips.txt' in names: print('  trips:', len(rd('trips.txt')))
