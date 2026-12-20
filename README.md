# U5 Mocks Revision 2027 — Carson Tse (personalised)

A static website organising the school's **U5 Mocks Revision Guide 2027**
(City of London Freemen's School) into revision pages containing **only the
subjects on Carson Tse's personal exam timetable**
(`Student Exam Timetables_202611121511.pdf`, printed 12-Nov-26).

## Run it

No build step or dependencies:

```bash
python3 -m http.server 8000 --bind 0.0.0.0
# then open http://127.0.0.1:8000/
```

Files:

| File | Purpose |
|---|---|
| `index.html` | Page shell: home (hero/countdown, timetable, subjects, planner, exam day, strategies, contacts) + subject view |
| `data.js` | All content — subjects, exams, topics, resources, tips, mistakes, general guide info |
| `app.js` | Rendering, hash routing (`#/subject/<id>`), countdown, RAG/tick progress, next-block planner |
| `styles.css` | Styling (print styles included) |

## Filtering logic (the point of the exercise)

The guide covers **22 subjects**. Carson's personal timetable lists
**18 papers across 11 subjects** — those are the only subject pages on this
site, in order of first exam:

1. Chemistry — Paper 1 (6 Jan), Paper 2 (13 Jan)
2. English Language — Paper 1 Non-fiction texts (7 Jan)
3. German — Writing (7 Jan), Reading (12 Jan), Listening (18 Jan)
4. Business Studies — Paper 1 (7 Jan)
5. Physics — Paper 1 (8 Jan), Paper 2 (15 Jan)
6. Mathematics — Paper 1 (8 Jan), Paper 2 (12 Jan)
7. Biology — Paper 1 (11 Jan), Paper 2 (18 Jan)
8. Computer Science — Paper 1 (11 Jan), Paper 2 (15 Jan)
9. Music — Appraising / Listening & Appraising (13 Jan, Recital Hall)
10. English Literature — *An Inspector Calls* (14 Jan)
11. Further Maths — Paper 1 (18 Jan)

Omitted (in the guide but with no January exam for Carson; names only, shown
in a collapsible "What was left out" note on the home page):
Art, Design Technology, Drama, Food Preparation and Nutrition, French,
Geography, History, Latin, Philosophy Ethics and Religion, Spanish,
Sports Studies.

General guide content that applies to every candidate is kept and
personalised: exam information / before-and-during rules (guide pp. 4–5),
planning revision & strategies (pp. 6–8), top tips (p. 8), contacts (p. 2),
and the generic mock timetable **replaced by the personal one**.

## Personal timetable details honoured

- Dates/times/durations/rooms/seats are from the personal timetable, e.g.
  Chemistry seat 111, German Listening seat 13 in the Recital Hall,
  Computer Science Paper 2 in HA105 seat 9.
- **Clash resolution noted:** the guide's generic grid puts Further Maths in
  the Mon 18 Jan 12:00 session; Carson's personal timetable puts it at
  **08:45** (seat 28, Sports Hall) with German Listening at 12:00. The site
  uses 08:45 and flags the difference.
- German durations (Writing 80m, Reading 60m, Listening 60m) match the
  **Higher** papers in the guide, which is how they're presented.
- Truncated room names on the PDF ("Jan Mocks Sports Hal…", "RH") are
  expanded to Sports Hall / Recital Hall, corroborated by the guide.

## Content fidelity

Topic lists, exam boards/papers, resources (with the guide's hyperlinks),
revision tips and "common mistakes" are distilled from each subject's guide
pages — no new syllabus content has been invented. The GCSE Physics Online
login printed in the guide is **not** reproduced; the site points to the
guide/teacher instead.

## Interactive features

- Live countdown to the next exam + overall progress.
- Filterable timetable by subject.
- Per-topic **tick-off + Red/Amber/Green** flags (the guide's planning
  method), per-subject progress bars.
- "Suggest a block" planner: picks the earliest unfinished topic
  (Red → Amber → unflagged → Green) from the subject with the soonest exam,
  building a 20-minute-block plan.
- Progress/plan persist in `localStorage` only — nothing is uploaded; no
  account or backend needed.

## Data quirks handled

- Biology's guide page has no "common mistakes" list — the site says so
  rather than inventing one.
- English Literature has a single topic (*An Inspector Calls*) in the guide.
- Guide page numbers are cited in section headings for back-referencing.
