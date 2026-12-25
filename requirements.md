# Argument Atlas (Debattic) — Project Requirements

This is the single source of truth for the product. Sections are marked **(build status)** where the current codebase (`backend/`, `frontend/`) is known to diverge from or not yet cover the spec. The **Roadmap** at the end sequences the open work into phases; each open item below names its phase.

**Revision note, 14 November 2026.** This revision follows a content and requirements review. It adds: a seed content policy and a new seed; a claim authoring standard; an "unsure" option and a vote history; a persuasion signal; revision semantics that protect existing votes; duplicate detection and merge; a per-claim discussion space; derived evidence strength; ordering rules; a rule on score visibility before voting; numeric contested thresholds; a statement of what the aggregates are and are not; and the phased roadmap. Nothing already shipped is reversed.

**Revision note, 14 November 2026 (later the same day).** A prototype phase is inserted ahead of everything else: the site runs locally with the new seed and no hardening, purely to gather feedback on the model and the UI. Every previously numbered phase moves back by one. Phase 1 is to be broken down further before it starts.

**Revision note, 14 November 2026 (third pass, after first prototype review).** Adds: markdown for every prose field; a debate lifecycle and the editorial process that produced the nuclear and gas restructure; a crux marker on connections; voices (public pieces that make an argument), rated like claims and plotted on the claim's chart; connection challenges ("doesn't belong here", "points the other way") kept separate from the strength scale; the rating box restating the claim; a compact sticky title bar with the edit control; column hints and clearer hover-card calls to action; sparser demo votes. Remaining feedback is scheduled in the Roadmap.

**Revision note, 15 November 2026 (second prototype review).** The permanent crux flag becomes a dated **currently contentious** mark, re-checked every 90 days. An argument coverage rubric is added so related arguments are generated across lenses rather than clustering on one mechanism; the environment-law debate is restructured by it. Type and topic badges are differentiated, explain themselves on hover, and open classification pages on click. Rows click through to their claim. The gas export-tax claim is split into proposal and effect.

**Revision note, 24 December 2026 (design review).** The debate page becomes a **weighing sheet**: arguments sit in rows by strength with the two sides facing each other, and they move above the background. The homepage leads with the debates. Phones get a bottom tab bar, both sides of the argument at once with a swipe to zoom in on either, and touch-sized controls. Text has a 12px floor and muted text is darkened to meet contrast, which adds two ink tokens to the palette.

**Revision note, 24 December 2026 (design review, second part).** The claims list, graph, sign-in, account and edit screens are redrawn. The homepage becomes a carousel of lists, and claims become cards. The claims browser shows 20 at a time, with a plain list of filters on a desktop and a sheet on phones. The graph gives each debate its own region, can be zoomed, and opens a claim's details in place. Sign-in puts the email form first and shows only the providers that work, which reverses the earlier rule to show the others as "coming soon". Claims are rated on two five-point scales. Cards draw arguments as documents and raters on the graph, and hide ratings from signed-in people until they vote. The edit panel warns before losing changes and says whether a save worked.

**Revision note, 25 December 2026 (content, places and news).** Debates have **stages** and a date their editors check them again, and a new debate has to pass an entry test. Claims have a **place**. Party versions of a proposal sit under it as **ways of doing this**, and **where groups stand** records what groups have said. A **news page** lists the articles in the atlas beside the claims they argue about, and people rate an article once they have opened it. Nothing is chosen from a person's own ratings unless they turn that on, and party material never is. Nine debates are added.

**Revision note, 25 December 2026 (parties and a simpler news page).** Every party and group that takes a position has **a page of its own**, and one table shows where the parties stand on each debate. Parties carry a small flag in their colour. The news page shows less at once, and more articles say **what they add**.

---

## Project Overview

**Debattic** is a platform that helps citizens understand what other citizens think. It structures arguments and debates so that public discourse becomes easier to navigate — surfacing what people find persuasive, and over time generating structured data that can supplement polling and public policy analysis.

Debattic is the technology project of the **Engage for Australia** movement. EfA's mission is to make public discourse more informed by facts and more relevant to the needs of communities. Debattic is the structured debate tool that supports that mission.

The design philosophy is closer to Wikipedia than to a social network: the **argument or debate is the unit**, not the person or the post. Structure and quality matter more than recency or individual identity. Users are expected to improve and refine shared content, not just publish and move on.

**Naming:** TBD — Debattic / Argument Atlas / Crux remain in contention. The EfA affiliation informs the values but is not dominant in the product's own branding.

**Tagline:** *Arguments worth having.*

**Copy voice:** Clear, serious, and warm — not casual, not academic. Short sentences. Treat the user as an intelligent adult who chose to be here. Focus debates on arguments and positions, not on people.

The platform's values — civic purpose, evidence discipline, respect for the effort of participation, and the belief that changing your mind is honourable — are expressed through the product itself, not through explicit EfA branding.

---

## Principles

The four principles drafted at the start (structure over time, community over individual, anonymised aggregate data, weak arguments surface organically) and the values in the overview (civic purpose, evidence discipline, respect for the effort of participation, changing your mind is honourable) are kept below as the working list the build is held to. Above them sits the public statement, which is what the product's About page says: the same original principles and values in plain language, with no design detail. The design rules that came out of the prototype (one claim says one thing, rating after reading, nothing said only by colour) stay in the working list, where they belong.

### What we believe (the public statement)

These are the principles drafted at the start of the project, written for a reader rather than a builder. The About page uses them as they stand.

1. **Structure over time.** A debate here is not a feed that scrolls away. It is something that lasts, that people return to, and that gets better each time someone improves it.
2. **Community over individual.** Arguments are looked after together. What matters is whether a point is well made, not who made it first.
3. **Weak arguments fade on their own.** Nobody here stamps a claim "debunked". If an argument is weak, people can see that for themselves, and the community's view is the verdict.
4. **Your views are counted, never exposed.** We combine people's ratings, with names removed, to help inform debate. When we compare groups, such as ages or states, we leave out any group of fewer than 20 people. We will never share how you rated a claim or what you tell us about yourself. If you look at the estimate of your own values, only you see it.
5. **This is for the public good.** The aim is a country that argues better: debates that are easier to follow, closer to the facts, and closer to what communities actually need.
6. **Facts matter.** Claims should carry their evidence, and where evidence is missing we say so, as an invitation to find it.
7. **Taking part is valued.** Reading carefully, giving an honest rating, and improving someone else's argument are all real contributions, and the site treats them that way.
8. **Changing your mind is honourable.** Being moved by a good argument is the point, not a weakness. It is the thing this site most wants to see.

### The working list

- **Structure over time**: debates and arguments are persistent, improvable objects — not a feed
- **Community over individual**: arguments are collaboratively maintained; attribution is secondary to quality
- **Anonymised aggregate data**: demographic data is captured to enable policy-relevant analysis but is never presented or used at the individual level
- **Weak arguments surface organically**: there is no "debunked" designation. Arguments that score low on both agreement and quality appear in the Weak quadrant of the scatterplot. The community verdict is the verdict — no moderator labels required
- **Rating comes after reading.** Nobody is asked to judge a claim above the material that explains it — voting sits at the bottom of the page, after context and both directions of argument.
- **Never let a relationship be legible only by position on the page.** Colour, column, or layout never carry meaning alone — the relation is always also stated in words.
- **A claim is one proposition.** If it needs "and", "because" or a dash to hold together, it is two claims. The structure can only do its work when each node can be judged on its own.
- **The crux is a claim, not a paragraph.** Where a debate actually turns is itself something people disagree about, and it gets the same treatment as any other claim: its own supports, contradicts and votes.
- **Changing your mind is data.** The platform's most valuable signal is a vote that moved after reading. It is recorded (in aggregate), never discarded, and never shown against a person.

---

## Who this is for

The product serves several groups that need different things from the same atlas. They are listed in the order the ecosystem needs them to arrive, not in order of importance: without the first, nothing else works.

### The engaged public, by level of engagement

| Level | Situation | What they do | What they get | What they give | How it improves debate | What could go wrong |
| --- | --- | --- | --- | --- | --- | --- |
| **Reader** | Has ten minutes and a debate they half-understand | Reads one debate: the context, where it turns, the strongest claim on each side | A map of the argument instead of a feed of takes | Nothing yet, and that is fine | Fewer people arguing past each other | Reads the ratings before the claims and anchors on them |
| **Rater** | Has an opinion and wants it to count | Rates claims on agreement and quality, separately | A place where "well made but I disagree" is a legitimate answer | The two signals, plus a changed vote now and then | Opinion data that distinguishes persuasion from popularity | Rates the title, not the claim |
| **Contributor** | Knows something the debate is missing | Adds a claim, an evidence item, or a voice; challenges a misplaced connection | Their point held in common, not lost in a thread | New nodes and sources | The atlas gets more complete and better sourced | Duplicates and bundled claims, until merge and the authoring standard bite |
| **Editor** | Cares about a debate and can hold both sides | Splits claims, rolls up arguments, marks where the debate turns, retires the stale | Shaping power over the thing they care about | The judgement the model depends on | Debates keep their shape as they move | Editors become a faction; contested status and open history are the backstop |
| **Steward** | Has an afternoon a quarter | Runs the research pass on one debate: what moved, what to reframe, which voices to swap | A debate that stays current | The lifecycle | Debates do not go stale between elections | Nobody shows up; then stale marking has to carry the load |

### Institutions

| Group | Situation | What they do | What they get | What they give | How it improves debate | What could go wrong |
| --- | --- | --- | --- | --- | --- | --- |
| **Pollsters and researchers** | Want to know not just what people think but which arguments move them | Read aggregate cross-tabs, the quadrant distribution, and the persuasion and mind-change data once it exists | A supplement to polling that measures persuasion, with the same cross-tab shape they already report | Scrutiny of the method, and occasionally a question worth seeding | Public argument gets measured, not just public opinion | They treat a self-selected sample as a poll; the product says plainly it is not one |
| **Political parties and campaigns** | Want their proposal argued well and to know what lands | Enter their proposal as a named, dated *specific* under the generic question; read the steelman against it | The best case against them, made by their opponents, in one place | Concrete proposals with a proposer attached | Debates have real options in them, not only critiques | They rate their own proposals up. They are welcome as **named proposers, not as raters**; the model treats their votes like anyone's, in aggregate, and the proposer field makes the provenance visible |
| **News outlets and journalists** | Need the state of a debate fast, with sources, without a partisan frame | Use the context, timeline and voices; curate voices for a debate they cover | A sourced map of an argument on deadline | Voices (their own pieces and others'), and the research pass if they adopt a debate | Coverage that names where a debate turns rather than who shouted | They cherry-pick the quadrant that suits the story; the quadrants are always shown together |
| **Civic educators and facilitators** | Run classes, community forums, deliberative events | Use a debate as the reading; run a session that feeds claims and ratings back in | Material that is structured for discussion | Groups of first-time contributors with a facilitator present | Debate skills, practised on real debates | Sessions produce bundled claims in bulk; social play mode is designed to prevent this |

The engaged public comes first because every institution's use depends on an atlas that is already shaped and rated by people who care. The institutions' main contribution is content and scrutiny, not judgement.

---

## The experiment: where we are and what we are asking

**The hypothesis.** This approach depends on judgement: shaping arguments, naming where a debate turns, retiring what has gone stale. The hypothesis is that a volunteer editor community and a contributing public can sustain that judgement at scale, and that readers find the result more useful than what they have now. If that is false, no amount of product polish rescues it, which is why the feedback round asks about the model and not the interface.

**Where we are.** Phase 0: a local prototype and a read-only snapshot of it on GitHub Pages, seeded with six debates checked against the public record in November 2026. Nothing is hardened, nobody can sign up, and votes on the snapshot do not persist. The point of the snapshot is to be looked at.

**Who we are asking.** Friends and colleagues, for this round. Feedback is unfiltered. People who want a public thread can use the repository's Discussions; everyone else can simply reply.

**What we are asking.**

1. Is there a user group that would find this useful that we have missed?
2. Is there a mechanism for engaging with this kind of data that we have missed?
3. Would you engage with this site, or not? Why?
4. What would make it more likely to be useful to you?
5. Would you be willing to help with the experiment? The list of what we need is below.

**What would tell us the approach works.** At least a handful of people say they would edit, not only read. At least one pollster, researcher or journalist says the data would be useful to them. No group tells us the model is unintelligible after the two-minute tour. A timebox for the round will be set when the project owner asks for one.

**What we need (help wanted).**

- Editors: adopt one debate and run its research pass.
- A pollster or survey researcher: check the demographic option sets and the cross-tab design.
- A journalist: curate voices for one debate.
- A developer: Phase 1 hardening (identity, validation, rate limiting).
- A designer: the mobile pass.
- A facilitator: trial the social play mode with a small group.
- Someone with privacy-law experience: the policy.
- An analyst: the persuasion and mind-change data once it exists.

**Acknowledgement.** We know that whether this works is a question about people, not software. We will consider this experiment a success when it tells us clearly either that an editor community can be formed and kept, or that it cannot and why.

### Engagement plan **(to be written after this round)**

The ecosystem has to be grown in order, because each layer depends on the one before. The plan is not written yet; this is the approach it will take and where we are against it.

1. **An editor core first.** Five to ten people who each adopt a debate, run its research pass and hold it in shape. Nothing else is viable without them. *Status: not started; the feedback round is partly a search for them.*
2. **Contributing readers on a few debates.** Rather than many debates thinly, a handful deeply, so that raters and contributors find live arguments and visible editors. *Status: the seed is built this way deliberately.*
3. **Pollsters and researchers as consumers.** Once there is rating data, invite the people who can tell us whether its shape is useful; their scrutiny improves the method before the data is relied on. *Status: one conversation sought in this round.*
4. **Journalists as curators.** Voices and research passes are a natural fit for people who already track a debate for a living. *Status: after the first editor core exists.*
5. **Parties as named proposers, last.** Their contributions have to be visible as theirs, which versions, positions and the "Party material" label now allow. *Status: model shipped; editors enter it, not parties.*
6. **Social play as a cold-start mechanism.** See below. *Status: unscheduled.*

The plan will set, for each layer, how people are found, what the first ask is, what keeps them, and what we measure. It is written after this round so that it can use what the round tells us.

### Social play mode **(deferred, unscheduled)**

Suggested by Ryan, a reviewer, as a "Jackbox party" for debate: a group in one room, a shared screen, and phones. Someone submits a debate; everyone writes one argument for and one against; the room rates them, live, on the two signals; the results appear on the shared screen as the quadrant plot filling in. At the end the claims, connections and ratings land in the atlas as ordinary content tagged to the session, and the editors' queue gets a batch to shape.

Why it fits: it is a contribution mechanism, not a different product. It answers the cold-start problem for arguments, it teaches the two-signal rating by making people feel the difference between "I agree" and "that was well put", and it gives facilitators a format. The design constraints when it is scheduled: the authoring standard has to be enforced at input (one proposition per card, a length limit), session content enters the atlas marked as unreviewed until an editor shapes it, and the fun must not depend on ratings being public per person, which the privacy principle forbids.

---

## One object type: the Claim **(build status: shipped)**

Debates and arguments collapse into **one type: a claim**. An argument is just a claim with a connection to a parent claim. There is no separate argument page and no separate results page — a claim page shows the claim, what it connects to in both directions, and its analytics, in one fixed order:

1. **Claim header** — classification badges, claim, one-line description, body, and beside them **What it turns on** when the live question passes the "Turns on" threshold
2. **What supports it / What contradicts it** — the downward direction, as a weighing sheet (see Connection strength, below)
3. **Where this claim is used** — the upward direction: parent claims this one supports or contradicts, including uses in other debates, visibly marked as such. A claim cited as decisive in four places has four things depending on it — this view is what makes that exposure legible.
4. **Context & history** — background prose, a dated timeline (folded until opened), a note on where the disagreement actually sits, and claim metadata (age, revisions, connection count, evidence count)
5. **Rate this claim** — the voting signals, presented last, beside the results plot

Arguments come before background because they are what a reader came for. Rating still comes after both.

This supersedes the original Phase 2 plan of separate `debate/[id]`, `argument/[id]`, and `results/[id]` pages.

**Prose is markdown.** Body, context, disagreement and every other prose field accept markdown and render it. Phase 0 ships a safe subset (paragraphs, links, bold, italic, bullets, headings) rendered to elements with no HTML pass-through; Phase 1 widens it to CommonMark with sanitisation. Context prose is expected to link out to orientation sources such as Wikipedia and explainers. Those links are not evidence and never affect the evidence badge.

**Claims are a graph, not a tree.** The same claim can sit under several parents, in several debates, with a different connection strength in each. Nothing in the UI or data model may assume a claim has exactly one parent.

**Question roots** *(decision: Phase 4, decide now)*. The one-object model forces every debate root to be a yes/no proposition. Some public questions are naturally multi-option ("How should Australia firm its grid?") with competing sibling proposals. Phase 4 adds a *question* framing for a root: a claim of type Proposal may be marked as one of several answers to a shared question, and the sibling comparison view (deferred below) renders them side by side. Until then, authors write each answer as its own proposal and link them with contradicting connections. This decision is recorded now so that nothing built in Phases 1–3 assumes roots are always propositions.

---

## Claim authoring standard **(new)**

These rules apply to seeded content and to the guidance shown to users in the editor. They exist because the structure only works when nodes are clean.

- **One proposition per claim.** A title that conjoins two assertions is split. "Moderation technology exists and liability supplies the incentive" is two claims with a supporting connection between them.
- **Title states the claim, not the topic.** "Negative gearing should be limited to new builds" is a claim. "Negative gearing" is a topic. A reader must be able to agree or disagree with the title alone.
- **The claim is one somebody actually holds.** Roots are framed as a position a real participant would defend, not as a strawman ("should pass in its current form") chosen to be easy to reject.
- **Type follows the claim, not the author's intent.** A Fact is checkable against evidence. An Opinion is a judgement on the facts. A Value rests on principle. A Proposal is a course of action. Misclassification is an ordinary edit and anyone may fix it (see Classification, below).
- **Facts carry evidence.** A Fact claim with no evidence item shows the "No evidence" badge and is expected to acquire one. The editor warns, but does not block, on saving a Fact without evidence.
- **The crux is a claim.** The "where the disagreement sits" note names the pivot of the debate in prose; the pivot itself is also entered as a claim and connected, so it can be argued and rated.
- **Notes attribute views; they do not settle them.** Context and disagreement notes say who holds each view. They do not say that a contested point is agreed, that a claim is included only because it circulates, or that one side is mistaken.
- **Context is written, never templated.** Background and disagreement prose is specific to the claim. Generated or copied context is worse than none.
- **Connections carry a reason.** Every connection has a stated reason that says why this claim bears on that one at the stated strength. "Matches the community distribution" is not a reason.

---

## Debate lifecycle **(new)**

Debates are not written once. The first prototype review showed the pattern: a debate seeded as a flat list of pros and cons turned out to have a single live question underneath several of them, and the right move was to name that question as a claim and move the facts beneath it. That is an editorial process, and it applies to every debate, not just the one that exposed it. It is written down here so it can be repeated, and so the product grows the operations it needs.

### The process

1. **Find the active debate.** Ask what participants are actually arguing about this season, not what the topic's history contains. For nuclear it is timing, not safety. For gas reservation it is whether prices would fall, not whether they rose. The answer is usually one or two sentences.
2. **Write the active debate as a claim.** The crux becomes an ordinary claim with its own page, context, evidence, supports and contradicts. Its connection to the root is marked **currently contentious**, with the date an editor last confirmed it (see below). A root has one or two such marks, never more.
3. **Promote and regroup.** Children of the root that are really sub-points of the crux move under it. The atomic facts stay atomic; they are never merged into the opinion they support. Merging is for duplicates, promotion is for structure.
4. **Add the missing positive case.** After regrouping, check that the root has at least one argument for it that is not merely a rebuttal of an objection. Debates seeded from the critics' side are common and read as rigged.
5. **Add the argument about the argument.** Many live debates include a claim about the debate itself ("this fight is a distraction"). It is a legitimate contradicting claim and belongs in the graph.
6. **Attach voices.** For the root and the crux, list who makes the case well in public, for and against.
7. **Record why.** The connection reason for the crux says in one sentence why the debate turns there. The disagreement note links to it.

### Is it a good debate? The entry test

Before a debate goes in, its editors answer yes to all five:

1. **Is it live?** Someone with the power to decide it is deciding it, or people are voting on it, now or soon.
2. **Do reasonable people differ?** There is a public case on each side, made by someone who can be named.
3. **Is it one question?** Someone can agree or disagree with the title without splitting it.
4. **Could evidence or values move someone?** If neither could, it is a loyalty test and not a debate.
5. **Would it still make sense in a year?** Date the context, not the title.

### Stages of a debate **(shipped)**

| Stage | Meaning |
| --- | --- |
| Open | Argued about, with no decision in front of anyone yet |
| Deciding | A bill, vote or decision is under way |
| Decided | It has been settled for now. The question becomes whether it was right, or whether it is working |
| Archived | No longer argued about. The page, its ratings and its history stay |

- A debate has a `stage`, a one-sentence `stageNote` saying why, and `reviewOn`, the date its editors check it again. The date follows the **next event** that could change the debate, such as a budget, a bill's start date or an election result, and not a fixed interval.
- The claim page shows all three, and says when a check is overdue.
- A decided debate is reframed and not deleted: "should we" becomes "is it working" or "should it stay".
- Anything with a stage counts as a debate, even when it is also an argument in another one.
- Editors set stages in the seed. There is no edit screen for them yet, and nothing reminds an editor that a date has passed *(Phase 2)*.

### Currently contentious, not "the crux"

Nothing is permanently the crux: the live question moves, as the first research pass showed within a year. So the mark on a connection is **dated**, not boolean. `contentiousAsOf` records when an editor last confirmed that this is where the debate turns. The row and the hover card show **CONTENTIOUS · NOV 2026**. After 90 days without re-confirmation the mark reads **CONTENTIOUS? · REVIEW** and the claim appears in an editors' review list. Re-confirming is a one-click edit recorded in history; moving the mark to a different connection is an ordinary structural edit.

What the mark must never become is a verdict. It says "argue here", not "this wins". Phase 2 adds a derived signal beside the editorial one: a connection whose strength votes are split, whose challenges are rising, or whose claim has a high rate of changed votes is surfaced to editors as a candidate, so confidence that the live question is captured rests on data as well as attention.

### Argument coverage rubric

Related arguments should cover a debate, not pile onto one mechanism. The second review found the environment-law debate had four root-level claims about ministerial discretion and none about what the law would actually let through. The rubric below is applied when a debate is seeded or restructured, and will drive an optional *lens* tag on connections in Phase 3 so readers can filter by it.

| Lens | The question it answers | Example from the environment-law debate |
| --- | --- | --- |
| Mechanism | How does the proposal work? | Statutory timeframe cut from 70 to 50 days |
| Effects | What happens, to which projects, places or people? | Which kinds of project the fast routes could pass |
| Magnitude | How big is it? What do the numbers say? | 35,000 fewer homes over a decade (negative gearing) |
| Governance | Who decides, and who can override whom? | Minister as final decision-maker |
| Alternatives | What else could be done instead? | Export tax instead of reservation |
| Values | What should matter here regardless of the facts? | A country is entitled to decide its intake |

Rules of thumb:

- A root should have three to seven arguments on each side at the top level. More than that, roll up: write the claim they are sub-points of and move them under it.
- No more than two root-level arguments on a side should share a lens. If a third appears, it belongs under one of the first two.
- Every debate needs at least one *Effects* claim with children by affected group or project type, because that is what most readers come to find out.
- *Governance* claims attract editors and lawyers and crowd out everything else; cap them hardest.
- Rolled-up claims are opinions by nature ("the minister remains the final decision-maker"); their children are the facts. Never merge facts into the opinion.

### Competing proposals under a generic one

Many debates have a generic proposal ("net overseas migration should be reduced") and several specific ones that compete to be the way of doing it (the Coalition's 160,000, the government's 225,000 glide path, One Nation's deeper cuts), each with a proposer, a target and a date. Today the only tool is a supporting connection, which loses two things: that the specifics are alternatives to each other, not merely reasons for the parent, and that they come and go with the politics while the generic question stays.

**Shipped 25 December 2026**, as a link on the claim (`wayOf`) and not as the third connection relation first planned here. A version has one parent and needs no strength, reason or votes on the link, so a connection carried a lot it did not use. The graph draws the link as a dashed line. The first use is migration: "Australia should reduce net overseas migration", with the Coalition's, Labor's and One Nation's numbers beneath it. Phase 4 has the comparison view.

- **A version is a way of doing it**, not an argument that it should be done. On the parent page these appear under their own heading, "Ways of doing this", beside supports and contradicts, so a reader sees the field of alternatives at once. A specific proposal can still have ordinary supports and contradicts beneath it.
- **Proposal metadata on the claim.** `proposedBy` (a party, a body, a person or "community"), `proposedOn`, `target` as free text, and a `proposalStatus` of proposed, adopted or dropped. These are facts about the proposal, not votes, and will be editable like any field. For now they are set in the seed.
- **Staleness is a status, not a deletion.** A dropped proposal stays in the graph, greyed, with its history and ratings intact, because the record of what was proposed and how it rated is part of the debate. The generic parent does not go stale when a specific child does, which is the point of separating them. The Phase 2 "as of" date applies to the specifics; the generic claim rarely needs one.
- **Comparison, not just listing.** Phase 4's sibling comparison view renders the specifics of one generic proposal as a table: proposer, target, status, raters, agree, well made, and the strongest argument for and against each. This is the "argument-vs-sibling comparison" the original scope deferred, now with a reason to exist.
- **The coverage rubric already asks for it.** Alternatives are a lens; a generic proposal with no versions is a debate that has not yet said what, concretely, anyone proposes.

Versions are listed in alphabetical order of who proposed them, so that no party is put first.

### Where groups stand **(shipped)**

Not every group has a proposal of its own. **Where groups stand** lists what parties, councils, industry bodies and others have said about a claim: for, partly or against, in one sentence, with the source and its date.

- A position needs a source. No source, no position, and nobody's silence is recorded as a view.
- It says what a group **said**, with a date, and does not guess what it thinks now.
- It is not a rating and never changes a score.
- Use a version when a group has its own number or design that people could rate separately. Use a position when it only backs or opposes the claim.
- Positions are set in the seed. An edit screen comes with voice submission *(Phase 3)*.

### Parties and groups **(shipped)**

`/groups`, "Groups and parties" in the main navigation, is a table of debates against federal parties: for, partly, against, or a dash. `/group/<slug>` is the page for one party, council, government or other group: what it has said on each debate with the date and source, its own version if it has one, and its own articles.

- **Same rules for every group.** Every page has the same layout, every position needs a source, and parties are in alphabetical order.
- **Silence is shown as silence.** A party's page lists the debates where nothing is recorded, and says that this does not mean it has no view.
- "For" means for the claim as it is worded here, not for a law or a party. The page says so.
- In a state debate the table shows the party's branch in that state, because it can differ from the federal party.
- **Party colour is only a small flag beside the name.** Red and green already mean against and for, and they are also Labor's and the Greens' colours. Cards, text and scores never take a party's colour. Only parties have one.

### Lifecycle states of a claim

| State | Meaning | Product support |
| --- | --- | --- |
| Live | Ordinary claim, connected, rateable | Shipped |
| Contentious | Marked on a connection as where the parent debate currently turns, with the date last confirmed; review-due after 90 days | Shipped (dated mark); derived candidate signal Phase 2 |
| Promoted | Became a parent for siblings that were really its sub-points | Re-parenting exists; **insert a parent** as a single structural edit is Phase 3 |
| Absorbed | A duplicate merged into a canonical claim; slug redirects | Phase 3 |
| Challenged | Enough raters say a connection is misplaced | Counts shipped; thresholds and edit prompt Phase 2 |
| Stale | A time-bound claim whose "as of" has passed | Phase 2 (moved up after the research pass) |

### What the first research pass found (November 2026)

The six seeded debates were checked against the public record. Three had moved under the seed within twelve months:

| Debate | What happened | What the crux is now |
| --- | --- | --- |
| Nuclear ban | Coalition's September 2026 plan pledges repeal and cites AI data centres | Timing, confirmed. A new sub-fight over data centres added, with its rebuttal |
| Gas reservation | Adopted May 2026 (20% of exports from July 2027, pre-Dec-2025 contracts exempt), softened September 2026 to ~110% of forecast demand | Whether the exemptions and the demand peg leave enough gas in the scheme to move prices. Root reframed from "should we" to "will it" |
| Negative gearing | Budget 12 May 2026: new builds only from July 2027, grandfathered; bill before the Senate | Rents, confirmed, now with numbers: Treasury under $2 a week against industry modelling of about $9 |
| Migration cap | Budget forecasts 245,000 then 225,000 a year; 2026 student planning level 295,000; Coalition proposes 240,000 | Students, confirmed. The gap a 200,000 cap would close has narrowed to 25,000–45,000 a year |
| Approval deadlines | Reforms passed 28 November 2025; EPA from July 2026; streamlined pathway by December 2026 | Shifted entirely: the national-interest exemption and the EPA's independence. Root reframed; the deadline-design claims retired |
| Parking minimums | Victoria removed minimums near transport December 2025; Grattan's *Wasted space* May 2026 | Spillover versus who pays, confirmed. Grattan's street-occupancy data is new evidence; no organised opposition has made a public case |

**Correction, 24 December 2026.** Two of these rows were wrong or were soon overtaken. Negative gearing had already become law on 25 June 2026. The gas scheme passed on 27 November 2026 and starts on 1 January 2028, not July 2027; protection for contracts signed by 22 December 2025 is at the minister's discretion, not automatic. The last stage of the environment reforms took effect on 1 December 2026. The seed has been updated.

Lessons folded into the roadmap:

- **Roots date faster than expected.** A claim framed as "should X happen" becomes stale the day X happens. The *Stale* state moves from Phase 4 to Phase 2: every claim gets an optional "as of" date and a prompt to revisit when it passes.
- **Retire, do not delete.** Claims overtaken by events (the deemed-approval design question, the sovereign-risk objection to touching existing contracts) were removed from the seed because the seed has no history. In the product they would be retired with history intact, which is the Phase 3 *absorbed* and Phase 2 *stale* machinery.
- **Voices are now specific.** Every root's voices are dated pieces with URLs returned by search: ABC, The Conversation, Grattan, EDO, Corrs, Mining Weekly (Reuters), The Nightly, departmental pages, Hansard via OpenAustralia. Low-authority aggregator sites were excluded. Some pages could not be fetched for verification behind paywalls or bot blocks and are cited from their search metadata; they are marked for the Phase 1 content pass.
- **Opposing voices are not always findable.** For parking, no council or residents' group has made a public written case against removal that search could find. The claim stands with no voice attached, which is the honest state.
- **Research is a lifecycle event.** Until stale marking ships, the editorial pass above is repeated each quarter on every root.

Does this need solving for every debate now? The editorial pass, yes: it costs nothing but attention and the seed now follows it in all six debates. The product operations, no: a crux flag is enough for the prototype, and insert-a-parent, merge and stale marking are scheduled where they can be built once rather than twice.

---

## Seed content policy **(build status: new seed shipped in `backend/prisma/seed.ts`)**

The seed is the product's first impression and the only content new users see. It is held to the authoring standard above, plus:

- **No invented public opinion on real issues.** Vote data in the seed is demo data: generated under an obviously synthetic voter id, present only so the plot and score bars render in development, and skipped entirely when `SEED_DEMO_VOTES=false` or `NODE_ENV=production`. Production launches with zero votes. The platform's purpose is to supplement polling; fabricated poll results would undermine it before it starts.
- **Fewer debates, deeper.** The seed began with six debates clustered around energy and housing so that cross-debate reuse is natural, and has fifteen since 25 December 2026: data centres, digital duty of care, health insurance rebates, Victoria's activity centres, the US midterms, One Nation in Victoria, whether AI does more good than harm, whether reading the other side changes minds, and nature under the environment law. Each has at least one claim with its own arguments beneath it, and several claims appear in more than one debate.
- **The plot teaches itself.** Demo votes deliberately place claims in all four quadrants, including a well-made claim few agree with (Steelman), a popular poorly-made one (Partisan) and a weak one, so a developer or reviewer sees what the quadrants mean.
- **Evidence is real and typed.** Every Fact claim has at least one evidence item from the evidence taxonomy. Strong evidence requires a checkable URL. The seed validates this and refuses to run if it is violated.
- **One contested claim.** The seed includes one claim in contested status with a real reason, so the banner, the queue and the expiry have something to show.
- **Sparse votes.** Roots carry ten to twenty demo votes, children zero to ten, and several claims none, so the review sees what thin and empty data look like. The quadrant examples survive at small numbers.
- **Every root has a crux and voices.** The crux connection is marked; voices are attached with stance and kind. Seeded voice URLs are organisation-level pages, chosen because they can be stood behind; the pass that replaces them with specific articles is Phase 1 content work, not something to invent.
- **Context links out.** Root context links to legislation, the regulator's inquiry, or the Wikipedia overview as orientation. A full link pass across all claims is Phase 1.
- **Election debates ask why, and stay arguable.** "Why did they win?" is framed as one contested explanation, with the rival explanations against it. They use the topic Politics.
- **Notes say who says it.** A disagreement note attributes each view and never says that something is agreed or settled.
- **Attribution is honest.** Revisions are authored by "Argument Atlas editors", not "Seed data". Connection reasons are substantive.
- **Time-bound by design, and dated.** The first version of this policy said "nothing time-sensitive". The research pass showed that is impossible for live public debates: three of six roots were overtaken within a year. Roots are instead framed around the live question, carry dated context and timelines, and are re-checked quarterly until stale marking ships (Phase 2).
- **No children with templated context.** The previous seed generated each child's context from its parent's; the current schema makes context required, so each claim's context is written by hand. If that proves unsustainable as content grows, make the fields nullable and hide the section (Phase 3).

`npm run seed:check` validates the content and prints graph statistics without touching the database. `npm run seed` replaces all claim data.

---

## Colour Palette **(build status: shipped, replaces earlier palette)**

Structure is broadsheet — ink typography, hairline rules, no decorative colour. Hues carry meaning only. Two themes, one token set.

### Light — "Warm broadsheet" (L1)

| Token | Role | Hex |
| --- | --- | --- |
| `--ground` | page background | `#F7F4EE` |
| `--surface` | cards, rows, header | `#FFFFFF` |
| `--surface-alt` | secondary band inside cards | `#FBF8F2` |
| `--rule` | borders, hairlines | `#DCD5C8` |
| `--rule-soft` | internal dividers | `#E7E1D6` |
| `--text` | primary text | `#171512` |
| `--text-2` | secondary text | `#6E6558` |
| `--text-3` | metadata, muted | `#746A5D` |
| `--primary` | nav, links, CTA | `#14636B` |
| `--accent` | rules, borders, marks | `#B5701A` |
| `--accent-ink` | accent text | `#8A5210` |
| `--supports` | supporting relation | `#4F7A52` |
| `--supports-ink` | supporting text on light | `#3D5F40` |
| `--contradicts` | contradicting relation | `#B24A2E` |
| `--contradicts-ink` | contradicting text on light | `#9A3D24` |
| `--track` | empty bar track | `#EFEAE0` |

Graph halves: `--plot-disagree` (red) and `--plot-agree` (green), with dots in the ink colour.

Topic washes: seventeen slots `--tag-wash-0…16` / `--tag-ink-0…16`, one fixed per known topic, pastel washes over darker inks, with dark-theme counterparts; values live in `globals.css` beside the topic each slot is assigned to. Proposal texture: `--proposal-hatch`, a 135° hatch of the ink colour at low strength over the surface.

### Dark — "Ink night" (D1)

| Token | Hex |
| --- | --- |
| `--ground` | `#16130F` |
| `--surface` | `#1E1A15` |
| `--rule` | `#322B22` |
| `--text` | `#EFE8DB` |
| `--text-2` | `#A0968A` |
| `--text-3` | `#978C7E` |
| `--primary` | `#58B6BA` |
| `--accent` | `#D9A441` |
| `--accent-ink` | `#D9A441` |
| `--supports` | `#7FA86A` |
| `--contradicts` | `#D9714F` |
| `--contradicts-ink` | `#E58C70` |

D1 is the same hue family rotated onto a warm near-black, so the themes map token-for-token.

**Dark mode is a requirement, not an option.** Defaults to `prefers-color-scheme`; the nav toggle overrides and persists (localStorage, then the user record once authenticated).

### Type

- Headings and claims: **Source Serif 4**
- UI and body: **Public Sans**
- Labels, metadata, timestamps, axis labels, scores: **IBM Plex Mono**

Sizes: 12, 14, 16, 18, 20, 24, 32 and 40px (the homepage headline is larger on desktop). Nothing is set below 12px except node labels in the graph drawing, which scale with it. Text uses the `-ink` tokens, never the bare hue, and meets 4.5:1 against its background in both themes.

Never use colour alone to carry the supports/contradicts distinction — the relation is always also stated in words.

### Navigation

- **Desktop:** All claims, Groups and parties, News, Graph and About in the header, with title search, the theme toggle and sign-in on the right.
- **Phones (720px and under):** the same five destinations in a fixed bottom tab bar, with the first two shortened to Claims and Groups. The header keeps the name and the theme toggle.
- **Home is the site name.** The logo and name at the top left go to the debates on every page, so the bar has no item for it.
- On phones and touch screens, buttons, inputs and selects are at least 44px tall, and the rating buttons 48px.

### UI Preferences

- **Dark / light mode** — as above.
- **Compact title bar** *(shipped)* — once the claim header scrolls off, a one-line bar fixes to the top with the truncated title on the left and a pencil **Edit** control on the right. In the full header the same control sits top-right on the classification row, beside a **Graph** link; on phones both drop below the claim text. Both edit controls use an inline SVG pencil; no icon library.
- **Compact view** *(build status: not yet implemented — Phase 4)* — a layout density preference that reduces card padding, inter-card gaps, and line height by one step, for users who want to see more content without scrolling. Intended as a `data-view="compact"` attribute on the root element — no separate component variants needed.

---

## Homepage and claims browser **(build status: shipped as prototype; search proper is Phase 3)**

Two pages, two jobs.

**`/` is the front door.** A short lede, a row of links to the debates about each place, then a **carousel of lists**. The debates are the first list and the recommended slices are the others, each a tab with its count. One list is open at a time, with the edges of the lists on either side showing on wider screens (on a phone the edge that shows belongs to the cards), and it goes round in a loop. Readers move with the tabs, arrows, a swipe (on phones, above the cards), or by choosing an edge. It never turns by itself. Each list shows up to six cards and, when there are more, ends with **See more like this**, which opens the same list in the claims browser at the first claim not already shown. The open list is kept in the URL (`list`), so going back returns to it. Every list is ordered by rater count, as in the claims browser, so one carries on where the other stops.

**The claim card** is the same on the homepage and in the claims browser, and the whole card is a link. Its heading is the type (with the graph's marks, and how strong the evidence is for a Fact), the topic and the title. Debates carry a heavy top rule. On a desktop the card starts small: two unlabelled graphics side by side, the rating tag and the rater count. **More** opens it, one card at a time, to the claim it turns on if it has one, what it is for or against and how strongly (most claims have nothing beneath them), and the graphics larger, labelled and explained.

A card can carry two graphics:

- **Arguments** are small documents, one each, green for and red against, taller for stronger, with for on the left of a centre line and against on the right, labelled "5 arguments for" and "5 arguments against". They show how the case is built, not who is winning. Pointing at a document shows the claim it stands for: its part in the argument, title, one-line description and rating tag. Clicking it opens that claim. On touch screens the documents are too small to tap, so they are only a picture there.
- **Raters** are a small square graph: one dot per person, placed by their two answers, red behind disagree and green behind agree. The opened card adds a row of people, the same way round as the graph: red for disagree on the left, green for agree on the right and grey for in between, paler if they don't rate the claim well made, with the percentages at either end. Up to ten raters are drawn one each; past that ten people stand for everyone, so the row never outgrows the card.

Each graphic shows when it is interesting: arguments when there are two or more, raters when there are at least five and either 30 to 70% agree or agreement and "well made" are 25 points or more apart. Otherwise the opened card says the same thing in words, and the small one leaves it out. Readers can choose **Always** or **Never** instead, and the choice is remembered on that device.

**On a phone the card has two depths.** It starts as a **summary**, the heading alone, and runs off the right of the screen with the edge of its detail showing. Swiping the cards left brings every card's **detail** in under its heading (the one-line description, then everything the opened desktop card has), and swiping right puts it back, so people read at the speed they want. The card under the finger keeps its place. A **Detail / Summary** button does the same without a swipe, and the choice is remembered across both pages. On the homepage a swipe on the cards changes the depth, not the list; lists change with the tabs or a swipe above the cards.

The slices are not editorial picks; each is derived from a principle already in this document:

| Slice | Filter | Comes from |
| --- | --- | --- |
| Active debates | debate roots | a debate is where a reader starts |
| The questions themselves | claims that are a marked question | The crux is a claim, not a paragraph |
| Well made, persuasive | Compelling quadrant | the two signals, both leaning yes |
| Well made, unpersuasive | Steelman quadrant | the quadrant called uniquely valuable |
| Facts that need sources | Fact with weak or no evidence | evidence discipline |
| Nobody has rated these | zero raters | rating comes after reading |
| Load-bearing claims | used in two or more places | where this claim is used |
| Proposals inside debates | Proposal that is not a root | alternatives lens; competing proposals |
| What people hold regardless | Value type | values lens |
| Contested right now | contested status | contested status is public |

Slices with no members are hidden rather than shown empty.

**`/claims` is the browser, titled All claims.** The homepage's lists sit at the top of its filters. A list is only a set of filters, so choosing one sets them, and the page takes that list's name and description until they change. Every classification the product uses is a filter, nothing is ever ordered by agreement, and two presentations share the same state:

- **Cards**, two across on a desktop. It shows 20 claims and a **Show more** button, and the number shown is kept in the URL so going back returns to the same place. Beside them is a rail of filters, one option to a line with its count: place, topic, type, evidence, how it rates (the quadrants plus Unrated), and status (debate root, argument, has a live question, is the question, contested, used elsewhere, not yet rated). Each filter that is on also sits above the cards, where it can be removed on its own.
- On phones **Filter** and **Sort** sit beside the search box and give way to it while someone is typing. Filter opens a sheet, which closes with a button saying how many claims match. The row stays at the top while scrolling. Phones always get the cards, not the table.
- The count and the order are said once, together: "87 claims sorted by most rated".
- **Table** for a compact view: one row per claim with type, topics, evidence, for, against, used in, raters, agree, well made, quadrant and status columns, and the same filters as a row of dropdowns above it.
- A title search (client-side, a stopgap until Phase 3 search) and sorts of most rated, most argued, newest and A to Z.
- Filter state is mirrored into the URL (`view`, `q`, `place`, `tag`, `type`, `evidence`, `quadrant`, `status`, `sort`, `show`, comma-separated where multiple; `from` sets where to start and is then dropped), which is how the homepage's slices and any shared link work.

**"Turns on" has a threshold.** A debate card shows the claim it turns on only when the contentious mark is current (not review-due) and the question claim has at least five raters (`TURNS_ON_MIN_RATERS`). Below that the line is withheld rather than shown with false confidence; the debate still appears, after those that have one. The claim page applies the same rule to its **What it turns on** box. Phase 2 replaces this heuristic with the derived contentious signal.

**Places.** Every claim is about one place: Australia, a state or territory, the United States or the world. A claim takes its debate's place unless it has its own. Choosing Australia includes its states. The place is where the claim is *about*, and not who is reading: nothing here looks up the reader's location. Only places with something in them are offered. Councils are added when a debate needs them.

The former "Debates" scope was really "proposals that are contentious", so it became a status filter rather than a mode.

---

## Graph view **(build status: prototype shipped)**

`/graph` draws the whole atlas as a map: every claim a node, every connection an edge. It answers the question the page model cannot, which is what the shape of the argument is, and it is the fastest way to see how the six debates share claims.

- **One region per debate.** Each debate's claims settle around it in their own part of the map, under its title. A claim shared between debates sits with the nearest. Links between debates are drawn faintly until a claim is chosen. The same data always gives the same map: three regions across on a desktop, two on a phone.
- **Zoom**: choosing a debate's title zooms to it. Dragging pans; pinching, the wheel and the + and − buttons zoom; Fit returns to the whole map on a desktop. Claim titles appear once there is room, and never cover each other or a node.
- **Choosing a node** opens its details in place, beside the map on a desktop and in a sheet on a phone: title, type, topics, every connection with its direction and strength in words, and a button that opens the claim. Choosing a connection moves to that claim. Hovering lights up a node's neighbours. Nodes are keyboard-focusable, and Enter or Space chooses one.
- **Nodes** follow the type treatments used on badges: Fact filled ink, Opinion dashed outline, Value accent outline, Proposal hatched. Size grows with rater count and number of arguments beneath; debate roots are larger, with a second ring.
- **Edges** keep the row language: supports green, contradicts red, thickness by stated strength, a dashed accent stroke where the connection is marked currently contentious.
- **Filters**: type chips, which are also the key and remove a type from the map, and a topic menu, which fades the rest so the shape stays legible.
- **Focus mode**: every claim page links to `/graph?focus=<slug>`, which shows that claim and everything within two steps, switchable to one or three. A link returns to the whole atlas.
- **No dependency.** The layout is a small simulation (`lib/graphLayout.ts`) worked out before the map is drawn; the atlas is small enough that this is the right trade for now. If it grows past a few hundred claims, swap in a proper force library and move layout off the main thread (Phase 3).
- **Phase 3 additions**: drag to pin, a "paths between two claims" mode, and colouring by rating quadrant as an alternative to type.

---

## Connection strength **(build status: shipped)**

`Connection` (formerly `ArgumentSupport`) carries a community-rated strength: **tangential / relevant / decisive**.

- Rated **on the connection, not the claim** — the same claim can be decisive in one debate and tangential in another. The rating is per parent–child pair.
- Rendered in list rows as a horizontal bar whose **thickness** encodes the value: decisive 7px, relevant 4px (65% opacity), tangential 2px (40% opacity). Bar colour follows the relation.
- **Weighing sheet** *(shipped)*: on the claim page, arguments sit in rows by strength (decisive, relevant, tangential), supports and contradicts facing each other, with the thickness drawn as each card's top edge. A side with nothing at a strength says so, because the gap is information. A strength neither side uses is left out.
- **On phones both sides show by default**, side by side, with every title in full and no side preferred. Swiping right zooms in on what supports the claim and left on what contradicts it: that side's cards grow to hold everything the desktop hover card shows (body, type, evidence, scores, miniature plot, what argues for and against it, how raters weigh it, and the same vote and challenge buttons) while the other side folds to its coloured card edges at the screen's edge, still in view and in order. One swipe moves one step, so the way across is always through both sides. Tapping a card or a heading does the same as a swipe, the card under the finger keeps its place on screen as cards change height, and the movement is skipped when the reader asks for reduced motion.
- The same 7/4/2px thicknesses are reused for the distribution bars inside the hover card, so the row mark and the chart are one visual language.
- **No standalone legend.** The explanation lives in the hover card attached to the bar it describes.

Definitions (used verbatim in tooltips):

| Value | Supporting connection | Contradicting connection |
| --- | --- | --- |
| Decisive | The parent claim largely stands or falls on this one. | It defeats the parent claim if accepted. |
| Relevant | It adds real weight, but the parent claim survives without it. | It counts against the parent claim without settling it. |
| Tangential | True perhaps, but it does little work for this claim. | True perhaps, but it does not land against this claim. |

Community votes are a signal, not the setting — an editor sets each connection's **stated strength** separately (see Editing, below), with the vote distribution shown as reference above the control.

Connection strength measures **logical dependency**: how much the parent relies on the child. It does not measure whether the child persuaded anyone. That is a separate signal (see Voting → Persuasion).

---

## The hover card **(build status: shipped)**

Every connected-claim row in every direction — upward and downward — opens the same card on hover (tap on touch; focus for keyboard). The card floats: nothing in the list below it moves. It opens downward when near the top of the viewport and upward otherwise.

Two labelled bands, answering two different questions:

**Band 1 — "The claim itself"**
- The claim's body text
- Type and evidence-strength badges
- Two score bars: *People agree* and *Well made*, plus the rater count (see Voting, below, for the scale actually used), subject to the score-visibility rule under Voting
- A miniature two-axis plot (x = agree, y = well made) showing the rating distribution
- Labels are dotted-underlined and explain themselves on hover — no explanatory body copy in the card

**Band 2 — "As used here · supports/contradicts"**
- A sentence naming the relationship in full (e.g. "Supports '<parent claim>'") so the relation is never legible only by column position
- A distribution bar chart of decisive / relevant / tangential votes for *this connection*, using the 7/4/2px thicknesses
- A **Vote** control to the right of each bar, so voting happens on the value being voted for
- Term labels dotted-underlined, with the connection-strength definitions on hover

**Footer of band 1** — a single call to action, **"Read and rate this claim on its own page →"**.

**Band 2 header** reads **"Rate how it relates"** and carries the **CONTENTIOUS · <month year>** mark (or **CONTENTIOUS? · REVIEW** once it is 90 days old) when the connection is where the parent debate currently turns.

**Challenges (band 2, below the scale)** — two buttons, **"Doesn't belong here"** and **"Points the other way"**, each showing its count once five people have challenged. They are not strength values. The strength scale answers "how much work does this do?"; a challenge says the connection is misplaced or reversed. Keeping them apart keeps the decisive/relevant/tangential bars a true distribution. One challenge per voter per connection, replaceable. Rows with challenges show a small **N CHALLENGED** mark.

**Rows click through.** Hovering a row previews the claim in the card; clicking the row opens the claim's page. On touch, the first tap expands the inline card, which carries the link. Nobody should have to open the card to reach the claim. Phase 2 adds thresholds: when challenges exceed a share of strength votes the row is flagged and the edit panel prompts a re-parent or flip; challenges then count toward contested status.

**Sheet hint** — one line above the arguments: "Hover over an argument to rate how much it does for this claim. Open it to rate the argument itself." Phones say how to swipe instead. Rows themselves stay clean.

The two bands must remain visually distinct. Their job is to keep apart "is this claim any good?" and "how much does it do for the claim it's attached to?" — these are independent judgements and the UI must never blur them.

**Mobile** *(build status: `useIsNarrow` fallback shipped)* — hover cards fall back to tap-to-expand inline instead of a floating card on touch/narrow viewports; the weighing sheet has its own swipe layout (see Connection strength), where zooming in shows the card's contents without a further tap. Where rows still open an inline card (Where this claim is used), it leaves out the miniature plot and the claim's own arguments, which are one tap away on its page.

**Accessibility:** everything on hover must also work on keyboard focus and tap.

---

## Voting

Each vote captures independent signals on a claim, kept deliberately separate from connection-strength voting (which is cast only from the hover card or the claim's own page).

### The two core signals **(build status: shipped, on five-point scales)**

- **Signal 1 — "Do you agree?"** Captures the personal effect of the claim — whether it moved the user — independent of how well it is constructed. This is the core opinion-polling signal.
- **Signal 2 — "Is this well constructed?"** Captures perceived quality, independent of personal agreement. A user who was not persuaded can still rate a claim as well-constructed (the "steelman" signal — valuable for policy analysis).

**Scale.** Each signal is answered from 1 to 5, as the original spec called for: strongly disagree to strongly agree, and very poorly to very well made. This replaces the yes/no vote, which left the graph with only four places to put anyone. A vote is saved once both are answered. **4 and 5 count as yes** wherever a percentage is shown or a claim is placed in a quadrant, 1 and 2 count as no, and 3 is neither, so "agree" and "disagree" need not add to 100%. Votes cast as yes or no become 4 or 2, the middle of each half, because how strongly people felt was never asked (`backend/prisma/claim-votes-to-scale.sql`, run once before `prisma db push`). Voices are still rated yes or no.

**Signal wording by claim type** *(Phase 2)*. "Do you agree?" reads oddly against a Fact. The label adapts to type while the stored field stays `agree`: Fact → "Is this accurate?"; Opinion and Value → "Do you agree?"; Proposal → "Should this happen?". Signal 2 reads "Is this well made?" for every type.

### Unsure **(Phase 2)**

*To revisit: a 3 on the scale now gives people somewhere to stand that is not a side. "In between" and "I don't know" are different answers, so whether this is still needed is open.*

Each signal gains a third option, **Unsure**, stored as `null` on the vote. A respondent who is forced to pick a side is a respondent whose persuadability has been thrown away, and persuadability is what a polling supplement most wants to see. Unsure votes count in the rater total, are reported as their own percentage, and are excluded from the agree/well-made percentages used for the plot. The vote control presents all three options with equal weight; Unsure is never styled as the default or the dismissal.

### Vote history **(Phase 2)**

A changed vote is the platform's most valuable event and the current schema overwrites it. From Phase 2:

- `ClaimVote` keeps the current position, as now. A new `ClaimVoteEvent` row is appended on every create or change, holding the new values, the previous values, the claim revision id current at the time, and a timestamp.
- The event log is **aggregate-only**: it is never exposed per voter in any API response, and is subject to the same small-cell suppression as demographics.
- It feeds two things: a "changed their mind" count on the claim stats row (Phase 2, display) and the persuasion analysis below (Phase 4).

### Persuasion **(Phase 4)**

The mission is "surfacing what people find persuasive". Agree measures opinion, well-made measures craft, and connection strength measures logical dependency. None of them records what moved a voter.

When a user votes on a debate root (a claim with no upward connections, or any claim with children), they are offered one optional follow-up: **"Which of these did the most work for you?"**, listing the claim's direct supports and contradicts. The answer is stored as a `PersuasionVote(claimId, connectionId, voterId)`, one per voter per root, updatable. It is displayed on the root as a per-connection count, and in the hover card for the connection. Combined with vote history it answers the question the platform exists to answer: not just what people think, but which argument changed it.

### Ordering within a column **(Phase 2)**

Nothing in the shipped build specifies how supports and contradicts are ordered within their columns. The rule: **stated strength first (decisive, relevant, tangential), then rater count descending, then creation date ascending.** Agreement percentage is never used for ordering, because sorting by popularity entrenches popular claims and buries steelmen. The rule is stated in a tooltip on the column heading.

### Score visibility before voting **(shipped)**

"Rating comes after reading" is a core principle, and seeing 70% agreement before reading anchors the vote. So signed-in people see only how many have rated a claim until they have rated it themselves:

- This holds wherever a claim's results show: cards, the claims table, hover cards, the zoomed side on phones, and the chart beside the rating controls on the claim's own page.
- Results appear as soon as both answers are in. There is no way to see them first.
- Signed-out people see everything that five or more people have rated (see below). The anchoring concern applies to votes, not to reading.
- Which claims someone has rated comes from their session (`GET /my-votes`), never from `x-voter-id`.
- It covers ratings of claims. Strength votes and ratings of voices show without voting first.
- Lists and filters built on ratings, such as "Well made, persuasive", still give away roughly how a claim rates.

### Results wait for five people **(shipped)**

The results of a few people can show what one of them said, so results stay on the server until **five** people have answered. Before that, the API sends only how many have:

- A claim has no percentages, no dots on its graph and no quadrant. Lists, filters and tags call it "Too few ratings", which is also what a claim nobody has rated gets.
- A voice has no percentages and no ring.
- A connection's strength votes have no counts per strength, and its challenges give only their total.
- It applies to everyone, signed in or not, including someone who has rated the claim, and to the read-only copy's data.
- The number is `MIN_RATERS`, in `backend/src/lib/serialize.ts`, where it is enforced, and in `frontend/src/lib/types.ts`, for the wording.
- From five up, the graph's data is how many people gave each pair of answers: no ids, no order, and nothing that links one person's answers on different claims.
- **Not covered yet:** results update with every rating, so someone who keeps checking can see what the latest rating was, though not whose. And because `x-voter-id` is not checked against an account, one person could add ratings to reach five. Both need fixing before real sign-ups.

### The rating box restates the claim **(shipped)**

The box is the last thing on the page and the reader may have scrolled past the title several screens ago. The claim is quoted, in serif, directly under "Now rate the claim", so the question being answered is never implied by position.

### Voices **(shipped, curation workflow Phase 3)**

A **voice** is a public piece that makes the argument: an op-ed, explainer, speech, submission, interview, blog or report. Voices are **not evidence**. They never affect the evidence badge, and they live in their own section, "Who argues this in public", inside the rating panel beside the aggregate of who rated the claim.

- Each voice has a title, outlet, optional author, URL, kind and **stance** (for, against, mixed).
- Voices are rated on the same two signals as claims ("Persuaded?" and "Well made?"), one vote per voter per voice.
- A voice with at least five ratings is drawn on the claim's two-axis plot as a **ring**, coloured by stance, at its aggregate position. Hover or focus shows title, outlet, stance and rater count; the ring links to the piece. Vote dots and voice rings are visibly different populations.
- A voice also has the date it was published, if the page gives one, and optionally **what it adds**: one plain sentence, written by an editor who has read it, on what the piece argues or reports. The editor also says if its debate did not already have that argument.
- An article attached to several claims is one article, so a rating counts on all of them. A third, optional question asks whether it had a **new argument**.
- **Rate after opening.** The questions appear once someone has opened the article on that device.
- Voices are added and removed from the edit panel's Evidence tab, in a block labelled so that the distinction from evidence is explicit.
- Phase 3 adds a public submission form, duplicate-URL detection and a moderator queue for voices.

### News page **(shipped)**

`/news` lists every voice once, newest first, beside the claims it argues about and which side it takes. Pieces with no date go last. Each one shows its title, **what it adds** and its claims, and the questions appear only once it has been opened. Search and filters stay folded until asked for. It can be searched and filtered by debate, topic and place, and the view is kept in the URL.

| List | What is in it |
| --- | --- |
| Latest | Everything, newest first |
| The other side | Articles against a side the reader picks in a debate, best made first |
| Persuasive | At least half of its raters were persuaded |
| New arguments | Adds an argument, by the editor's note or at least half of those who answered |
| From the parties | Speeches and releases from parties, ministers and candidates |

- **Same for everyone by default.** Someone signed in can turn on "Choose for me from my own ratings" in The other side. It is off until they do, the choice stays on their device, and so does the matching.
- **Party material is labelled everywhere** and is never chosen from someone's ratings. Doing that would need its own opt-in. No party or advertiser can pay for, place or target anything here.
- **Results wait for five raters**, as for claims. Signed-in people see them once they have rated the article.
- **Reading and rating.** Where the publisher allows it, the article opens in our reader with the questions in a bar above it. Otherwise it opens in a new tab and the questions are waiting when the reader comes back.
- Most publishers do not allow it. On 25 December 2026 one article from each of 62 publishers was tried: 25 loaded under the bar and 37 did not, The Conversation, ABC, SBS and Grattan among them. This is set by the publisher and enforced by the browser, so permission would also need a change on their side. The list is `frontend/src/lib/embeddable.ts`; add a publisher only after watching one of its pages load.
- **Not built:** finding articles automatically. Editors add each one *(Phase 3, with voice submission)*.

### Scatterplot (results view) **(build status: shipped)**

- X-axis: agreement · Y-axis: quality — **both axes must be labelled**
- Each dot is one rater, at the pair of answers they gave. People who gave the same pair gather around the same point. Nobody is moved at random, and nobody is left out
- The left half is red and the right half green, for disagree and agree; the dots are ink
- The graph is always square, and small: people read the shape, not the coordinates
- On a claim's page the answers run along the axes, "Do you agree?" beneath and "Is it well made?" up the side, each button level with its step of the graph. The chosen column and row are shaded, so choosing an answer shows where it puts you. Until results may be shown the graph is empty
- A claim's **tag** is the quadrant its raters lean towards: **Compelling** (more agree than disagree, more think it well made than not), **Steelman** (well made but more disagree, uniquely valuable for policy analysis), **Partisan** (agreed with but poorly made), **Weak** (neither). A 3 leans neither way, and an even split counts as yes
- A tag gains **Somewhat** when either lean is close, meaning 20 points or less between the two sides (60 to 40). Every tag explains itself on hover or focus. This replaces the earlier rule that saved "Compelling" for 75% agreement, and the label "Divided"
- The four names sit above and below a claim's own graph, clear of the dots
- Rater count appears exactly once per page, in the stats row beside the plot
- A miniature, cached version of the same plot appears on hover cards and rows without a live fetch

---

## Classification **(build status: tooltips shipped; derived evidence strength and type challenge are Phase 1/2)**

Every classification badge explains itself on hover, focus, or tap. Same copy wherever the badge appears — claim header, hover card, editor.

| Badge | Copy |
| --- | --- |
| Fact | A claim about what is the case. It can be checked against evidence, and evidence can settle it. |
| Opinion | A judgement about how to read the facts. Legitimate, but not the kind of claim evidence alone can settle. |
| Value | A claim about what matters or what is right. Rests on principles rather than evidence — disagreement here is not error. |
| Proposal | A claim about what should be done. Usually stands on facts and values underneath it, which can be argued separately. |
| Strong evidence | Supported by sources that directly substantiate the claim — research, official data, primary documents. |
| Moderate evidence | Supported, but indirectly or partially: reporting, secondary analysis, or evidence covering part of the claim. |
| Weak evidence | Sources are thin, contested, or only loosely connected to what the claim actually asserts. |
| No evidence | Nothing attached yet. Not a verdict on the claim — an invitation to supply what is missing. |

**Badges are tellable apart, self-explaining and navigable** *(shipped)*. The four claim types have four visual treatments, always with the word printed: Fact solid, Opinion dashed, Value double-ruled, Proposal **hatched**. The proposal treatment is a texture, not a hue, so it reads the same beside any topic colour and in both themes; the same hatch is used on the badge, the graph node and the filter swatch. Topics draw from seventeen pastel washes with darker inks. Every known topic has a fixed slot (energy amber, housing terracotta, transport ochre, local rose, and so on) so no two topics share a colour; unknown tags hash into the same slots. The tag name is always printed, so hue never carries meaning alone. Hovering or focusing any type or topic badge shows its definition and the hint "Click to see every claim with this label"; clicking opens `/type/<type>` or `/tag/<topic>`, a page with the definition, the count and every claim carrying it, with links to the other types or topics. Topic definitions are a copy table until the Phase 3 taxonomy makes them data.

**Evidence strength is derived, not declared** *(Phase 1)*. The badge copy already assumes this ("Nothing attached yet"), and the shipped build lets an editor set Strong on a claim with no evidence. From Phase 1: a claim with no evidence items is **No evidence**, regardless of the stored field. Phase 2 moves the rating onto the evidence item: each item carries a strength (strong / moderate / weak) set by the editor with a one-line reason, and the claim badge shows the strongest item. The claim-level field is then removed.

**Type is contestable** *(Phase 2)*. Whether something is a Fact or an Opinion is often the actual argument. Type is an ordinary editable field already; Phase 2 adds a one-click "Challenge this classification" affordance on the badge that opens the editor with the type field focused and a prefilled reason, so the challenge lands in revision history like any other edit and can be reverted.

---

## Editing **(build status: shipped, identity model incomplete — see Open Items)**

Editing happens in a **side panel** beside the live claim, never on a separate page; on a phone it fills the screen. Four tabs: Write / Evidence / Connections / History. Closing with unsaved writing asks first, and every save says whether it worked, failed or went to review.

- **Write** — claim, one-liner, body, context and history, where the disagreement sits (all prose fields in markdown, with a hint under the field), type, evidence strength, tags, and a required one-line "why this change?" Your name, the reason and the save button stay in view
- **Evidence** — attach and remove evidence items (type, citation, URL); attach and remove **voices** in a clearly separate block. Removing takes a second tap, because it cannot be undone
- **Connections** — the stated strength of each connection where this claim is used; shown only when there is one
- **History** — revision list with author, date and change summary; readable diff; revert without leaving the page
- Entry points: the edit affordance on any claim, and a one-time dismissible prompt after a low quality rating: *"You rated this claim as poorly constructed — want to help improve it?"*, linking directly to the edit view

**Structural changes do not require moderator approval.** Re-parenting a claim, or flipping it between supports and contradicts, is an ordinary edit: it publishes immediately, appears in history, and anyone can revert it. (The original spec left structural-move approval as for-vs-moderator TBD; this resolves it in favour of the open-edit model, backstopped by contested status below.)

Per-connection strength editing: the three strengths are choices with their definitions in view, each showing how many raters picked it, and the choice sets the connection's stated strength; a one-line reason is required; the change is recorded in history and anyone can revert it.

Debate titles, descriptions, and claim content are all community-editable, per the original Wikipedia-model principle. Any registered user can create new claims and submit new connections/evidence; new content goes live immediately, subject to the contested-status safety valve below.

### Revision semantics and vote validity **(Phase 2)**

A hundred people voted on the old wording. If the title changes meaning, their votes no longer mean what the page says they mean. From Phase 2 every revision is one of two kinds, chosen by the editor and visible in history:

- **Copyedit** — wording, typos, formatting, body prose, context, evidence, tags. The claim's meaning is unchanged. Votes carry over.
- **Substantive** — the title or the type changes in a way that alters what is being asserted. Votes cast before the revision are **archived**: they remain in the vote history (and in the aggregate record) tagged with the revision they were cast against, but the claim's live counts restart from zero and the stats row says so: "Reworded on 3 March; 84 earlier votes archived."

The editor defaults to Copyedit and asks the editor to confirm Substantive. A Substantive revision on a claim with more than 20 live votes also requires the "why this change" to be at least a sentence. Anyone can revert either kind; reverting a Substantive revision restores the archived votes. Abuse of the Copyedit label to change meaning without resetting votes is a flaggable act and counts toward contested status.

### Duplicates, merge and redirects **(Phase 3)**

Every argument-mapping platform drowns in near-identical claims. The Wikipedia model works because of merge and redirect, and this product has neither.

- **At creation**, as the user types a title, the editor searches existing claims and shows the closest matches with their type and rater count: "This may already exist." The user can connect to the existing claim instead of creating a new one. This is the single highest-leverage quality feature after search.
- **Merge** is an edit available to any registered user: it points every connection, vote and evidence item on claim B at claim A, records a Substantive revision on A with the merge reason, and leaves B as a **redirect** to A. Votes from B are archived (as above) rather than added to A, because they were cast on different wording. Merge is revertible from History for 30 days.
- **Redirects** keep every old slug resolving. A merged or re-slugged claim's old URL returns the new claim with a one-line note.
- Merge of a claim with more than 50 live votes, or in contested status, queues for moderator review rather than publishing immediately.

---

## Discussion **(Phase 3)**

The shipped contested-status copy says "reading, rating and commenting stay open", but no commenting feature exists anywhere. Wikipedia's talk page is where the argument about the article happens, and the editor's "why this change" field is not a substitute.

Phase 3 adds a **Discussion** tab to the side panel beside Write / Evidence / History. It is a flat, chronological thread per claim, for coordination about the claim: proposed rewordings, disputes about type or evidence, merge proposals. It is not a place to argue the claim itself; the claim's children are. Discussion posts carry the author's display name, are editable by their author for 15 minutes, and are moderator-deletable. They are not votes and do not affect any score. Until Phase 3 ships, the contested-status copy reads "reading and rating stay open".

---

## Contested status **(build status: entry logic shipped; no review/exit UI — see Open Items)**

A claim enters **contested** status when:

1. Three or more reverts by different users inside 24 hours
2. Flags from **five or more** distinct accounts inside seven days *(the shipped code uses these numbers; the earlier spec said "a handful")*
3. A moderator applies it directly, with a public reason

While contested, edits by non-moderators queue for review before publishing. Reading and rating stay open — only publishing waits. The status and its reason are shown publicly on the claim. It expires automatically **seven days** after entry; there are no permanent locks.

**Thresholds scale with participation** *(Phase 2)*. Five accounts can freeze any claim under the fixed rule, which is a brigading vector once registration is open. From Phase 2 the flag threshold is the greater of five and 5% of the claim's live rater count, capped at fifty, and the revert threshold is unchanged. Flags and reverts from accounts younger than 48 hours count at half weight toward the threshold.

Data model: `contestedAt`, `contestedReason`, `contestedUntil` on the claim; pending edits held as `ClaimRevision`/`ConnectionRevision` rows with a `pending` flag.

This is distinct from the separate, not-yet-designed **Argument Lock** concept (see Open Items) — contested status is an automatic, temporary, community-triggered pause; a lock would be a persistent, moderator-only action.

---

### Your values **(shipped)**

`/values` estimates what someone's ratings suggest they value, for that person alone:

- **The AI reads claims, not people.** It marked the claims where agreeing suggests a value, following the rules in `frontend/src/lib/valueLabels.ts`. Facts are never marked, and a value needs claims from at least two debates. No rating is sent to an AI service. A new claim counts only once someone adds its label.
- **The estimate is private.** It is worked out in the browser from the person's own ratings, uses no demographics and no other rater, and is not stored. `GET /my-votes` returns only the signed-in person's ratings.
- **It says how sure it is.** Each value shows a range, the ratings behind it, and no lean when it could go either way. It tests itself by hiding each rating and guessing it from the rest, and shows the score beside what guessing the most common answer would get.
- **It never shows a guess for a claim that hasn't been rated**, because that would sway the rating. It suggests which claims to rate next without saying what it expects.
- Signed-out readers and the read-only copy see a made-up example.

## Accounts and sign-in **(build status: shipped, sign-in providers built but none has credentials yet; identity not yet enforced server-side — see Open Items)**

Real accounts via **Better Auth** (Prisma-adapted, self-hosted) replace the original NextAuth-credentials-only plan and the anonymous-only model. Any combination of the methods below can be linked to one account.

**Methods**
- Email + password, with required email verification before the account is treated as verified
- Forgotten-password reset by email link
- App-based 2FA (TOTP: QR enrolment + backup codes), optional, enabled from account settings
- Passkeys (WebAuthn), any number per account, added from account settings
- OAuth2: Google, Microsoft, Apple, Facebook and Discord are built and appear, in a fixed order, only once their credentials are configured (see `docs/sign-in-providers.md`). On one computer, a marked test version stands in for each that has none. The email form comes first and the providers follow it, so turning one on does not move the form
- Account linking is enabled across all methods (email-password counts as a linkable method), so a person can add e.g. Google to an account they first created with a password. Signing in with a provider joins the account with the same email when both sides have confirmed that email. Otherwise the person links it from the account page
- Sign-up asks for name, email and password; the demographic fields sit folded under "About you (optional)", and the same fields are on the account page

**Demographic fields, collected at sign-up (all optional)** — supersedes the original "age range / region / political orientation" placeholder fields:
- Where they live, found from their address **in their own browser**. `GET /areas/:postcode` sends every street in a postcode; the street and house number are matched on the device and never reach the server. Someone can stop at the postcode, or choose their electorates by hand
- Kept from it: postcode, state, federal electorate, state electorate, upper house electorate (Victoria and Tasmania), council, ward, census area (the ABS's SA2), capital or rest of state, remoteness, and the edition of the boundaries. Wider ABS areas and area income or advantage can be looked up from the SA2, so they are not stored. Nothing smaller than an SA2 is kept
- Where fewer than 200 addresses share the same combination, the ward and census area are left out, and then the postcode
- Areas choose which content is relevant to someone. They are **not** a dimension of the published breakdowns
- The lookup file is `backend/data/areas.json.gz`, made by `backend/scripts/build-areas.py`. Rebuild it when electorates are redrawn
- Gender, age range, education level, relationship status — option sets chosen to align with how Newspoll/Essential and similar firms report cross-tabs, so this platform's aggregates read the same way
- On the account page only, so that sign-up stays short: work, household income (on the census's band edges), housing, children at home, born in Australia or not, English or another language at home
- Sensitive, on the account page only, each behind its own unticked consent box and refused by the API without it: 2025 federal vote, left-right position, religion, Aboriginal or Torres Strait Islander, union member. Unticking a box deletes the answer
- People choose what their details are used for: showing them content, site analysis, impartial research, commercial research, political party research. Everything starts off. The choice covers every detail, with exceptions for any one of them; everything found from an address is one detail. "Allow all five uses" is a button, never a default. It doesn't cover the sensitive answers, which stay off until allowed one by one or with their own button
- The research uses mean being counted in group results for that audience. Individual answers and ratings are never handed over, whatever someone allows
- Every use of a detail must check `allowsUse` in `backend/src/lib/dataUses.ts`, and the 20-person minimum counts only people who allow that use. Site analysis (the published breakdowns) does. The other four have nothing built yet
- The account page lists every detail with what it's used for and the "integrations and parties authorised to access your individual data". That says "Us and our service providers", plus the sign-in provider (such as Google) beside name and email if they have used one. A tickbox never changes it: parties and advertisers never receive identifiable data. The words link to the privacy policy once it is published
- **Before any research report is built:** each use has its own pool of people, so two results for the same group can differ by one person and give away their answer. One rule must cover every use, such as publishing a group only where the pools are the same or differ by at least 20 people

**Privacy rule — aggregate-only cross-tabs**, fulfilling the original "never presented at the individual level" principle:
- Individual votes are never joined to a person's demographic profile in any API response
- Demographic breakdowns are served only as per-value aggregates (`GET /claims/:id/demographics/:dimension`), and any group smaller than a minimum size (20 raters) is dropped from the response entirely rather than shown with a small, potentially re-identifying count — the same small-cell suppression pollsters use
- A claim's overall result is public, so the people left out of a breakdown could be worked out by subtraction. If they number fewer than 20, the smallest group shown is left out as well
- This is enforced at the query layer (`claimVoteDemographicBreakdown`), not just as a UI convention
- The same suppression applies to the vote-history and persuasion aggregates introduced above

**What the numbers are and are not** *(Phase 1, copy)*. Respondents are self-selected, unweighted and unverified. The aggregates describe the people who chose to rate a claim here; they are not a poll of the population and the product never calls them one. A short, permanent note beneath every demographic breakdown says so, and the "supplement polling" ambition is expressed in the project's own description, not on claim pages. With roughly a hundred raters per claim and five demographic dimensions, suppression means most breakdowns will not display at all for a long time; that is correct behaviour, not a bug.

A published privacy policy covering this (what's collected, aggregate-only use, retention, right to deletion) is still required before any real user signs up — see Open Items.

---

## Access model and roles

*(build status: not yet implemented — every account today has identical access; roles are Phase 3)*

| Role | Access |
| --- | --- |
| **Public (unauthenticated)** | Read claims and their connections, results — no voting, editing, or flagging |
| **Registered user** | Vote (both signals, updatable), create claims/connections, edit content, flag content, attach evidence, use tags and search, merge |
| **Contributor** *(Phase 4)* | All of the above + lightweight moderation |
| **Moderator/Admin** | Full moderation: delete, ban, revert, manage invites and tag taxonomy, apply/lift contested status, review the pending-edit and merge queues, delete discussion posts |

**Launch access model** *(decision: Phase 1)*. The original spec called for invite-only registration at MVP, widening to open registration in Phase 4. The shipped sign-up flow is open registration with no invite gate. **Decision: launch invite-only.** The content-quality features that make open registration safe (duplicate detection, merge, discussion, moderator queue) are Phase 3, and the first cohort of users will shape the authoring norms for everyone after them. Phase 1 adds an invite-code table and a gate on sign-up; open registration is re-evaluated at the end of Phase 3.

---

## Data Models

Current schema (`backend/prisma/schema.prisma`), renamed from the original Contention/Argument language to match the shipped one-object-type model. Phase-tagged items are additions.

### Claim (formerly Contention + Argument, now unified)
- Slug, title, one-liner, body
- Type: fact / opinion / value / proposal
- Evidence strength: none / weak / moderate / strong *(derived from evidence items from Phase 1; field removed in Phase 2)*
- Tags (string array; original spec's separate `Tag` model with admin-managed taxonomy is not yet built — Phase 3)
- Context block: background prose + dated timeline
- `place` (WORLD, AUSTRALIA, each state and territory, UNITED_STATES)
- For a debate: `stage`, `stageNote`, `reviewOn`
- For a version of a proposal: `wayOfId`, `proposedById` (a Group), `proposedOn`, `target`, `proposalStatus`
- Contested fields: `contestedAt`, `contestedReason`, `contestedUntil`
- Revision history, votes, reverts, flags
- Connections in both directions (`usedIn` / `arguedBy`)
- *(Phase 3)* `redirectToId` — set when a claim has been merged into another; the slug resolves to the target
- *(Phase 4)* `questionId` — optional link to a shared question for sibling proposals

### Connection (formerly ArgumentSupport)
- `fromClaimId`, `toClaimId`, `relation` (supports/contradicts), `statedStrength` (tangential/relevant/decisive), `statedReason`
- `contentiousAsOf` (date, editor-set; one or two per parent; review-due after 90 days)
- Community strength votes, challenges, revision history

### Group
- `slug`, `name`, `kind`, `place`, `about`, `color?` (parties only), `url?`, `branchOfId?`

### ClaimPosition
- `claimId`, `groupId`, `stance`, `summary`, `asOf?`, `sourceTitle`, `url`

### ConnectionChallenge
- `connectionId`, `voterId`, `kind` (NOT_RELEVANT / WRONG_DIRECTION); one per (connection, voter), replaceable

### Voice
- `claimId`, `title`, `outlet`, `author?`, `url`, `kind`, `stance` (SUPPORTS / CONTRADICTS / MIXED), `publishedOn?`, `adds?`, `isNew`, `groupId?`
- Never joined to evidence strength

### VoiceVote
- `agree`, `wellConstructed`, `newArgument?`; one per (voice, voter). Same signals as `ClaimVote`, but yes or no; subject to the same Phase 2 changes (Unsure, history)

### ClaimVote
- `agree` (1 to 5), `wellConstructed` (1 to 5), *each nullable from Phase 2 if Unsure is kept*
- One per (claim, voter)
- *(Phase 2)* `revisionId` — the claim revision the vote was cast against; votes whose revision predates the latest Substantive revision are archived

### ClaimVoteEvent *(Phase 2)*
- `claimId`, `voterId`, `revisionId`, previous and new values for both signals, `createdAt`
- Append-only; aggregate-only in every API

### PersuasionVote *(Phase 4)*
- `claimId`, `connectionId`, `voterId`; one per (claim, voter), updatable

### EvidenceItem
- Type, citation, URL, linked claim. Evidence-type taxonomy (academic research, official data, official report, legal text, think tank/NGO, journalism, fact-check, poll or survey, video, primary source, personal/blog) carries over unchanged from the original spec and is used verbatim by the seed.
- *(Phase 2)* `strength` (strong / moderate / weak) and `strengthReason`

### ClaimRevision / ConnectionRevision (formerly EditHistory)
- Author, summary, snapshot, `pending` flag, timestamp
- *(Phase 2)* `kind` (copyedit / substantive) on `ClaimRevision`

### ClaimRevert / ClaimFlag
- Feed the contested-status auto-trigger logic

### DiscussionPost *(Phase 3)*
- `claimId`, `authorId`, body, `createdAt`, `editedAt`, `deletedAt`

### User / Session / Account / Verification / TwoFactor / Passkey
- Better Auth's standard tables plus the demographic fields listed under Accounts, above
- *(Phase 3)* `role` (user / moderator / admin)

### Invite *(Phase 1)*
- Code, `createdBy`, `usedBy`, `expiresAt`

### Postcode
- No longer used. Kept until local databases can drop it without a reset

**Not yet modelled:** a `Tag` entity with admin-managed taxonomy (Phase 3); a `Question` entity for sibling proposals (Phase 4).

---

## Tech Stack **(build status: current, differs from original plan)**

| Layer | Original plan | Shipped |
| --- | --- | --- |
| Frontend framework | Next.js (CRA initially prototyped) | Next.js 16, App Router, Turbopack |
| Backend | Next.js API routes | Standalone Express 5 API |
| Database | SQLite → Postgres for production | Postgres from the start (`npm run local` starts one) |
| ORM | Prisma | Prisma (`prisma-client` TS generator) |
| Auth | NextAuth.js, credentials only | Better Auth — email/password, OAuth, TOTP, passkeys |
| Realtime | Pusher | Not implemented (not currently required) |
| Styling | Tailwind CSS | CSS Modules + design-token CSS custom properties |
| i18n | `next-intl`, all strings externalised from day one | Not implemented — Phase 4 |
| Deployment | Vercel | Live app: not yet decided (split frontend/backend changes the deployment shape Vercel alone assumed). Phase 0 review copy: a **read-only static snapshot on GitHub Pages** (see below) |

### Read-only snapshot on GitHub Pages **(shipped)**

GitHub Pages serves static files only, so the live app cannot run there. What runs there is a snapshot: the front end built with `NEXT_PUBLIC_STATIC_EXPORT=1` and `NEXT_PUBLIC_BASE_PATH=/argument-atlas`, reading its data from JSON files under `frontend/public/data` instead of the API. Every page is browsable at the same URLs; a banner states the snapshot date; voting, challenging and editing are accepted by the UI and quietly do nothing; sign-in is replaced by a READ-ONLY mark.

- `npm run snapshot` in `backend/` (with `SNAPSHOT_API` pointing at a running API) rewrites the data files in the same shapes the pages consume. The files are committed, so the Pages build needs no database.
- `.github/workflows/pages.yml` builds and deploys on every push to `main` or the prototype branch that touches `frontend/`, and on demand. The site is at https://tristandlawrence.github.io/argument-atlas/.
- Server components read the snapshot through `lib/data.server.ts`; browser code reads it through the same `lib/api.ts` functions, which switch to the static files in snapshot mode. Pages that depended on URL parameters on the server (`/claims`, `/graph`) now read them on the client so they can be exported.
- Refreshing the review copy is: load the seed, run the snapshot, commit, push. Until stale marking ships this happens with each research pass.

This is for reviewers in Phase 0. It is not a hosting plan for the live app, which needs the API and a database; that decision stays open under Tech Stack.

---

## Non-Functional Requirements

- **Performance:** Fast page loads; scatterplot data precomputed and cached on claim/connection records, not fetched live.
- **Accessibility:** WCAG compliant, keyboard navigable; colour coding always supplemented with text labels (not colour-only encoding). Hover-card interactions must also work on keyboard focus and touch.
- **Mobile:** Reading, voting, creating claims, submitting evidence, and tagging all supported on mobile. Complex editing (version comparison, revert, structural moves, merge) is designed for desktop but not blocked on mobile.
- **Internationalisation:** All UI strings externalised into translation files via `next-intl` — **not yet done** (Phase 4). English only at launch either way.
- **Security:** Input sanitisation, rate limiting, secure auth, no individual-level demographic exposure. **Currently a gap**: mutating API endpoints trust client-supplied identity (`x-voter-id` header, freeform `authorName`) rather than the authenticated session; there is no rate limiting or moderator-only gating on any endpoint yet. All Phase 1.
- **Privacy:** GDPR/Australian-Privacy-Act-aware data handling; privacy policy published before real users are onboarded — **not yet drafted** (Phase 1).
- **Homepage ordering** *(delivered early, see Homepage)*: debates first, ordered by rater count, with filters on every classification; search proper is Phase 3.

---

## Out of scope

### Permanently out of scope
- Mobile native apps
- Individual-level demographic data presentation (always anonymised and aggregate)
- "Debunked" designation — claim quality is determined by community votes, not moderator labels
- Any exposure of one person's vote history, persuasion data or estimated values to anyone but that person

### Deferred to a later phase
- Contributor role (lightweight moderation tier below full moderator/admin)
- User contribution history pages
- Social network integrations, showing what a user's network thinks vs. general public
- Ingesting external polling data for comparison
- Argument-vs-sibling comparison view (Phase 4, with question roots)
- Third-party API
- Watchlists and notifications (the maintenance loop that keeps improvable objects improved; revisit after Phase 3 once there are enough editors to need it)

---

## Roadmap

The phases are ordered by a single rule: **learn from a prototype first, then get the data model right before it holds real data, then make contribution safe, then extract insight.** Anything that changes what a stored vote or revision *means* is in Phase 2, because retrofitting meaning onto existing rows is far more expensive than adding a column now. Growth features wait until the model can bear them. Analytics wait until there is something to analyse.

### Phase 0 — Prototype *(now; local only)*

The site runs on a developer's machine with the new seed, for the project owner and a handful of invited reviewers to look at and react to. It exists to test the model and the page design, not to collect data.

- Local hosting only. No public URL, no real users, no sign-ups beyond what is needed to exercise the UI.
- The new seed loaded (done), with sparse demo votes so the plot, score bars and hover cards have something to show.
- First review feedback applied (done): markdown prose, crux marker, nuclear and gas restructured around their cruxes, voices with plot rings, connection challenges, restated claim in the rating box, compact title bar, column hints and hover-card calls to action.
- Research pass (done): every root checked against the public record; gas, negative gearing and approvals reframed around where the argument now sits; voices replaced with dated, linked pieces; context links added.
- Second review applied (done): dated contentious mark, coverage rubric and environment-law restructure, differentiated and navigable badges with classification pages, click-through rows, export-tax split.
- Graph view prototype and header controls moved to the top-right (done).
- Homepage browser with topic, type, evidence, quadrant and status filters (done); split into a front door with recommended slices and a `/claims` browser with cards and table views (done); proposal texture and per-topic palette (done).
- Read-only snapshot published to GitHub Pages for reviewers (done).
- About page (public statement of principles, who this is for) and About this prototype page (where we are, what we are asking, help wanted) published on the snapshot; GitHub Discussions opened for feedback (done).
- One command runs the full version locally, with a saved database, accounts, rating and editing, and can open it to a phone on the same Wi-Fi (done; see README).
- Engagement plan written from what the feedback round tells us (after this round).
- No privacy policy, no request validation, no rate limiting, no invite gate. None of these matters while the only data is seed data on one laptop. They are all Phase 1 and they all block anyone else signing up.
- Feedback gathered on: whether the claim graph reads clearly; whether the crux-as-claim pattern helps or confuses; whether the two voting signals and connection strength are understood without explanation; what the hover card gets wrong; what is missing from the claim page.
- Exit: a written list of what the prototype got wrong, folded into Phase 1 and Phase 2 before either starts.

### Phase 1 — Safe to invite anyone *(before any real user signs up)*

Prerequisites. None of these is optional and none depends on another. **This phase is to be broken into smaller, separately shippable pieces before it starts**, informed by the Phase 0 feedback; the list below is the scope, not the plan.

- Server-side identity: votes, edits, flags and reverts attributed to the authenticated session, never to a client-supplied id or name.
- Request validation at the API boundary (zod or equivalent); malformed input returns 400, not 500.
- Rate limiting on vote, flag, revert, create and sign-up endpoints.
- Invite-only registration: `Invite` table and sign-up gate (decision recorded under Access model).
- Privacy policy drafted and published; the "what the numbers are and are not" note beneath every breakdown.
- Evidence strength derived: no evidence items means No evidence, enforced at the API.
- `seed:check` runs in CI.
- Contested-status copy corrected to "reading and rating stay open".
- Markdown widened to CommonMark with sanitisation; the Phase 0 subset renderer retired.
- Content pass: specific article URLs for every seeded voice; orientation links in every claim's context; voices on every crux claim.

### Phase 2 — The model means what it says *(first cohort, invite-only)*

Changes to what votes and revisions mean. Each is small; together they are the difference between a dataset and a pile of booleans.

- Unsure as a third option on both signals.
- Signal wording by claim type.
- `ClaimVoteEvent` log and the "changed their mind" count.
- Revision kinds (copyedit / substantive) and vote archiving on substantive change.
- Evidence strength on the item, with reason; claim-level field retired.
- "Challenge this classification" affordance on the type badge.
- Column ordering rule (the homepage rule shipped early as a prototype).
- Score visibility: numbers hidden until the viewer has voted.
- Contested thresholds scaled to rater count; half-weight for new accounts.
- Moderator `role` on `User` and a minimal pending-edit review page (needed to exit contested status at all).
- Challenge thresholds: a connection whose challenges exceed a set share of its strength votes is flagged on the row, the edit panel prompts a re-parent or flip, and challenges count toward contested status.
- Stale marking (moved up from Phase 4): an optional "as of" date on any claim, a visible "this may have been overtaken" note once it passes, and a retired state that keeps history but leaves the live columns.
- Contentious candidates: connections with split strength votes, rising challenges or high vote-change rates surfaced to editors beside the dated mark; an editors' review list of marks older than 90 days. The "turns on" threshold on cards moves from a rater count to this signal.
- An edit screen for stages, versions and positions, and an editors' list of debates whose check is due. The model shipped on 25 December 2026.
- Unsure and vote history applied to voice votes as well as claim votes.

### Phase 3 — Contribution at scale *(open the gate, or decide not to)*

The features that make it safe for many people to add content, in the order they compound.

- Search over titles, body and tags.
- Duplicate detection at creation ("This may already exist").
- Merge and redirects.
- Discussion tab.
- Tag taxonomy with admin management.
- Full moderator tooling: queues for pending edits and large merges, apply/lift contested, delete and ban.
- Nullable context fields and a hidden empty context section, if hand-written context is not keeping up.
- **Insert a parent** as a single structural edit: pick siblings, write the claim they are sub-points of, and move them under it in one revision.
- Voice submission form, duplicate-URL detection and a moderator queue for voices.
- Challenge counts and contentious status as inputs to column ordering.
- Lens tag on connections (mechanism, effects, magnitude, governance, alternatives, values) with a reader-side filter, driven by the coverage rubric.
- Graph view: drag to pin, paths between two claims, colour by quadrant; a force library and off-thread layout once the atlas outgrows the in-page simulation.
- Re-evaluate open registration.

### Phase 4 — Insight *(enough data to learn from)*

- Persuasion signal: "Which of these did the most work for you?"
- Mind-change analytics by claim and by connection, aggregate-only.
- Question roots and the sibling comparison view, rendering the versions of a generic proposal as a comparison table.
- Demographic breakdown presentation beyond the raw endpoint.
- Compact view, i18n scaffolding, Contributor role.
- Argument Lock design, if contested status has proven insufficient.

### Deliberately not scheduled

- Watchlists and notifications: wait for evidence that editors need them.
- Social play mode (Ryan's "Jackbox party" idea): a contribution mechanism for groups in a room; see The experiment.
- External polling ingestion, social integrations, third-party API: wait for the data to be worth comparing.

---

## Open Items

Each item names its phase; the Roadmap above is the sequence.

- **Server-side identity enforcement** *(Phase 1)*. Voting (`x-voter-id`) and editing (`authorName`) both trust client-supplied values instead of the authenticated session. Currently anyone can vote or edit as any identity.
- **Request validation** *(Phase 1)*. No schema validation at the API boundary; malformed enum values currently 500 instead of 400.
- **Rate limiting** *(Phase 1)*. None exists on vote/flag/revert/sign-up endpoints.
- **Invite gate** *(Phase 1)*. Decision recorded: invite-only at launch.
- **Privacy policy** *(Phase 1)*. Must be drafted and published before real users sign up, given demographic + political-opinion data collection.
- **Derived evidence strength** *(Phase 1 at claim level, Phase 2 at item level)*.
- **Moderator role and pending-edit review** *(Phase 2 minimal, Phase 3 full)*. Contested status assumes "a moderator applies it directly," but there is no `role` field or moderator concept yet, and no UI to review the `pending` queue a contested claim accumulates.
- **Unsure, vote history, revision kinds, ordering, score visibility, scaled thresholds** *(Phase 2)*. Specified above.
- **Search** *(Phase 3)*. Claim titles/content/tags — in the original MVP scope, not yet built.
- **Duplicates, merge, redirects** *(Phase 3)*. Specified above.
- **Discussion** *(Phase 3)*. Specified above.
- **Tag taxonomy** *(Phase 3)*. Admin-managed `Tag` model with search, vs. the current free-string tags array.
- **Persuasion signal, question roots** *(Phase 4)*. Specified above.
- **Argument Lock** *(Phase 4, design only)* — a moderator-only persistent lock on a single claim: scope (edits/votes/both), duration, public visibility of reason, escalation path from a flag.
- **Compact view** *(Phase 4)* — specified, not built.
- **i18n scaffolding** (`next-intl`) *(Phase 4)* — specified, not built.
- **v7 hover-card changes agreed but not yet drawn** *(Phase 2, design)*: move the claim's own supporting/contradicting list and the CTA into band 1 of the hover card; rewrite relationship headings so the referenced claim is named inline rather than implied by column position.
- **Plain-language mechanism** (glossary terms, or a required plain-English summary per claim) — deferred, not dropped.
- **Sentiment fields** — legacy `sentimentScore`/`sentimentLabel` from the pre-unification schema; confirmed removed in the current schema, no action needed.
- **Full markdown and sanitisation** *(Phase 1)*. The Phase 0 renderer is a safe subset; CommonMark with a sanitiser replaces it.
- **Voice and link curation pass** *(Phase 1, content)*. Seeded voice URLs are organisation pages; replace with specific pieces. Add orientation links across all claims.
- **Challenge thresholds** *(Phase 2)*. Specified under the hover card.
- **Stale marking** *(Phase 2)*. Specified under Debate lifecycle.
- **Insert a parent, voice submission queue** *(Phase 3)*. Specified under Debate lifecycle and Voices.
- **README** still refers to a `code/` directory and the original tech stack; update to `backend/` and `frontend/` *(Phase 1, trivial)*.

---

Last updated: 25 December 2026.
