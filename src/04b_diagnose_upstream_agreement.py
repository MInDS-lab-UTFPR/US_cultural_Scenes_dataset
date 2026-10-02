"""Diagnose why recomputed venue scene scores (04) only approximately match
the upstream scene columns shipped in the source POI parquet (real source only).

Tests, in order:
  1. Agreement stratified by number of mapped categories. If the mapping and
     cleaning agree, single-category venues must match exactly.
  2. For multi-category venues, whether upstream equals mean / median / min /
     max / first / last of the listed categories' scores.
  3. For 2-category venues, how often upstream equals category 1, category 2,
     their mean, or none of these (i.e. needs a category not in `categories`).

Output: results/files/04b_agreement_by_ncat_<source>.csv
        results/files/04b_aggregation_tests_<source>.csv
        results/files/04b_two_category_match_<source>.csv
"""

from __future__ import annotations

import pandas as pd

from config import FILES_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, get_connection, quote_col, source_arg_parser

SAMPLE = 300_000
TOL = 1e-6


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    pdir = paths["processed_dir"]
    ensure_dir(FILES_DIR)
    con = get_connection()
    pois = f"'{pdir / '01_pois_with_geographies.parquet'}'"
    venues = f"'{pdir / '04_venue_scenes.parquet'}'"
    cols = [r[0] for r in con.execute(f"DESCRIBE SELECT * FROM {pois}").fetchall()]
    if not all(c in cols for c in SCENE_COLUMNS):
        raise SystemExit("Upstream scene columns not in 01 parquet; real source only.")
    q = quote_col

    # 1. agreement by n_categories bucket
    rows = []
    for label, cond in [("1", "v.n_categories = 1"), (">=2", "v.n_categories >= 2")]:
        sel = ", ".join(
            f"corr(v.{q(d)}, p.{q(d)}) AS r_{i}, avg(abs(v.{q(d)} - p.{q(d)})) AS mae_{i}"
            for i, d in enumerate(SCENE_COLUMNS)
        )
        r = con.execute(
            f"SELECT count(*) n, {sel} FROM {venues} v JOIN {pois} p USING (gmap_id) WHERE {cond}"
        ).fetchone()
        for i, d in enumerate(SCENE_COLUMNS):
            rows.append(
                dict(n_categories=label, n_venues=r[0], dimension=d,
                     pearson_r=r[1 + 2 * i], mae=r[2 + 2 * i])
            )
    by_ncat = pd.DataFrame(rows)
    by_ncat.to_csv(FILES_DIR / f"04b_agreement_by_ncat_{args.source}.csv", index=False)
    print(by_ncat.groupby("n_categories")[["pearson_r", "mae"]].mean())

    # 2. aggregation alternatives on a sample of multi-category venues
    mapping = pd.read_csv(paths["mapping"])
    con.register("mp", mapping)
    con.execute(f"""
        CREATE TABLE m AS
        SELECT p.gmap_id, trim(u.raw) AS category, u.pos
        FROM (SELECT gmap_id, categories FROM {pois}
              WHERE categories LIKE '%|%' USING SAMPLE {SAMPLE} ROWS) p,
        LATERAL (SELECT unnest(string_split(p.categories, '|')) AS raw,
                        generate_subscripts(string_split(p.categories, '|'), 1) AS pos) u""")
    con.execute("CREATE TABLE mm AS SELECT m.*, mp.* EXCLUDE (category) "
                "FROM m JOIN mp ON mp.category = m.category")
    con.execute(f"CREATE TABLE up AS SELECT gmap_id, "
                f"{', '.join(q(d) + ' AS u_' + str(i) for i, d in enumerate(SCENE_COLUMNS))} FROM {pois}")
    aggs = {
        "mean": "avg({x})", "median": "median({x})", "min": "min({x})",
        "max": "max({x})", "first": "arg_min({x}, pos)", "last": "arg_max({x}, pos)",
    }
    out = []
    for name, tmpl in aggs.items():
        cols_sql = ", ".join(f"{tmpl.format(x=q(d))} AS a_{i}" for i, d in enumerate(SCENE_COLUMNS))
        mae = ", ".join(f"avg(abs(a_{i} - u_{i}))" for i in range(len(SCENE_COLUMNS)))
        r = con.execute(
            f"SELECT {mae} FROM (SELECT gmap_id, {cols_sql} FROM mm GROUP BY gmap_id) "
            f"JOIN up USING (gmap_id)").fetchone()
        out.append(dict(aggregation=name, mean_mae=sum(r) / len(r)))
    agg_df = pd.DataFrame(out)
    agg_df.to_csv(FILES_DIR / f"04b_aggregation_tests_{args.source}.csv", index=False)
    print(agg_df)

    # 3. two-category venues: does upstream equal a listed category at all?
    con.execute(f"""
        CREATE TABLE two AS
        SELECT gmap_id, trim(split_part(categories, '|', 1)) c1, trim(split_part(categories, '|', 2)) c2
        FROM {pois} WHERE len(string_split(categories, '|')) = 2 USING SAMPLE {SAMPLE} ROWS""")
    sel = ", ".join(f"a.{q(d)} AS a_{i}, b.{q(d)} AS b_{i}" for i, d in enumerate(SCENE_COLUMNS))
    con.execute(f"CREATE TABLE j AS SELECT t.gmap_id, {sel}, up.* EXCLUDE (gmap_id) "
                f"FROM two t JOIN mp a ON a.category = t.c1 JOIN mp b ON b.category = t.c2 "
                f"JOIN up USING (gmap_id)")
    res = []
    for i, d in enumerate(SCENE_COLUMNS):
        eq1 = f"abs(u_{i} - a_{i}) < {TOL}"
        eq2 = f"abs(u_{i} - b_{i}) < {TOL}"
        eqm = f"abs(u_{i} - (a_{i} + b_{i}) / 2) < {TOL}"
        r = con.execute(
            f"SELECT avg(({eq1})::int), avg(({eq2})::int), avg(({eqm})::int), "
            f"avg((NOT ({eq1}) AND NOT ({eq2}) AND NOT ({eqm}))::int) FROM j").fetchone()
        res.append(dict(dimension=d, eq_cat1=r[0], eq_cat2=r[1], eq_mean=r[2], matches_none=r[3]))
    pd.DataFrame(res).to_csv(FILES_DIR / f"04b_two_category_match_{args.source}.csv", index=False)
    print(pd.DataFrame(res).round(3))


if __name__ == "__main__":
    main()
