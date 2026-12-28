import re

# Interpretable domain vectors. Do not infer facts from semantic matches.
concepts = [
    "gpu cuda graphics accelerator",
    "serving inference vllm throughput latency",
    "distributed raft consensus storage database",
    "vision tracking video detection",
    "game games gaming unity engine",
    "competition hackathon challenge",
    "training learning finetuning dataset",
    "agent agents reinforcement rl",
    "paper research arxiv",
    "language transformers llm model models",
]


def vector(text):
    words = set(re.findall("[a-z]+", text.lower()))
    return [int(bool(words.intersection(group.split()))) for group in concepts]


def search(db, user, question, semantic=False):
    words = re.findall(r"[\w]+", question.lower())
    terms = [
        w
        for w in words
        if w
        not in "how can what why when where is do does did are the a an in to for my with about i which and of".split()
    ]
    if not terms:
        return []
    vec = vector(question)
    return db.execute(
        """
      with q as (select plainto_tsquery('english',%s) as query),
      docs as (select title, url, extra->>'notes' as notes, embedding,
        to_tsvector('english',title||' '||coalesce(extra->>'notes','')) as doc
        from items join feedback using(owner,url)
        where owner=%s and saved and not hidden)
      select title,url,notes,doc @@ query as exact
      from docs,q where doc @@ query or (%s and (embedding <=> %s::vector)<0.4)
      order by exact desc,ts_rank(doc,query) desc, embedding <=> %s::vector limit 5
    """,
        (" ".join(terms), user, semantic and any(vec), str(vec), str(vec)),
    ).fetchall()
