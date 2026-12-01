# enc-shaivra

**A curious amateur's playground for encryption.**

I'm not a cryptographer. I'm someone who finds this stuff fascinating, mostly over my head, and fun to poke at anyway. This repo is where I do that poking.

The idea is simple: gather a pile of research (about 110 papers so far, from cryptography, mathematics and a few neighbouring fields), read and remix it with help from Claude Opus 5.5, and see what turns up. Maybe something novel. Probably just a better understanding of the basics. Either outcome is a win.

## What's in here

- **Technical notes** that dig into how things actually work.
- **Fables** that explain the modern encryption stack three ways: for a 5-year-old, a 10-year-old and a post-doc. Writing them is half the fun.
- **The beginnings of a Cargo-based CLI** for playing with the primitives.

## Why bother?

Honestly? Because it's fun.

Part of it is learning. I want to understand cryptology at a layman's level, the way you might read about black holes before bed: not to become an expert, just to enjoy wrestling with ideas that are bigger than me.

Part of it is an experiment. How far can a model like Claude go when it's handed a stack of papers and asked to look for gaps in the leading algorithms? Do creative prompts, like asking for fables, shake loose anything interesting? I don't know yet. That's the point.

**A friendly warning:** nothing here is audited, peer-reviewed or fit for protecting real secrets. Treat it as a notebook, not a library.

## Finding your way around

Everything lives under `research/`:

- `cryptology/` — constructions, attacks and proofs
- `mathematics/` — the maths underneath, including some frontier results
- `protocols/` — Signal, Matrix and standards docs (MLS, Noise, NIST PQC)
- `repos/` — reference implementations to read alongside the papers (libsignal, liboqs, OpenMLS and friends)
- `ancillary/` — adjacent papers and ideas that seemed too interesting to leave out
- `meta-analyses/` — write-ups that look across the whole pile for patterns and gaps

## What I'm collecting

2026 arXiv papers, Signal and Element/Matrix documentation, landmark encryption papers and notable open-source projects. I try to stick to primary sources, keep citations intact and mark clearly what's proven and what's just a hunch.
