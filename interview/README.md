# Certainti hiring — interview inventory and portal

Two deliverables that share one source of truth.

## The portal

**https://claude.ai/artifact/XHu8mNqca4MAvq4SsMY9qR** — the working surface. Source lives here:

| File | What it is |
|---|---|
| `pipeline_page.html` | The page: candidate list, filters, drawer, Round 1 sheet, export |
| `pipeline_resumes.js` | All 80 resumes, transcribed into structured sections |
| `pipeline_questions.js` | 90 Round 1 questions with expected answers, plus the per-candidate stream map |
| `pipeline_fonts.js` | Poppins 400 and 500, subset to the glyphs the resumes use, base64 for jsPDF |
| `pipeline_bundle.js` | Builds the candidate pack: the workbook and the typeset resume PDFs |

Round 1 questions come in two families. Candidates hired to build software draw the
seven engineering theory topics; the project and process managers draw a parallel set
of seven — governance, planning, risk, stakeholders, metrics, people and commercials —
with PMO and service-operations variants inside it. A candidate's `QSTREAM` entry picks
the family: add `fam:"delivery"` to move someone across.

To run it outside Claude, keep the five together and rename the data files to
`resumes.js`, `questions.js`, `fonts.js` and `bundle.js` — the page loads them by
those names. Everything works
locally except shared saving, which only exists inside the artifact.

### Added on, and submitted by

Two dates sit side by side. **Submitted by vendor** is the date on IKrux's own covering
table. **Added on** is the day the row went on to this list, which is not always the same:
the 27, 28 and 30 Nov submissions all reached the list together on the 30th. The `ADDED`
map in `pipeline_page.html` carries the exceptions; everyone else is recorded as added on
the day their batch arrived.

Three ways to use it: the **Added on** facet in Refine, the **Added today** chip — which
tracks the newest date in the data and relabels itself to `Added 18-Dec-2026` once the day
passes — and **Most recently added** in the sort menu. The column is `Added On` in the
export picker and column X of the workbook.

### Who is in play

Tracker state — screening, round dates, results — lives in the shared database, filled in
as interviews happen. The stage each candidate is at is held beside it, in the `stage`
collection, and surfaced three ways: the **Reported stage** facet, the **In play** chip that
selects all five active stages at once, and an **Edit in play** panel listing every candidate
with a dropdown. The same dropdown sits in each candidate's Tracking pane. Setting someone to
"No stage recorded" drops them from the list.

The `STAGE` map in `pipeline_page.html` is only the seed the page ships with — fifteen
candidates, reported 2 Nov 2026. Once anyone changes a stage in the portal, the stored value
wins for that candidate. Changing the seed moves only the candidates nobody has touched.

### A note on what gets transcribed

`pipeline_resumes.js` is the source for the exported resume PDFs, so it is not a verbatim
copy of what candidates send. Identity document numbers, dates of birth, marital status and
family names are left out of the transcription even where the source CV carries them — see
Dhanaraj (40) and action a144. The professional record is reproduced in full.

The same rule covers protected characteristics. Seshu (76) states a disability on his CV;
it is not transcribed. He is entitled to disclose it, but putting it in front of an
interview panel is a different act and can only colour the reading of his record. If he
reaches offer stage, workplace adjustments are a conversation for HR to have with him.

### The candidate pack

**Export → Download candidate pack** builds a zip of whoever is on screen: `Candidates.xlsx`
and one PDF per candidate under `Resumes/`. It is meant to be handed to an interviewer, so
two things are left out whatever the Export panel is set to — all compensation (current CTC,
expected, hike, competing offers, offered CTC) and the Round 1 question and expected-answer
columns. Per-topic scores and notes stay.

The PDFs typeset what `pipeline_resumes.js` already holds, in Poppins, to one standard layout:
header, an at-a-glance table of the submitted facts, then the CV's own sections in their own
order. Nothing is rewritten or summarised. jsPDF, SheetJS and JSZip load from cdnjs the first
time a pack is built; if the page cannot reach them the button reports it and the CSV export
still works.

## The workbook

`Interview_Inventory.xlsx` — seven sheets: Read Me, Interview Inventory,
Resume Validation, Action Log, Round 1 Question Bank, Round 1 by Candidate, Summary.

It is **generated**, not hand-maintained:

```
node dump_portal_data.mjs     # portal data -> data.json
python3 -I build_inventory.py
python3 -I cache_values.py # inject formula results; LibreOffice can't run in the container
```

Regenerate it after any change to the portal's data, or the two will drift.

## Candidate documents

Print-ready PDFs for a candidate going to a later round, built from the portal's own
data files so they cannot drift from the pipeline:

```
node build_resume.mjs 48             # any candidate's CV on its own, by SL number
node build_prince_kumar_brief.mjs    # CEO brief: facts, profile summary, career, then the CV
```

All three need `playwright` and render through the container's preinstalled Chromium,
whose revision directory is looked up at run time rather than pinned.
`resume_pdf_common.mjs` holds the shared loader, the section renderer and the page
styling. The brief's prose is written about Prince specifically — it is one
candidate's generator, not a template. Neither document carries compensation or
interview feedback: they are written to be sent to an interviewer who should form
their own view.

## Conventions

- CTC, ECTC and Offered CTC are **INR lakhs per annum**; dates are `DD-MMM-YY`.
- `Days to LWD` is negative once the last working day has passed, measured against the
  as-on date in `Summary!B4` — the single input cell.
- Commercials are captured for all 80. Where a candidate gives a **notice period but no
  exit date**, availability reads "Notice period only" and shows the notice rather than
  pretending a date is known.

## Where the pipeline stands

80 candidates, all from IKrux Engineering — 6 submitted 5-Sep-2026, 17 on 21-Sep-2026, 2 on
8-Oct-2026, 5 on 22-Oct-2026, 3 on 23-Oct-2026, 4 on 30-Oct-2026, 9 on 17-Nov-2026, 4 on
23-Nov-2026, 2 on 27-Nov-2026, 6 on 28-Nov-2026, 3 on 30-Nov-2026, 11 on 8-Dec-2026 and 8 on
14-Dec-2026. Seven roles: Technical Consultant, Technology Lead, Senior Software Engineer,
Technical Project Manager, Process Manager, Application Support and Engineering Manager.
All 80 have a CV on file and a verdict against it. 236 open actions.

The 23-Oct row was headed `Technology Consultant`; confirmed as the same opening as Technical
Consultant and merged into it. The band gap is still open (a109): SL 1–8 are 14–15 years at
18–32 L, SL 31–33 are 8–11 years at 8–15 L asking 18–22 L.

Headline findings:

- **All five original Senior Software Engineer candidates** (SL 13–17) are production-support
  or support-weighted profiles, not application developers. That slate looks mis-targeted.
- **Karthy (12)** was submitted as a .Net Technology Lead; his CV contains no .NET at all.
- **Vaisakh (10)** is in Thiruvananthapuram, not Coimbatore as recorded.
- Recorded spans are overstated for **Navin (7)**, **Adarsh (4)**, **Ravikumar (9)** and
  **Sandhosh (11)**; four of **Sathya (6)**'s twelve years were as a lecturer.
- **Gangasri (19)** has the cleanest CV in the pipeline, but her submitted row claims
  AWS at 11 years and AWS appears nowhere on it. She also holds a **38 L offer** against a
  40 L expectation, so the window is short.
- **Dhachanamoorthy (21)** is unusually strong for five years; **Monish (23)** is a coherent
  mid-level Java and Azure profile at the lowest cost in the pipeline.
- Of the two Technical Project Managers, **Saravana (24)** has a real delivery record but four
  employers since Dec 2022, and **Veena (25)** has 18 years on a stack with no .NET Core, no
  cloud and no containers, plus an unexplained 15-month gap.
- The three Process Managers read the title differently. **Dinesh (26)** is a PMO running
  contract-to-cash at Cognizant, with two gaps on the CV and no process certification.
  **Sowdhamini (27)** is a BPO operations manager with a Lean Six Sigma Black Belt, five
  employers since Sep 2022 and roughly three years of the claimed ten missing from her CV.
  **Lloyd (34)** is a third reading again: fifteen coherent years of project and portfolio
  management, none of it over software. Settle what the role owns first.
- **The Application Support slate is inverted.** Two of the three (**Aswani 28**, **Raj 30**) are
  full-stack developers by CV; only **Lavanya (29)** has a support record, and hers is a good
  one. All three ask 18–19 L against 7.3–8.5 L — hikes of 124% to 147%.
- **Raj (30)** holds a statutory director title at his current employer, and the twenty months
  before that are listed as pre-incorporation. Settle that before an offer.
- **Eswaramurthi (31)** holds an offer at 21.5 L with a joining date of 1-Nov-2026 that has now
  passed, against a 22 L expectation — he may already have started. Both his contact details
  on the row differ from his CV.
- **Selva (32)** has been out of work since 30-Jan-2026, the longest break in the pipeline.
- Two recorded spans are badly wrong in opposite directions: **Dinesh Sethupathy (37)** is
  recorded at 15 years where his CV says 9 and the dates give 10.2, and **Thouseef (36)** at
  12 where his CV says 15+ and the dates give 16.
- From the 17-Nov batch: **Subhaashini (38)** has the strongest architecture record in the
  pipeline — multi-tenant Keycloak identity design with per-tenant database isolation on a
  hospital system — but it is six months old and she is already leaving. **Saravanakumar (39)**
  was submitted as a Technology Lead on an individual-contributor CV with no cloud anywhere.
  **Ramkumar (46)** is submitted as a .NET consultant on 8 years where the .NET is four.
  **Vinodh (42)** is recorded at 15 years where his own dates give 19.6. **Archana (45)** asks
  a 92% hike and is Bengaluru-based throughout.
- **Arunachalam (41)** and **Amirtha (43)** are two of the strongest submissions in the
  pipeline. He has six and a half years actually leading, a DB2-to-PostgreSQL migration and an
  on-prem-to-Azure modernisation he owned, and a row that agrees with his CV on every field.
  She runs delivery governance for 152 analysts across three countries, turned an SLA breach
  to full compliance in twelve months, and asks 11 L.
- **Dhanaraj (40)** brings PKI and certificate-lifecycle work that nobody else here has — an
  enterprise Certificate Authority platform, X.509 and CSR automation, OpenSSL certificate
  authentication — and his row is accurate on every field. He has been out since March and
  asks an 11% hike.
- **The first Engineering Manager slate (47–50) misses the stack.** None of the four has the
  Java plus Azure combination the JD names: Sivacharan and Karky are AWS, Viswanathan has no
  cloud at all, and only Dinesh Ramadoss has Azure — and he has been out of work eighteen and
  a half months. Either the Azure requirement relaxes and IKrux is told, or it is a hard
  filter and they are screening on something else. Action a160.
- **The second Engineering Manager slate (55–58) is closer but still not on it.**
  **Joe Mano (57)** is the nearest fit yet — eleven years leading, a ten-member team, Java with
  both Azure and AWS — but has been out of work seventeen months. **Sakthivelan (56)** has
  eleven years of solid Java delivery and led a team of two. **Ayyanar (55)** is a strong
  frontend lead at seven years ten months, about four short of the JD. **Rameshkumar (58)** is
  a mobile delivery lead against a server-side brief, and his CV still carries a placeholder
  email address.
- **Praveen Kumar (52)**, **Arul Prabhakaran (54)** and **Mathumitha (59)** are the matches in
  the 27–30 Nov batches. Arul has the most substantial agentic AI work in the pipeline —
  a LangChain.js validation framework driving Playwright, and an LLM scripting assistant with
  its own evaluation harness.
- **Omprakash (61)** has three consecutive staffing placements of decreasing length —
  four years, then eight months, then three — with four-month gaps between them.
- **Seven of the eleven candidates in the 27–30 Nov batches have a CV location that differs
  from the row** — Chennai, Namakkal, Bengaluru or Madurai against a recorded Coimbatore.
  That is now the single most repeated error in IKrux submissions (a183).
- **The third Engineering Manager slate (62–64) finally brings Azure, and brings problems
  with it.** **Lakshmi (64)** is the first EM candidate with the certified Java-plus-Azure
  combination the JD names — Azure Developer Associate and DevOps Solutions Designer, with
  hands-on ADF and release pipelines — which is the question a160 has been holding open. But
  she has been out of work since March, has two earlier eleven-month gaps, has never held the
  title, and her Optimum and Capgemini responsibility text is word-for-word identical.
  **Karthick (62)** has the strongest engineering of any EM candidate — 2M payment
  transactions a day, a team of eight plus four QA — on the most modest ask in the pipeline
  (+7%), but has been a manager for six months, has 8.5 years against a twelve-year bar, four
  employers since 2022 and no Azure. **Manivannan (63)** has seventeen years at TCS and real
  architecture seniority, but misses three of the four stack items (no Azure, no React, no
  Node), asks a 94% hike, and may be in Malaysia.
- **Gayathri (68)** and **Subramanian (69)** are the matches in the 8-Dec batch. Hers is the
  cleanest record in it — one employer, no gaps, two promotions, four engineers mentored —
  against a 143% ask. His is the closest on stack: Java 21, Spring Boot, Kafka, React and
  Azure, as a Technical Lead — but roughly eight years sit between his 2009 degree and his
  first role, unexplained.
- **Three in that batch need settling before anything else.** **Narayanan (66)**'s row says he
  left Zoho on 2 January 2026 while his CV says he is still there (a184). **Satheesh (70)** has
  a different mobile number *and* a different email on his CV than on the row, and is a
  frontend Angular engineer on a Java brief (a185, a186). **Franklin (67)** has twenty months
  between September 2023 and May 2025 with no explanation at all (a187).
- **The location field has now been wrong in four consecutive batches.** Five of the eleven
  on 8-Dec differ from the row — Bengaluru, Chennai and Vellore against recorded Chennai,
  Coimbatore and Salem. a212 escalates it beyond the account manager.
- **The Engineering Manager opening has now had four slates and nineteen candidates, and not
  one has met the brief as written** — twelve years with four leading, on Java, Azure, React
  and Node. The 14-Dec four make the point sharply: **Prakash (79)** ends his CV with a
  "Target Roles" list that does not include Engineering Manager; **Sekar (80)** is an Angular
  frontend developer whose only leadership line is "Provided individualized guidance and
  support to mentees", repeated in four roles; **Rajesh (78)** has twenty years of real
  architecture and has worked twelve of the last forty-nine months; and **Girish (77)** is
  titled Senior Java Backend Developer on his own CV. Either the bar moves or IKrux is
  re-briefed in writing. Action a234.
- **Karthikeyan (74)** has the strongest stack in the 14-Dec batch and the only genuine Azure
  in it — banking microservices with the saga pattern, double-entry ledgers and maker-checker
  approvals — but his row's last working day contradicts his CV (a215), he has had four
  employers in three years, and he has been enrolled in a full-time MCA throughout (a217).
- **Girish (77)** is the most interesting engineer of the eight despite being mis-levelled:
  a Vault-to-Secrets-Manager migration, shared-to-dedicated AWS account separation,
  least-privilege IAM, and consolidating duplicated cross-service logic into shared libraries.
  That last instinct is rare in this pipeline.
- **Seshu (76)** has the cleanest employment record of the eight — ten unbroken years, three
  employers — and the thinnest CV in the whole pipeline: ten years described in bullets like
  "Fixed application defects". A screening call will settle which it is (a232).
- **Six of the eight were already out of work when submitted**, Rajesh for eighteen months and
  Prakash for eight. Only Sathish and Girish are serving notice (a235).
