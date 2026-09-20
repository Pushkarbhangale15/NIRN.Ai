"""
reranker.py — cross-encoder reranking for conflict detection candidates.

Lazy-loads BAAI/bge-reranker-v2-m3 (or whatever RERANKER_MODEL_NAME is set to)
on first use.  The model is multilingual (English + Marathi Devanagari) and
small enough to run comfortably on CPU for 15-20 candidates per clause.

Public API
----------
rerank_candidates(clause, candidates, top_k) -> (List[CorpusHit], Dict[Tuple[str, str], float])
    Returns a new list of up to `top_k` candidates, re-sorted by the cross-encoder's
    relevance score (descending), PLUS a map of every scored candidate's reranker score
    (keyed the same way callers already key candidates: (gr_id, snippet)) -- including
    candidates that did NOT make the top_k cut, so callers can record "how close" an
    excluded candidate actually was. The original `candidates` list is not mutated.
"""

import logging
import threading
from typing import Dict, List, Tuple

from schemas import CorpusHit

logger = logging.getLogger("nirn.conflict_detection.reranker")

_reranker = None
_reranker_lock = threading.Lock()


def _load_reranker():
    global _reranker
    with _reranker_lock:
        if _reranker is None:
            from sentence_transformers import CrossEncoder
            from config import settings
            logger.info("Loading cross-encoder reranker: %s", settings.RERANKER_MODEL_NAME)
            _reranker = CrossEncoder(settings.RERANKER_MODEL_NAME)
            logger.info("Reranker loaded.")
    return _reranker


def rerank_candidates(
    clause: str,
    candidates: List[CorpusHit],
    top_k: int,
) -> Tuple[List[CorpusHit], Dict[Tuple[str, str], float]]:
    """
    Score each candidate's snippet against the draft clause using a cross-encoder
    and return the top `top_k` candidates sorted by reranker score (descending).

    Falls back to the original order (bi-encoder score) if:
    - the candidate list is empty
    - the reranker fails for any reason (logged as a warning, not raised)

    Parameters
    ----------
    clause     : The draft clause text (query side of the cross-encoder pair).
    candidates : Full retrieval pool from vector search + jurisdiction hits.
    top_k      : How many to return after reranking (typically CANDIDATES_PER_CLAUSE).

    Returns
    -------
    (top_hits, scores_by_key):
      top_hits      : up to `top_k` CorpusHit objects in reranker-score order.
      scores_by_key : {(gr_id, snippet): reranker_score} for EVERY candidate that was
                      actually scored (not just top_hits) -- empty dict on the
                      empty-input or reranker-failure fallback paths, since no
                      cross-encoder score exists in either case.
    """
    if not candidates:
        return [], {}

    try:
        model = _load_reranker()
        # CrossEncoder expects list of [query, document] pairs.
        pairs = [[clause, hit.snippet] for hit in candidates]
        scores = model.predict(pairs)  # numpy array, one float per pair

        scores_by_key = {
            (hit.gr_id, hit.snippet): float(score)
            for score, hit in zip(scores, candidates)
        }
        ranked = sorted(
            zip(scores, candidates),
            key=lambda x: x[0],
            reverse=True,
        )
        return [hit for _, hit in ranked[:top_k]], scores_by_key

    except Exception as exc:  # pragma: no cover
        logger.warning(
            "Reranker failed (%s); falling back to bi-encoder order for this clause.", exc
        )
        return candidates[:top_k], {}
