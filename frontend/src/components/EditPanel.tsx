"use client";

import { useEffect, useRef, useState } from "react";
import { Field } from "./Field";
import { addEvidence, addVoice, patchClaim, patchConnection, removeEvidence, removeVoice, revertRevision } from "@/lib/api";
import { STRENGTH_DEFINITIONS, VOICE_KIND_LABEL } from "@/lib/copy";
import { PLACE_LABEL, PLACES } from "@/lib/places";
import { IS_STATIC } from "@/lib/static";
import type { ClaimDetail, ConnectionStrength, VoiceStance } from "@/lib/types";
import styles from "./EditPanel.module.css";

type Tab = "write" | "evidence" | "connections" | "history";
type TabProps = { claim: ClaimDetail; onMutated: () => void };
type Named = { authorName: string; onAuthorName: (name: string) => void };

const TAB_LABEL: Record<Tab, string> = { write: "Write", evidence: "Evidence", connections: "Connections", history: "History" };

const draftOf = (claim: ClaimDetail) => ({
  title: claim.title,
  oneLiner: claim.oneLiner,
  body: claim.body,
  contextBackground: claim.contextBackground,
  contextDisagreement: claim.contextDisagreement,
  type: claim.type,
  evidenceStrength: claim.evidenceStrength,
  tags: claim.tags.join(", "),
  place: claim.place,
});
type Draft = ReturnType<typeof draftOf>;

export function EditPanel({ claim, onClose, onMutated }: TabProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<Tab>("write");
  const [authorName, setAuthorName] = useState("");
  // The words being written live here, so moving between tabs or closing by accident can't lose them.
  const [saved, setSaved] = useState<Draft>(() => draftOf(claim));
  const [draft, setDraft] = useState<Draft>(saved);
  const [leaving, setLeaving] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function requestClose() {
    if (dirty) setLeaving(true);
    else onClose();
  }

  const named = { authorName, onAuthorName: setAuthorName };
  const tabs = (Object.keys(TAB_LABEL) as Tab[]).filter((t) => t !== "connections" || claim.usedIn.length > 0);

  return (
    <dialog
      ref={dialogRef}
      className={styles.panel}
      aria-label="Edit claim"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      <div className={styles.inner}>
        <header className={styles.header}>
          <h2 className={styles.title}>Edit claim</h2>
          <button type="button" className={styles.button} onClick={requestClose}>
            Close
          </button>
        </header>
        <div className={styles.tabs}>
          {tabs.map((t) => (
            <button key={t} type="button" className={styles.tab} aria-pressed={tab === t} onClick={() => setTab(t)}>
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
        {leaving && (
          <div className={styles.leaving} role="alert">
            <span>You have changes that aren’t saved.</span>
            <button type="button" className={styles.button} onClick={() => setLeaving(false)}>
              Keep editing
            </button>
            <button type="button" className={styles.dangerButton} onClick={onClose}>
              Discard changes
            </button>
          </div>
        )}
        {IS_STATIC && <p className={styles.note}>This is a read-only copy. You can look around, but nothing here can be saved.</p>}
        {tab === "write" && (
          <WriteTab claim={claim} draft={draft} onDraft={setDraft} dirty={dirty} onSaved={() => setSaved(draft)} onMutated={onMutated} {...named} />
        )}
        {tab === "evidence" && <EvidenceTab claim={claim} onMutated={onMutated} />}
        {tab === "connections" && (
          <div className={styles.content}>
            <p className={styles.intro}>How much this claim matters to each argument it is used in.</p>
            {claim.usedIn.map((row) => (
              <ConnectionEditor key={row.connectionId} row={row} onMutated={onMutated} {...named} />
            ))}
          </div>
        )}
        {tab === "history" && <HistoryTab claim={claim} onMutated={onMutated} {...named} />}
      </div>
    </dialog>
  );
}

type Outcome = { ok: boolean; text: string } | null;

/** Runs a save and says how it went. A contested claim holds edits for review, and the reader needs to know that. */
function useSave() {
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);
  async function run(action: () => Promise<unknown>, done = "Saved."): Promise<boolean> {
    setSaving(true);
    setOutcome(null);
    try {
      const result = (await action()) as { pending?: boolean } | undefined;
      setOutcome({ ok: true, text: result?.pending ? "Sent for review. It will show once an editor approves it." : done });
      return true;
    } catch (e) {
      setOutcome({ ok: false, text: `That didn’t save: ${e instanceof Error ? e.message : "unknown error"}` });
      return false;
    } finally {
      setSaving(false);
    }
  }
  return { saving, outcome, run };
}

function Result({ outcome }: { outcome: Outcome }) {
  return outcome ? (
    <p className={outcome.ok ? styles.ok : styles.error} role={outcome.ok ? "status" : "alert"}>
      {outcome.text}
    </p>
  ) : null;
}

function NameField({ authorName, onAuthorName }: Named) {
  return (
    <Field label="Your name">
      {(props) => <input {...props} autoComplete="name" value={authorName} onChange={(e) => onAuthorName(e.target.value)} />}
    </Field>
  );
}

/** Removing can't be undone, so it takes a second tap. */
function RemoveButton({ onRemove }: { onRemove: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <button
      type="button"
      className={styles.dangerButton}
      disabled={IS_STATIC}
      onBlur={() => setAsking(false)}
      onClick={() => (asking ? onRemove() : setAsking(true))}
    >
      {asking ? "Really remove?" : "Remove"}
    </button>
  );
}

function WriteTab({
  claim,
  draft,
  onDraft,
  dirty,
  onSaved,
  onMutated,
  ...named
}: TabProps & Named & { draft: Draft; onDraft: (draft: Draft) => void; dirty: boolean; onSaved: () => void }) {
  const [summary, setSummary] = useState("");
  const { saving, outcome, run } = useSave();
  const set = (patch: Partial<Draft>) => onDraft({ ...draft, ...patch });
  const missing = !dirty ? "Nothing changed yet." : !named.authorName || !summary ? "Add your name and a reason to save." : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const tags = draft.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (await run(() => patchClaim(claim.id, { ...draft, tags }, named.authorName, summary))) {
      setSummary("");
      onSaved();
      onMutated();
    }
  }

  return (
    <form className={styles.form} onSubmit={save}>
      <div className={styles.content}>
        <Field label="Claim">
          {(props) => (
            <textarea
              {...props}
              className={`${props.className} ${styles.claim}`}
              rows={2}
              value={draft.title}
              onChange={(e) => set({ title: e.target.value })}
              required
            />
          )}
        </Field>
        <Field label="In one line">
          {(props) => (
            <textarea
              {...props}
              className={`${props.className} ${styles.short}`}
              rows={2}
              value={draft.oneLiner}
              onChange={(e) => set({ oneLiner: e.target.value })}
            />
          )}
        </Field>
        <Field
          label="The argument"
          hint="Markdown works here and in the two boxes below: [links](https://…), **bold**, *italic*, bullets and ## headings."
        >
          {(props) => <textarea {...props} rows={6} value={draft.body} onChange={(e) => set({ body: e.target.value })} />}
        </Field>
        <Field label="Context and history" hint="Link to Wikipedia or an explainer here. Sources that back up a fact go under Evidence.">
          {(props) => <textarea {...props} rows={5} value={draft.contextBackground} onChange={(e) => set({ contextBackground: e.target.value })} />}
        </Field>
        <Field label="Where the disagreement sits">
          {(props) => (
            <textarea {...props} rows={4} value={draft.contextDisagreement} onChange={(e) => set({ contextDisagreement: e.target.value })} />
          )}
        </Field>
        <div className={styles.pair}>
          <Field label="Type">
            {(props) => (
              <select {...props} value={draft.type} onChange={(e) => set({ type: e.target.value as Draft["type"] })}>
                <option value="FACT">Fact</option>
                <option value="OPINION">Opinion</option>
                <option value="VALUE">Value</option>
                <option value="PROPOSAL">Proposal</option>
              </select>
            )}
          </Field>
          <Field label="Evidence">
            {(props) => (
              <select
                {...props}
                value={draft.evidenceStrength}
                onChange={(e) => set({ evidenceStrength: e.target.value as Draft["evidenceStrength"] })}
              >
                <option value="NONE">No evidence</option>
                <option value="WEAK">Weak</option>
                <option value="MODERATE">Moderate</option>
                <option value="STRONG">Strong</option>
              </select>
            )}
          </Field>
        </div>
        <Field label="Place" hint="Where the claim is about, and not who is arguing about it.">
          {(props) => (
            <select {...props} value={draft.place} onChange={(e) => set({ place: e.target.value as Draft["place"] })}>
              {PLACES.map((p) => (
                <option key={p} value={p}>
                  {PLACE_LABEL[p]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Topics" hint="Separate them with commas. Put the main one first.">
          {(props) => <input {...props} value={draft.tags} onChange={(e) => set({ tags: e.target.value })} />}
        </Field>
      </div>
      <footer className={styles.saveBar}>
        <div className={styles.pair}>
          <NameField {...named} />
          <Field label="Why this change?">{(props) => <input {...props} value={summary} onChange={(e) => setSummary(e.target.value)} />}</Field>
        </div>
        <div className={styles.saveRow}>
          <button type="submit" className={styles.saveButton} disabled={IS_STATIC || saving || missing !== null}>
            {saving ? "Saving…" : "Save change"}
          </button>
          {outcome && !(outcome.ok && dirty) ? <Result outcome={outcome} /> : missing && !IS_STATIC && <span className={styles.hint}>{missing}</span>}
        </div>
      </footer>
    </form>
  );
}

function EvidenceTab({ claim, onMutated }: TabProps) {
  const [type, setType] = useState("Reporting");
  const [citation, setCitation] = useState("");
  const [url, setUrl] = useState("");
  const { saving, outcome, run } = useSave();

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => addEvidence(claim.id, type, citation, url || undefined), "Evidence added.")) {
      setCitation("");
      setUrl("");
      onMutated();
    }
  }

  return (
    <div className={styles.content}>
      <h3 className={styles.sectionTitle}>Evidence</h3>
      {claim.evidenceItems.length === 0 && <p className={styles.hint}>None yet.</p>}
      {claim.evidenceItems.map((item) => (
        <div className={styles.item} key={item.id}>
          <span>
            <strong>{item.type}:</strong> {item.citation}
          </span>
          <RemoveButton
            onRemove={async () => {
              if (await run(() => removeEvidence(claim.id, item.id), "Evidence removed.")) onMutated();
            }}
          />
        </div>
      ))}
      <form className={styles.addForm} onSubmit={add}>
        <h4 className={styles.addTitle}>Add evidence</h4>
        <Field label="Kind of source">{(props) => <input {...props} value={type} onChange={(e) => setType(e.target.value)} required />}</Field>
        <Field label="Citation">
          {(props) => (
            <textarea
              {...props}
              className={`${props.className} ${styles.short}`}
              rows={2}
              value={citation}
              onChange={(e) => setCitation(e.target.value)}
              required
            />
          )}
        </Field>
        <Field label="Link (optional)">
          {(props) => <input {...props} type="url" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />}
        </Field>
        <button type="submit" className={styles.saveButton} disabled={IS_STATIC || saving || !citation || !type}>
          Add evidence
        </button>
        <Result outcome={outcome} />
      </form>
      <VoicesEditor claim={claim} onMutated={onMutated} />
    </div>
  );
}

const NO_VOICE = { title: "", outlet: "", author: "", url: "", kind: "op-ed", stance: "SUPPORTS" as VoiceStance, publishedOn: "", adds: "", isNew: false };

// Voices: public pieces that make the argument. Kept apart from evidence so
// an op-ed never raises the evidence badge.
function VoicesEditor({ claim, onMutated }: TabProps) {
  const [voice, setVoice] = useState(NO_VOICE);
  const { saving, outcome, run } = useSave();
  const set = (patch: Partial<typeof NO_VOICE>) => setVoice({ ...voice, ...patch });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (await run(() => addVoice(claim.id, voice), "Voice added.")) {
      setVoice(NO_VOICE);
      onMutated();
    }
  }

  return (
    <>
      <h3 className={`${styles.sectionTitle} ${styles.nextSection}`}>Voices: who argues this in public</h3>
      <p className={styles.hint}>Op-eds, explainers, news reports, speeches and blogs. They are not evidence and never change the evidence rating. Choose “Party material” for anything from a party, a minister or a candidate.</p>
      {claim.voices.map((v) => (
        <div className={styles.item} key={v.id}>
          <span>
            <strong>{v.stance === "SUPPORTS" ? "For" : v.stance === "CONTRADICTS" ? "Against" : "Mixed"}:</strong> {v.title} ({v.outlet}
            {v.author ? `, ${v.author}` : ""})
          </span>
          <RemoveButton
            onRemove={async () => {
              if (await run(() => removeVoice(claim.id, v.id), "Voice removed.")) onMutated();
            }}
          />
        </div>
      ))}
      <form className={styles.addForm} onSubmit={add}>
        <h4 className={styles.addTitle}>Add a voice</h4>
        <Field label="Title">{(props) => <input {...props} value={voice.title} onChange={(e) => set({ title: e.target.value })} required />}</Field>
        <Field label="Link">
          {(props) => (
            <input
              {...props}
              type="url"
              pattern="https?://.+"
              placeholder="https://"
              value={voice.url}
              onChange={(e) => set({ url: e.target.value })}
              required
            />
          )}
        </Field>
        <div className={styles.pair}>
          <Field label="Outlet">
            {(props) => <input {...props} value={voice.outlet} onChange={(e) => set({ outlet: e.target.value })} required />}
          </Field>
          <Field label="Author (optional)">
            {(props) => <input {...props} value={voice.author} onChange={(e) => set({ author: e.target.value })} />}
          </Field>
          <Field label="Kind">
            {(props) => (
              <select {...props} value={voice.kind} onChange={(e) => set({ kind: e.target.value })}>
                {Object.entries(VOICE_KIND_LABEL).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Argues">
            {(props) => (
              <select {...props} value={voice.stance} onChange={(e) => set({ stance: e.target.value as VoiceStance })}>
                <option value="SUPPORTS">For this claim</option>
                <option value="CONTRADICTS">Against this claim</option>
                <option value="MIXED">Both ways</option>
              </select>
            )}
          </Field>
        </div>
        <Field label="Date published (optional)" hint="Leave it out if the page gives no date.">
          {(props) => <input {...props} type="date" value={voice.publishedOn} onChange={(e) => set({ publishedOn: e.target.value })} />}
        </Field>
        <Field label="What it adds (optional)" hint="One plain sentence on what the piece argues or reports. Say what it says, and not whether you agree.">
          {(props) => <input {...props} value={voice.adds} onChange={(e) => set({ adds: e.target.value })} />}
        </Field>
        <label className={styles.check}>
          <input type="checkbox" checked={voice.isNew} disabled={!voice.adds} onChange={(e) => set({ isNew: e.target.checked })} />
          This debate did not already have that argument
        </label>
        <button type="submit" className={styles.saveButton} disabled={IS_STATIC || saving || !voice.title || !voice.outlet || !voice.url}>
          Add voice
        </button>
        <Result outcome={outcome} />
      </form>
    </>
  );
}

function ConnectionEditor({ row, onMutated, ...named }: Named & { row: ClaimDetail["usedIn"][number]; onMutated: () => void }) {
  const [strength, setStrength] = useState<ConnectionStrength>(row.statedStrength);
  const [reason, setReason] = useState("");
  const { saving, outcome, run } = useSave();
  const side = row.relation === "SUPPORTS" ? "supports" : "contradicts";
  const votes = row.strengthDistribution.reduce((sum, d) => sum + d.count, 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const fields = { statedStrength: strength, statedReason: reason };
    if (await run(() => patchConnection(row.connectionId, fields, named.authorName, reason))) {
      setReason("");
      onMutated();
    }
  }

  return (
    <form className={styles.connection} onSubmit={save}>
      <h3 className={styles.sectionTitle}>
        <span className={styles[side]}>{side === "supports" ? "Supports" : "Contradicts"}</span> {row.otherClaim.title}
      </h3>
      <fieldset className={styles.strengths}>
        <legend>How much it matters</legend>
        {(["DECISIVE", "RELEVANT", "TANGENTIAL"] as ConnectionStrength[]).map((s) => {
          const count = row.strengthDistribution.find((d) => d.value === s)?.count ?? 0;
          return (
            <label key={s} className={styles.strength}>
              <input type="radio" name={`strength-${row.connectionId}`} checked={strength === s} onChange={() => setStrength(s)} />
              <span>
                <strong>{s.charAt(0) + s.slice(1).toLowerCase()}</strong>
                {votes > 0 && (
                  <span className={styles.hint}>
                    {" "}
                    {count} of {votes} {votes === 1 ? "rater" : "raters"}
                  </span>
                )}
                <span className={styles.definition}>{STRENGTH_DEFINITIONS[s][side]}</span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className={styles.pair}>
        <NameField {...named} />
        <Field label="Why this strength?">{(props) => <input {...props} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
      </div>
      <div className={styles.saveRow}>
        <button type="submit" className={styles.saveButton} disabled={IS_STATIC || saving || !reason || !named.authorName}>
          Save connection
        </button>
        {outcome ? (
          <Result outcome={outcome} />
        ) : (
          !IS_STATIC && (!reason || !named.authorName) && <span className={styles.hint}>Add your name and a reason to save.</span>
        )}
      </div>
    </form>
  );
}

function HistoryTab({ claim, onMutated, ...named }: TabProps & Named) {
  const { saving, outcome, run } = useSave();
  return (
    <div className={styles.content}>
      {claim.revisions.length === 0 ? <p className={styles.hint}>No changes have been made yet.</p> : <NameField {...named} />}
      <Result outcome={outcome} />
      {claim.revisions.map((rev, i) => (
        <div className={styles.item} key={rev.id}>
          <span>
            {rev.summary}
            <span className={styles.definition}>
              {rev.authorName}, {new Date(rev.createdAt).toLocaleDateString()}
              {rev.pending && <strong className={styles.pending}> Waiting for review</strong>}
            </span>
          </span>
          {/* The oldest entry is the claim being created, so there is no earlier version to go back to. */}
          {!rev.pending && i < claim.revisions.length - 1 && (
            <button
              type="button"
              className={styles.button}
              disabled={IS_STATIC || saving || !named.authorName}
              title={named.authorName ? undefined : "Add your name first"}
              onClick={async () => {
                if (await run(() => revertRevision(claim.id, rev.id, named.authorName), "Put back to how it was before that change.")) onMutated();
              }}
            >
              Undo this
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
