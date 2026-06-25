"""
generate_seeds.py — One-time script to generate seed embeddings

Generates pre-computed embeddings for the curated seed examples using
sentence-transformers (same model as the ONNX version used in-browser).

Usage:
    pip install sentence-transformers
    python generate_seeds.py
    python generate_seeds.py --verify  # Run verification after generating

Output:
    ../data/seed_embeddings.json
"""

import json
import sys
import os
from pathlib import Path

def main():
    try:
        from sentence_transformers import SentenceTransformer
    except ImportError:
        print("ERROR: sentence-transformers not installed.")
        print("Run: pip install sentence-transformers")
        sys.exit(1)

    # Model must match CLASSIFIER_CONFIG.MODEL_NAME in config.js
    MODEL_NAME = "all-MiniLM-L6-v2"
    print(f"Loading model: {MODEL_NAME}")
    model = SentenceTransformer(MODEL_NAME)

    # ─── Curated seed examples ───────────────────────────────────────────
    # These must match the examples in data/seed_examples.js
    educational_examples = [
        "How quantum entanglement actually works — explained simply",
        "The physics of black holes explained in 60 seconds",
        "Why does time slow down near massive objects — general relativity",
        "Nuclear fusion breakthrough — what it means for energy",
        "The double slit experiment explained — quantum mechanics basics",
        "Data structures crash course: trees, graphs, heaps",
        "How to build a neural network from scratch in Python",
        "System design interview: designing a URL shortener",
        "Understanding Big O notation — algorithm complexity explained",
        "Git branching strategy explained — trunk-based development",
        "The beauty of Euler's identity — math explained visually",
        "Linear algebra essentials for machine learning",
        "Why prime numbers matter in cryptography",
        "Calculus intuition — what derivatives really mean",
        "The fall of the Roman Empire — what actually happened",
        "How the printing press changed civilization",
        "The economics of the Great Depression explained",
        "Cold War explained in 10 minutes — complete timeline",
        "How CPUs actually work — transistors to instructions",
        "SpaceX Starship engineering deep dive",
        "How HTTPS encryption keeps your data safe",
        "The engineering behind noise-canceling headphones",
        "Veritasium: Why gravity is NOT a force",
        "3Blue1Brown: Essence of linear algebra chapter 1",
        "Kurzgesagt: The immune system explained",
        "Khan Academy: Introduction to derivatives",
        "MIT OpenCourseWare: Lecture 1 — Introduction to algorithms",
        "Fireship: 100 seconds of Rust programming language",
        "Crash Course: World History #1 — The Agricultural Revolution",
    ]

    dopamine_slop_examples = [
        "Wait for it... 😂🔥 #fail #funny",
        "She didn't see THAT coming 💀",
        "Dog prank gone wrong 😂😂😂",
        "Try not to laugh challenge IMPOSSIBLE 💀🔥",
        "Instant karma compilation #satisfying #karma",
        "Only 1% of people can solve this 🧠",
        "Nobody expected this ending 😱💀",
        "What she did next will shock you 🤯",
        "This is why you're single 💀😂 #facts",
        "POV: you're the main character 🎬✨",
        "His reaction is priceless 😂😂",
        "When your mom catches you 💀 #relatable",
        "Bro really thought he could 😭😭",
        "The way she looked at him 👀💀",
        "Sigma male grindset compilation #89",
        "Day 347 of eating weird food combinations 🤮",
        "Part 47 of things that just make sense",
        "Rating random things I found at Walmart pt. 23",
        "Day 200 of asking celebrities to collab",
        "Follow for part 2!! #fyp #viral #foryou",
        "Like if you agree 👍 #relatable #trending",
        "Share this with someone who needs to see it 💯",
        "Comment your zodiac sign ♈♉♊ #zodiac",
        "Most satisfying slime videos #oddlysatisfying #asmr",
        "Soap cutting ASMR compilation 🧼✨ #satisfying",
        "Celebrity couple SPOTTED together again 👀🔥",
        "The REAL reason they broke up 💔😱",
        "Influencer gets CALLED OUT 💀 #drama #tea",
        "You won't believe what happens at the end 🤯",
        "This made my day 🥺❤️ #wholesome #fyp",
        "Cute animals doing funny things 🐶😂 #pets",
    ]

    # ─── Generate embeddings ─────────────────────────────────────────────
    print(f"Generating embeddings for {len(educational_examples)} educational examples...")
    edu_embeddings = model.encode(educational_examples, show_progress_bar=True)

    print(f"Generating embeddings for {len(dopamine_slop_examples)} slop examples...")
    slop_embeddings = model.encode(dopamine_slop_examples, show_progress_bar=True)

    # ─── Build output structure ──────────────────────────────────────────
    output = {
        "model": MODEL_NAME,
        "embedding_dim": edu_embeddings.shape[1],
        "generated_at": __import__("datetime").datetime.utcnow().isoformat() + "Z",
        "educational": [
            {
                "text": text,
                "embedding": embedding.tolist(),
            }
            for text, embedding in zip(educational_examples, edu_embeddings)
        ],
        "dopamine_slop": [
            {
                "text": text,
                "embedding": embedding.tolist(),
            }
            for text, embedding in zip(dopamine_slop_examples, slop_embeddings)
        ],
    }

    # ─── Write output ────────────────────────────────────────────────────
    output_path = Path(__file__).parent.parent / "data" / "seed_embeddings.json"
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with open(output_path, "w") as f:
        json.dump(output, f, indent=None)  # No indent to save space (~200KB)

    file_size_kb = output_path.stat().st_size / 1024
    print(f"\n✅ Generated {output_path}")
    print(f"   Embedding dimension: {output['embedding_dim']}")
    print(f"   Educational examples: {len(output['educational'])}")
    print(f"   Slop examples: {len(output['dopamine_slop'])}")
    print(f"   File size: {file_size_kb:.1f} KB")

    # ─── Verification ────────────────────────────────────────────────────
    if "--verify" in sys.argv:
        verify(output)


def verify(data):
    """Quick verification: check that edu and slop embeddings cluster separately."""
    import numpy as np

    print("\n─── Verification ───")

    edu_vecs = np.array([e["embedding"] for e in data["educational"]])
    slop_vecs = np.array([e["embedding"] for e in data["dopamine_slop"]])

    # Intra-cluster similarity (should be relatively high)
    edu_sim = np.mean(np.dot(edu_vecs, edu_vecs.T))
    slop_sim = np.mean(np.dot(slop_vecs, slop_vecs.T))

    # Inter-cluster similarity (should be lower than intra)
    cross_sim = np.mean(np.dot(edu_vecs, slop_vecs.T))

    print(f"   Edu intra-similarity:  {edu_sim:.4f}")
    print(f"   Slop intra-similarity: {slop_sim:.4f}")
    print(f"   Cross-similarity:      {cross_sim:.4f}")
    print(f"   Separation gap:        {((edu_sim + slop_sim) / 2 - cross_sim):.4f}")

    if cross_sim < (edu_sim + slop_sim) / 2:
        print("   ✅ Clusters are well-separated")
    else:
        print("   ⚠️  Clusters overlap — consider refining seed examples")

    # Test a few edge cases
    test_cases = [
        ("Quantum computing explained in 5 minutes", "educational"),
        ("Wait for it 💀😂 #fyp", "dopamine_slop"),
        ("How to code a neural network in Python", "educational"),
        ("She didn't expect THIS 🤯🔥", "dopamine_slop"),
    ]

    from sentence_transformers import SentenceTransformer
    model = SentenceTransformer(data["model"])

    print("\n   Test classifications:")
    for text, expected in test_cases:
        embedding = model.encode([text])[0]

        edu_sims = np.dot(edu_vecs, embedding)
        slop_sims = np.dot(slop_vecs, embedding)

        edu_score = np.mean(np.sort(edu_sims)[-5:])
        slop_score = np.mean(np.sort(slop_sims)[-5:])

        predicted = "educational" if edu_score > slop_score else "dopamine_slop"
        status = "✅" if predicted == expected else "❌"

        print(f"   {status} \"{text[:50]}\" → {predicted} (edu={edu_score:.3f}, slop={slop_score:.3f})")


if __name__ == "__main__":
    main()
