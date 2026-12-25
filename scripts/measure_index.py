"""Measures an HNSW index against the exact search, and a filter for one customer. Writes src/data/scale.json.

The vectors are real: 200,000 passages of Wikipedia and 500 questions that people asked Google (Natural Questions),
from https://huggingface.co/datasets/Cohere/beir-embed-english-v3. The owner of each passage is made up by a seeded random pick.
The first run downloads about 460 MB. Everything stays in ~/.cache/plainly-measure.

Run: uv run --with faiss-cpu,numpy,pyarrow,fsspec,aiohttp scripts/measure_index.py
If Python finds no certificates on a Mac, set SSL_CERT_FILE=/etc/ssl/cert.pem first.
"""
import json
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import faiss
import numpy as np

REPO = "Cohere/beir-embed-english-v3"
REVISION = "f018922a46a51388348a307ec2fef28019a33026"
URL = f"https://huggingface.co/datasets/{REPO}/resolve/{REVISION}/nq/"
CACHE = Path.home() / ".cache/plainly-measure"
OUT = Path(__file__).resolve().parent.parent / "src/data/scale.json"
PIECES, SMALL, QUESTIONS, OWNERS, K = 200_000, 20_000, 500, 100, 10
LINKS, BUILD_EFFORT = 16, 64  # The defaults of pgvector.
EFFORTS = [10, 40, 100, 400]


def table(file, group):
    import fsspec
    import pyarrow.parquet as pq

    with fsspec.open(URL + file) as f:
        rows = pq.ParquetFile(f).read_row_group(group, columns=["emb"])["emb"].combine_chunks()
    return rows.values.to_numpy(zero_copy_only=False).astype("float32").reshape(len(rows), -1)


def load(name, file, groups, count):
    path = CACHE / f"{name}.npy"
    if not path.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(8) as pool:
            data = np.concatenate(list(pool.map(lambda g: table(file, g), range(groups))))[:count]
        faiss.normalize_L2(data)
        np.save(path, data)
    return np.load(path, mmap_mode="r")


def timed(search, questions):
    """The ids for each question, and the middle time for one question in milliseconds."""
    for q in questions[:100]:  # The first questions of a new search load memory, so they do not count.
        search(q[None])
    ids, times = [], []
    for q in questions:
        start = time.perf_counter()
        ids.append(search(q[None])[1][0])
        times.append(1000 * (time.perf_counter() - start))
    return ids, float(np.median(times))


def shared(found, right):
    return float(np.mean([len(set(a) & set(b)) for a, b in zip(found, right)]))


def built(pieces):
    """The index is slow to build, so it is saved, and a new run only measures."""
    path = CACHE / f"hnsw-{len(pieces)}.faiss"
    if not path.exists():
        faiss.omp_set_num_threads(6)
        graph = faiss.IndexHNSWFlat(pieces.shape[1], LINKS, faiss.METRIC_INNER_PRODUCT)
        graph.hnsw.efConstruction = BUILD_EFFORT
        start = time.perf_counter()
        graph.add(pieces)
        print(f"{len(pieces)} pieces: the index took {time.perf_counter() - start:.0f} s to build")
        faiss.write_index(graph, str(path))
    return faiss.read_index(str(path))


def compare(pieces, questions):
    size = pieces.shape[1]
    flat = faiss.IndexFlatIP(size)
    flat.add(pieces)
    graph = built(pieces)
    faiss.omp_set_num_threads(1)
    right, exact_ms = timed(lambda q: flat.search(q, K), questions)
    rows = []
    for effort in EFFORTS:
        how = faiss.SearchParametersHNSW(efSearch=effort)
        faiss.cvar.hnsw_stats.reset()
        found, ms = timed(lambda q: graph.search(q, K, params=how), questions)
        compared = faiss.cvar.hnsw_stats.ndis / (len(questions) + 100)
        rows.append({"effort": effort, "ms": round(ms, 2), "found": round(shared(found, right), 2), "compared": round(compared)})
    return graph, {"pieces": len(pieces), "exactMs": round(exact_ms, 1), "index": rows}


def filters(graph, pieces, questions):
    rng = np.random.default_rng(7)
    owner = rng.integers(0, OWNERS, len(pieces))
    asker = rng.integers(0, OWNERS, len(questions))
    own = [np.flatnonzero(owner == o) for o in range(OWNERS)]
    small = []
    for ids in own:
        index = faiss.IndexFlatIP(pieces.shape[1])
        index.add(pieces[ids])
        small.append(index)
    for q, a in zip(questions, asker):
        small[a].search(q[None], K)
    right, times = [], []
    for q, a in zip(questions, asker):
        start = time.perf_counter()
        _, near = small[a].search(q[None], K)
        times.append(1000 * (time.perf_counter() - start))
        right.append(own[a][near[0]])
    after = []
    for take in [10, 100, 1000]:
        how = faiss.SearchParametersHNSW(efSearch=take)
        found, ms = timed(lambda q: graph.search(q, take, params=how), questions)
        kept = [[i for i in ids if i >= 0 and owner[i] == a][:K] for ids, a in zip(found, asker)]
        counts = [len(x) for x in kept]
        after.append({"take": take, "back": round(float(np.mean(counts)), 2), "none": int(sum(c == 0 for c in counts)), "full": int(sum(c == K for c in counts)), "found": round(shared(kept, right), 2), "ms": round(ms, 2)})
    inside = []
    for effort in [40, 400]:
        found, times2 = [], []
        for q, a in zip(questions, asker):
            how = faiss.SearchParametersHNSW(efSearch=effort, sel=faiss.IDSelectorBatch(own[a]))
            start = time.perf_counter()
            _, ids = graph.search(q[None], K, params=how)
            times2.append(1000 * (time.perf_counter() - start))
            found.append([i for i in ids[0] if i >= 0])
        inside.append({"effort": effort, "back": round(float(np.mean([len(x) for x in found])), 2), "found": round(shared(found, right), 2), "ms": round(float(np.median(times2)), 2)})
    return {"owners": OWNERS, "ownPieces": round(len(pieces) / OWNERS), "questions": len(questions), "want": K, "after": after, "own": {"back": K, "ms": round(float(np.median(times)), 2)}, "inside": inside}


def main():
    pieces = load("passages", "corpus/0000.parquet", PIECES // 10_000, PIECES)
    questions = load("questions", "queries/test.parquet", 1, None)
    questions = questions[np.random.default_rng(1).choice(len(questions), QUESTIONS, replace=False)]
    _, small = compare(pieces[:SMALL], questions)
    graph, large = compare(pieces, questions)
    OUT.write_text(json.dumps({"numbers": pieces.shape[1], "questions": QUESTIONS, "k": K, "links": LINKS, "small": small, "large": large, "filter": filters(graph, pieces, questions)}, indent=1) + "\n")
    print(OUT.read_text())


if __name__ == "__main__":
    main()
