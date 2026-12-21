# U5 Mocks Revision 2027

A static website organising the **U5 Mocks Revision Guide 2027** into
revision pages for 11 subjects (18 January papers), with topics,
resources, tips and exam-day guidance.

## Run it

No build step or dependencies:

```bash
python3 -m http.server 8000 --bind 0.0.0.0
# then open http://127.0.0.1:8000/
```

Files:

| File | Purpose |
|---|---|
| `index.html` | Home page: hero/countdown, subjects at a glance, quick links |
| `timetable.html` | Exam timetable as one compact table (18 papers, filterable by subject) |
| `subjects.html` | Subject list (11 subjects, searchable) |
| `subject.html?subject=<id>` | One page template for each subject: exams, topic checklist, resources, tips, mistakes |
| `planner.html` | Next-block revision planner, focus timer (work/break), today's plan |
| `exam-day.html` | Before-and-during exam guidance |
| `strategies.html` | Planning & revision strategies + top tips |
| `contacts.html` | Who to contact + welcome message |
| `data.js` | All content — subjects, exams, topics, resources, tips, mistakes, general guide info |
| `app.js` | Rendering per page, countdown, RAG/tick progress, next-block planner, nav active state |
| `styles.css` | Styling (print styles included) |

## Subjects included

In order of first exam, January 2027:

1. Chemistry — Paper 1 (6 Jan), Paper 2 (13 Jan)
2. English Language — Paper 1 Non-fiction texts (7 Jan)
3. German — Writing (7 Jan), Reading (12 Jan), Listening (18 Jan)
4. Business Studies — Paper 1 (7 Jan)
5. Physics — Paper 1 (8 Jan), Paper 2 (15 Jan)
6. Mathematics — Paper 1 (8 Jan), Paper 2 (12 Jan)
7. Biology — Paper 1 (11 Jan), Paper 2 (18 Jan)
8. Computer Science — Paper 1 (11 Jan), Paper 2 (15 Jan)
9. Music — Listening and Appraising (13 Jan, Recital Hall)
10. English Literature — *An Inspector Calls* (14 Jan)
11. Further Maths — Paper 1 (18 Jan)

Dates, times and venues follow the mock exam timetable in the guide
(p.3). Other subjects covered by the guide are not included here; their
names are listed in a collapsible "What was left out" note on the home
page for audit.

General guide content is kept: exam information / before-and-during
rules (guide pp. 4–5), planning revision & strategies (pp. 6–8), top
tips (p. 8), and contacts (p. 2).

Notes preserved from the guide:

- German durations (Writing 80m, Reading 60m, Listening 60m) match the
  **Higher** papers.
- On Mon 18 Jan, Further Maths is at 08:45 (Sports Hall), German
  Listening at 12:00 (Recital Hall), followed by Biology Paper 2 at 14:00.
- Biology's guide page has no "common mistakes" list — the site says
  so rather than inventing one.
- English Literature has a single topic (*An Inspector Calls*) in the guide.

## Content fidelity

Topic lists, exam boards/papers, resources (with the guide's hyperlinks),
revision tips and "common mistakes" are distilled from each subject's
guide pages — no new syllabus content has been invented. Guide page
numbers are cited in section headings for back-referencing.

## Interactive features

- Live countdown to the next exam + overall progress.
- Filterable timetable by subject.
- Per-topic **tick-off + Red/Amber/Green** flags (the guide's planning
  method) with a separate **↺ Revisit** button on finished topics that
  marks them as needing another pass — the topic stays ticked off (and
  keeps its R/A/G flag), the mark can be tapped again to clear it once
  revisited, and marked topics return to the front of the planner
  rotation; per-subject progress bars and a "to revisit" count.
- **Focus timer** on the planner page: 20/5 (guide), 25/5, 50/10 and 1/1 test
  presets plus custom lengths, Start/Pause/Skip/Reset (including a
  "Start timer for this block" button inside the suggestion box), smooth
  progress bar with elapsed/remaining readout, automatic work-to-break
  switching, cycle counter, optional end-of-phase beep, and resume after
  reload (state kept in `localStorage`). Exam-day and strategies pages use
  dense layouts so their content sits in view together.
- "Suggest a block" planner: picks the earliest topic (↺ marked-to-revisit
  topics first, then unfinished Red → Amber → unflagged → Green) from the
  subject with the soonest exam, building a 20-minute-block plan.
- Progress/plan persist in `localStorage` only — nothing is uploaded; no
  account or backend needed.

## Live site & theme

Published with GitHub Pages at
<https://astralradiance.github.io/Revision/> (Pages: deploy from a branch,
root folder). Each top-menu tab is a separate page (see file list above).

Static assets are referenced with a version query (`?v=4` — bump it when
`data.js`, `app.js` or `styles.css` change) so browsers do not serve a
stale cached timetable after a correction.

The site is **dark by default** for comfortable low-light revision, with a
**Light/Dark toggle** in the top bar. The choice is remembered on the
device; printing always uses a light background.
