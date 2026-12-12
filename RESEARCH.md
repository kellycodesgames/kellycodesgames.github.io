# Research and teaching choices

Sources accessed 2026-12-12. This is an independent practice project, not affiliated with or endorsed by Hunter College Campus Schools.

## Official evidence

1. [HCHS admissions overview](https://www.hunterschools.org/high-school/admissions/hs-admissions-overview): entry is into grade 7. This is not the SHSAT for NYC specialized high schools.
2. [HCHS entrance exam information](https://www.hunterschools.org/high-school/admissions/entrance-exam-2027): 30 math multiple-choice questions, five answer options per question; three hours shared with reading and writing; calculators are not permitted. Mathematics includes calculation, patterns, relationships, interpretation, reasoning, and problem solving. Hunter says the samples reflect past style and level, actual content varies, and the samples were not administered exams. Hunter does not publish the actual exam or endorse preparation services.
3. Official sample exams: [sample 1](https://www.hunterschools.org/ftpimages/602/download/download_3675351.pdf), [sample 2](https://www.hunterschools.org/ftpimages/602/download/download_2744015.pdf).
4. Official worked solutions, read as PDF text: [sample 1 solutions](https://www.hunterschools.org/ftpimages/602/download/download_7016980.pdf), [sample 2 solutions](https://www.hunterschools.org/ftpimages/602/download/download_7016981.pdf).

The sample 1 solutions use common factors to simplify products, common denominators for fraction expressions, divisibility by 3 and 4, prime versus composite numbers, factorization of 216, least common multiples, and areas of squares. Sample 2 solutions use common denominators (including 3 and 17), equivalent fractions, products of distinct primes, divisibility counterexamples, square areas, and multi-step fraction reasoning.

These are useful evidence for prerequisite practice, not evidence that every suggested drill appears directly on the test. In particular, this review does not establish square-root recall as a required Hunter question type or establish a required memorization range.

Caution: the official solutions contain apparent typographical errors. For example, sample 1's decimal multiplication explanation is inconsistent about its multiplier; sample 2's square-yard conversion explanation says multiply by 9 while its numerical result divides by 9. We use the documents to identify topics, not as an unchecked answer bank. All game questions are original and their answers are computed and tested independently.

## Supporting curriculum context (not Hunter requirements)

- [6.NS.B.4, reproduced by Illustrative Mathematics](https://tasks.illustrativemathematics.org/content-standards/6/NS/B/4): GCF for numbers at most 100 and LCM for numbers at most 12 provide a useful starting range.
- [8.EE.A.2, reproduced by Illustrative Mathematics](https://tasks.illustrativemathematics.org/content-standards/8/EE/A/2): evaluating roots of small perfect squares provides later-middle-school context. Grade 8 placement is another reason not to describe root drills as a confirmed Hunter admissions requirement.
- The main Common Core site was blocked by a browser check during this research; the accessible standard reproductions above were used instead. No curriculum tasks or artwork are copied into this game.

## Proposed progression

| Skill | Starting scope | Extension | Why / caution |
| --- | --- | --- | --- |
| Squares and roots | Bases 0–12, squares through 144 | Bases 0–20, squares through 400 | Connect multiplication, area, and inverse operations. These exact limits are our choices. |
| Perfect-square recognition | Identify whether selected whole numbers are squares | Place non-squares between neighboring squares | Planned later, not yet in Square Match. |
| Factors | Factors and pairs for selected numbers 1–100 | Selected numbers through 500 | Start with divisibility by 2, 3, 4, 5, 9, 10; avoid rote memorization of every factorization. |
| Common denominators | Positive denominators 2–12 | Selected denominators through 20 and beyond | Any common multiple can work; the least common denominator is the LCM of denominators. Simplify first when useful. |
| Vocabulary | Factor, multiple, divisor, divisible, prime, composite, even, odd | GCF, LCM, relatively prime, remainder, perfect square, principal square root | Use examples and counterexamples, not word matching alone. |

Important edge cases: 1 is neither prime nor composite; 0 is a perfect square; a square factor pair is counted once; relatively prime numbers need not themselves be prime (8 and 9); √49 = 7, whereas x² = 49 has solutions ±7.

## First game specification

- **Snowy Square Match:** an original quiet winter study room, no copied characters, external images, fonts, or music.
- Mix square prompts (for example 9²) with principal-square-root prompts (for example √81).
- Default range 0–12; optional 0–20. Sample questions without replacement from the combined pool. No claim of adaptive learning.
- Enter a nonnegative whole number. Surrounding whitespace and leading zeros are accepted; fractions, decimals, signs, expressions, scientific notation, and empty input are rejected with guidance. This is a fluency drill, not an expression parser.
- Default: 10 untimed questions. Optional: 60 seconds, up to 10 questions. The clock continues during feedback; that rule is explained before starting. Speed is optional, with no leaderboard or speed bonus.
- Feedback stays visible until the student chooses Next. Only the first valid answer counts for each question. Show the multiplication relationship after either a correct or incorrect answer.
- Summary: correct / answered, accuracy (or “No answers yet”), mean response time for submitted answers, and individual response times. Response time starts when a question appears; feedback-reading time is excluded from that average, but included in the 60-second round limit.
- At time expiry, count only submitted answers in accuracy. Clearly state how many were left unanswered. Missed-answer retry is untimed and includes submitted wrong answers only. Restart clears round data.
- No accounts, persistent student records, telemetry, sound, or network service. Reloading clears the round.

## What fluency practice cannot replace

Fast fact recall can reduce arithmetic effort. It cannot replace interpreting unfamiliar questions, constructing an argument, checking units, estimating, or deciding which operation to use. This first game checks recall, not overall exam readiness. Later games should connect facts to reasoning with carefully designed examples.
