"""
Makes backend/data/areas.json.gz: for every street in Australia, the electorates,
council and statistical areas it is in, with house numbers only where a street
crosses a boundary. The format is described in frontend/src/lib/areas.ts.

    pip install duckdb
    python backend/scripts/build-areas.py /somewhere/with/3GB/free

Run it again when electorates are redrawn, after changing RELEASE and EDITION.

The source is G-NAF, the national address file, already matched to Geoscape's
Administrative Boundaries and the ABS's 2021 areas by the open source
gnaf-loader project (https://github.com/minus34/gnaf-loader). The official
files are on data.gov.au. Both need the attribution in backend/data/README.md.
"""

import collections
import concurrent.futures
import gzip
import json
import os
import re
import sys
import urllib.parse
import urllib.request

import duckdb

RELEASE = "202611"
# Saved with each person's areas, so an old answer is never read against new boundaries.
EDITION = "Electorates and councils November 2026; ABS areas 2021"

BUCKET = "https://s3-ap-southeast-2.amazonaws.com/minus34.com"
TABLES = ["address_principals", "address_principal_admin_boundaries", "address_principal_census_2021_boundaries"]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "areas.json.gz")

# Areas are made less exact until at least this many addresses share the same answer.
MIN_ADDRESSES = 200
# In the order of AREA_KEYS in frontend/src/lib/areas.ts.
FIELDS = ["postcode", "state", "fed", "lower", "upper", "council", "ward", "sa2", "region", "remoteness"]


def download(folder):
    def fetch(key):
        path = os.path.join(folder, *key.split("/")[-2:])
        if not os.path.exists(path):
            os.makedirs(os.path.dirname(path), exist_ok=True)
            urllib.request.urlretrieve(f"{BUCKET}/{key}", path + ".part")
            os.rename(path + ".part", path)

    keys = []
    for table in TABLES:
        query = urllib.parse.urlencode({"list-type": 2, "prefix": f"opendata/geoscape-{RELEASE}/geoparquet/{table}/"})
        listing = urllib.request.urlopen(f"{BUCKET}?{query}").read().decode()
        found = re.findall(r"<Key>([^<]+\.parquet)</Key>", listing)
        if not found or "<IsTruncated>true" in listing:
            sys.exit(f"Could not list every file of {table}")
        keys += found
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        list(pool.map(fetch, keys))


def name(text):
    """BRUNSWICK EAST -> Brunswick East, O'CONNOR -> O'Connor, MCEWEN -> McEwen, WARREN - BLACKWOOD -> Warren-Blackwood"""
    if not text:
        return ""
    text = re.sub(r"\s+-\s+", "-", text).lower()
    text = re.sub(r"(^|[\s(/-])([a-z])", lambda m: m[1] + m[2].upper(), text)
    text = re.sub(r"\b([OD]')([a-z])", lambda m: m[1] + m[2].upper(), text)
    return re.sub(r"\bMc([a-z])", lambda m: "Mc" + m[1].upper(), text)


def runs(numbers):
    """{house number: areas it can be in} -> [[area, first, last, step], ...], each side of the street on its own"""
    out = []
    for side in (0, 1):
        open_runs = {}
        for number in sorted(n for n in numbers if n % 2 == side):
            areas = numbers[number]
            for area in [a for a in open_runs if a not in areas]:
                out.append(open_runs.pop(area))
            for area in areas:
                open_runs.setdefault(area, [area, number, number, 2])[2] = number
        out += open_runs.values()
    # The same run on both sides becomes one.
    merged = []
    for run in sorted(out):
        last = merged[-1] if merged else None
        if last and last[0] == run[0] and last[3] == 2 and abs(last[1] - run[1]) == 1 and abs(last[2] - run[2]) == 1:
            merged[-1] = [run[0], min(last[1], run[1]), max(last[2], run[2]), 1]
        else:
            merged.append(run)
    return merged


def main():
    folder = sys.argv[1]
    download(folder)
    db = duckdb.connect(os.path.join(folder, "areas.duckdb"))
    table = lambda t: f"'{folder}/{t}/*.parquet'"
    print("Matching addresses to areas")
    db.execute(f"""
        create or replace table address as
        select coalesce(p.postcode, p.locality_postcode) postcode, p.locality_name suburb,
            concat_ws(' ', p.street_name, p.street_type, p.street_suffix) street, p.number_first first, p.number_last last,
            if(p.state = 'OT', 'Other territories', p.state) state, b.ce_name fed, b.se_lower_name lower,
            -- Western Australia's upper house is one statewide electorate, so it says nothing.
            if(b.se_upper_name = 'LEGISLATIVE COUNCIL', null, b.se_upper_name) upper,
            if(b.lga_name is null or b.lga_name ilike '%uninc%' or b.lga_name ilike 'un-inc%', 'No council', b.lga_name) council,
            regexp_replace(b.ward_name, ' Ward$', '') ward, c.sa2_name_2021 sa2, c.gccsa_name_2021 region, regexp_replace(c.ra_name_2021, '( of)? Australia$', '') remoteness
        from {table(TABLES[0])} p
        join (select distinct on (gnaf_pid) * from {table(TABLES[1])}) b using (gnaf_pid)
        join {table(TABLES[2])} c using (gnaf_pid)
        where coalesce(p.postcode, p.locality_postcode) is not null and p.street_name is not null and b.ce_name is not null
    """)

    fine = ", ".join(FIELDS)
    coarse = ", ".join(f for f in FIELDS if f not in ("sa2", "ward"))
    db.execute(f"""
        create or replace table counted as
        select *, count(*) over (partition by {fine}) n_fine, count(*) over (partition by {coarse}) n_coarse from address
    """)
    db.execute(f"""
        create or replace table placed as
        select postcode as typed, suburb, street, first, last,
            if(n_fine < {MIN_ADDRESSES} and n_coarse < {MIN_ADDRESSES}, null, postcode) postcode,
            if(n_fine < {MIN_ADDRESSES}, null, ward) ward, if(n_fine < {MIN_ADDRESSES}, null, sa2) sa2,
            {", ".join(f for f in FIELDS if f not in ("postcode", "ward", "sa2"))}
        from counted
    """)
    total, small, no_postcode = db.sql("select count(*), count(*) filter (sa2 is null), count(*) filter (postcode is null) from placed").fetchall()[0]
    print(f"{total:,} addresses; {small:,} made less exact, {no_postcode:,} of them without a postcode")

    print("Grouping by street")
    db.execute(f"create or replace table area as select row_number() over () id, * from (select distinct {fine} from placed)")
    same = " and ".join(f"p.{f} is not distinct from a.{f}" for f in FIELDS)
    db.execute(f"create or replace table located as select typed, suburb, street, first, last, a.id from placed p join area a on {same}")
    tidy = {"fed", "lower", "upper"}
    areas = {row[0]: [name(v) if f in tidy else (v or "") for f, v in zip(FIELDS, row[1:])] for row in db.sql(f"select id, {fine} from area").fetchall()}

    postcodes = collections.defaultdict(lambda: {"areas": [], "suburbs": collections.defaultdict(dict)})
    index = {}

    def local(postcode, area):
        """The area's place in its postcode's own list."""
        if (postcode, area) not in index:
            index[postcode, area] = len(postcodes[postcode]["areas"])
            postcodes[postcode]["areas"].append(areas[area])
        return index[postcode, area]

    whole = split = 0
    for postcode, suburb, street, ids in db.sql("select typed, suburb, street, list(distinct id order by id) from located group by all order by all").fetchall():
        here = [local(postcode, i) for i in ids]
        postcodes[postcode]["suburbs"][name(suburb)][name(street)] = here[0] if len(here) == 1 else [[i] for i in here]
        whole += len(here) == 1
        split += len(here) > 1

    numbers = collections.defaultdict(lambda: collections.defaultdict(set))
    for postcode, suburb, street, area, number in db.sql("""
        with s as (select typed, suburb, street from located group by all having count(distinct id) > 1)
        select distinct typed, suburb, street, id, try_cast(regexp_extract(unnest([first, last]), '\\d+') as int) number from located join s using (typed, suburb, street)
    """).fetchall():
        if number:
            numbers[postcode, suburb, street][number].add(local(postcode, area))
    for (postcode, suburb, street), known in numbers.items():
        places = postcodes[postcode]["suburbs"][name(suburb)]
        found = runs(known)
        numbered = {run[0] for run in found}
        places[name(street)] = [area for area in places[name(street)] if area[0] not in numbered] + found

    body = json.dumps({"edition": EDITION, "postcodes": postcodes}, separators=(",", ":"), ensure_ascii=False).encode()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=9, mtime=0, filename="") as out:
        out.write(body)
    print(f"{len(postcodes):,} postcodes, {whole:,} streets in one area, {split:,} that cross a boundary")
    print(f"{len(body) / 1e6:.1f} MB, {os.path.getsize(OUT) / 1e6:.1f} MB compressed")


main()
