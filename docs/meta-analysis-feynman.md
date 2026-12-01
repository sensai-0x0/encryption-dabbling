# Teach Me Like I'm 5: What a Year of Encryption Research Found

> A Feynman-technique walkthrough of the [meta-analysis abstract](meta-analysis-abstract.md).
> The rule: if it can't be said simply, it isn't understood yet.

---

## Step 1 — The big idea in one breath

We read about a hundred research papers about keeping secrets. Some came from
maths, some from people who build messaging apps, and some from strange
neighbouring fields like quantum physics and AI. Then we asked: *if you mix ideas
from different piles, do you get a new kind of lock?* The answer was "maybe, in six
ways, but none is ready yet," and we picked the one that's cheapest to test first.

---

## Step 2 — Explain it to a child

### What is encryption?

Imagine passing a note in class. You don't want the teacher to read it, so you
write it in a secret code that only your friend knows how to undo. That's
encryption. The **lock** is the code, the **key** is the secret for undoing it.

A good lock is one where guessing the key would take longer than the universe has
existed. Cryptographers spend their lives finding locks like that, and other
cryptographers spend their lives trying to pick them.

### The three piles of papers

| Pile | Kid version |
|---|---|
| **Mathematics** | People discovering new really hard puzzles. Hard puzzles make good locks. |
| **Cryptology** | People building and testing the actual locks, like the ones in WhatsApp and Signal. |
| **Ancillary** | Weird stuff from next door: quantum physics, tiny fingerprints in computer chips, AI chatbots. |

The trick of a meta-analysis is reading all three piles at once, looking for a
puzzle in one pile that fits a lock in another.

---

## Step 3 — What did we find? (Seven things, said simply)

**1. Two neighbouring puzzles look alike.**
One team built a clever lock from a puzzle called a *rank gap*. Over in a different
field, people protecting another kind of lock found a puzzle that looks very similar.
Nobody has proven they're the same puzzle, though.
*Analogy:* two explorers draw mountains that look alike. They might be the same
mountain seen from two sides, or two different mountains. Someone has to go and check.

**2. A lock-picking trick got proven.**
People suspected a certain family of locks (called *isogenies*) could be picked
faster than advertised. This year someone proved it. The locks still work, but
they need to be made a bit bigger.
*Analogy:* finding out your bike lock takes 10 minutes to cut, not an hour. Buy a
thicker one.

**3. Lattice lock-picking got measured more precisely.**
For *lattice* locks (the kind now being rolled out to resist quantum computers),
mathematicians proved how fast the best picking methods really are. The proven
numbers are now close to the old guesses. Knowing precisely is better than guessing.

**4. Quantum notes that can't be photocopied.**
Using quantum physics you can write a secret note that *cannot be copied*, and if
you destroy it you can hand over a receipt proving you did.
*Analogy:* a letter that turns to dust if anyone tries to photocopy it, and leaves
a signed ash certificate when you burn it. Normal messaging apps have nothing like
the receipt.

**5. Group chats have a sneaky weakness.**
In group chats on WhatsApp, Signal, iMessage and Threema, a sneaky member can show
Alice one message and Bob a different one, and nobody notices.
*Analogy:* a kid in a group whispering different versions of the plan to each
friend. All four companies were told. Only Signal said a future redesign might fix it.

**6. Clever-looking homemade locks keep breaking.**
People invent locks from exotic maths. Almost all of them got picked this year,
because the real puzzle turned out easier than it looked. But the same exotic maths
works fine as *one part* inside a lock that's already proven strong.
*Analogy:* a homemade safe fails, but a homemade hinge on a bank vault is fine.

**7. AI chatbots are great at hiding messages, bad at breaking them.**
Two AIs can sneak secret messages to each other inside ordinary-looking chat, and
it's very hard to tell. But AIs barely help at picking real locks.
*Analogy:* a chatbot is a great spy at hiding notes in a story, but a terrible
safecracker.

---

## Step 4 — Six new locks we could build (someday)

Each idea glues together **one maths result** + **one real-world app pattern** + **one
weird technique**. None of them is ready yet; the last column says how far each one is.

| # | Idea | The kid version | How ready? |
|---|---|---|---|
| 1 | Code-based witness encryption | A box that opens for *anyone* who can solve a specific puzzle, no key needed. | A guess to test |
| 2 | Uncloneable group keys | When someone leaves a group chat, they can *prove* they threw away the key. | Needs quantum hardware |
| 3 | A new lattice puzzle (SA lattices) | A different grid-of-dots puzzle that might make a good lock. It doesn't make keys smaller. | An open question |
| 4 | Threshold isogeny signatures | A signature that needs 3 of 5 people to agree, but still looks tiny. | One big piece missing |
| 5 | Quantum-safe anonymous messaging | Letters passed through many hands, so no one knows who sent them, and safe from future quantum computers. | A lot of assembly |
| 6 | Secret key refresh inside AI chat | Two friends who already share a secret quietly swap in a fresh one, hidden inside what looks like a boring chatbot conversation. | Cheapest to test |

**Which first?** Idea 6. It only uses parts that already exist, and a simple
experiment can tell us quickly whether it works. The experiment asks how much secret
can fit in a chat message, and whether both AIs produce exactly the same words.
*Analogy:* before building a whole boat, first check whether the wood floats.

Idea 4 comes next. Its signatures are tiny (about 200 bytes), which is valuable, but
nobody yet knows how to split the hardest step between several people.

---

## Step 5 — Where my explanation gets wobbly (the gaps)

The Feynman technique says: find where you stumble and be honest about it.

- **"Rank gap"** I said it's a puzzle, but not *what* the puzzle is. Roughly: given
  a big pile of grids of numbers, can you tell whether a very simple grid is hiding
  in there? Simple to state, very hard to answer.
- **"Isogeny" and "lattice"** are names for families of hard maths puzzles. A
  lattice is like an infinite grid of dots in many dimensions; the puzzle is
  finding the dot closest to the centre. An isogeny is a special path between
  curved shapes; the puzzle is finding the path.
- **Idea 6 isn't magic.** The two friends must *already* share a secret. The AI chat
  only helps them swap in a new one without anyone noticing. Whether it really goes
  unnoticed has to be measured, not assumed.
- **The quantum ideas** need real quantum hardware. Nobody's phone has that, which
  is why idea 2 is far from ready.
- **Not everything here is checked.** The analysis was checked against short summaries
  of each paper, not the full papers. One paper claims a quantum attack on the new
  ML-KEM standard. It's one person's unreviewed work that nobody has checked yet.
  Treat this as a map of interesting directions, not settled fact.

---

## Step 6 — Say it again, simpler

> We read a year of secret-keeping research from three different worlds. The most
> promising ideas mix a maths result, a real app's design and a strange new trick,
> but none is ready yet. Group chats have a known weak spot, and AI is better at
> hiding secrets than cracking them. The first thing to try is cheap: test whether two
> friends who already share a secret can refresh it inside an ordinary-looking AI chat.

If you can repeat that box to a friend, you understood it.
