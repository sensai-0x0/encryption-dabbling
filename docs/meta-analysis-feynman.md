# Teach Me Like I'm 5: What a Year of Encryption Research Found

> A Feynman-technique walkthrough of the [meta-analysis abstract](meta-analysis-abstract.md).
> The rule: if it can't be said simply, it isn't understood yet.

---

## Step 1 — The big idea in one breath

We read about a hundred research papers about keeping secrets. Some came from
maths, some from people who build messaging apps, and some from strange
neighbouring fields like quantum physics and AI. Then we asked: *if you mix ideas
from different piles, do you get a new kind of lock?* The answer was "maybe, in six
ways," and we picked the one that looks easiest to try first.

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

**1. Three different teams found the same puzzle.**
A puzzle called a *rank gap* turned up in three separate places. When strangers
keep finding the same thing, it's probably important.
*Analogy:* three explorers on different continents all draw the same mountain.

**2. A lock-picking trick got proven.**
People suspected a certain family of locks (called *isogenies*) could be picked
faster than advertised. This year someone proved it. The locks still work, but
they need to be made a bit bigger.
*Analogy:* finding out your bike lock takes 10 minutes to cut, not an hour. Buy a
thicker one.

**3. Another kind of lock got stronger on paper.**
For *lattice* locks (the kind now being rolled out to resist quantum computers),
mathematicians got better at proving exactly how hard they are to pick. Knowing
precisely is better than guessing.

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
friend. The companies know and haven't fixed it.

**6. Clever-looking homemade locks keep breaking.**
People invent locks from exotic maths. Almost all of them got picked this year,
because the real puzzle turned out easier than it looked. But the same exotic maths
works fine as *one part* inside a lock that's already proven strong.
*Analogy:* a homemade safe fails, but a homemade hinge on a bank vault is fine.

**7. AI chatbots are great at hiding messages, bad at breaking them.**
Two AIs can sneak secret messages to each other inside ordinary-looking chat, and
nobody can tell. But AIs barely help at picking real locks.
*Analogy:* a chatbot is a great spy at hiding notes in a story, but a terrible
safecracker.

---

## Step 4 — Six new locks we could build

Each idea takes **one hard puzzle** + **one real-world app pattern** + **one weird
technique**, and glues them together.

| # | Idea | The kid version |
|---|---|---|
| 1 | Code-based witness encryption | A box that opens for *anyone* who can solve a specific puzzle, no key needed. |
| 2 | Uncloneable group keys | When someone leaves a group chat, they can *prove* they threw away the key. |
| 3 | SA-lattice encryption with certificates | A new lattice lock that comes with a stamp proving it was made properly, checkable without seeing the key. |
| 4 | Threshold isogeny signatures | A signature that needs 3 of 5 people to agree, but still looks tiny. |
| 5 | Quantum-safe anonymous messaging | Letters passed through many hands, so no one knows who sent them, and safe from future quantum computers. |
| 6 | Hidden key-sharing inside AI chat | Two friends agree on a secret code by having what looks like a boring chatbot conversation. |

**Which first?** Idea 3. It needs no quantum computer and uses only well-understood
maths. Idea 4 is next, because tiny signatures are valuable.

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
- **The quantum ideas** need real quantum hardware. Nobody's phone has that, which
  is why idea 2 isn't the first pick.
- **Not everything here is checked.** These are an AI-assisted analysis's
  conclusions. One claim, an alleged quantum attack on the new ML-KEM standard, is
  disputed by most experts. Treat this as a map of interesting directions, not
  settled fact.

---

## Step 6 — Say it again, simpler

> We read a year of secret-keeping research from three different worlds. The
> strongest locks come from mixing a hard maths puzzle, a real app's design and a
> strange new trick. Group chats have a known weak spot, AI is better at hiding
> secrets than cracking them, and the best new lock to try first is a provably
> strong lattice lock that comes with a certificate of good manufacture.

If you can repeat that box to a friend, you understood it.
