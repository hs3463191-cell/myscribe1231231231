import React, { useMemo, useState } from "react";

function splitLines(text) {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function normalizeSentence(text) {
  if (!text) return "";
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  const first = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /[.!?]$/.test(first) ? first : `${first}.`;
}

function parseTranscript(transcript) {
  const lines = splitLines(transcript);

  const subjectiveHints = [
    "reports", "states", "feels", "pain", "tight", "stiff", "improved",
    "worse", "better", "denies", "aggravated", "relieved", "hep",
    "home exercise", "walking", "sitting", "lifting", "sleeping"
  ];

  const objectiveHints = [
    "rom", "range", "palpation", "mftrp", "trigger point", "wfl",
    "limited", "hypomobility", "positive", "negative", "performed",
    "glides", "mwm", "stretch", "release", "strength", "mobilization",
    "isometric", "tenderness", "tightness"
  ];

  const assessmentHints = [
    "consistent with", "presents with", "ongoing", "continues to",
    "contributor", "mechanical", "myofascial", "functional",
    "progress", "improving", "persistent"
  ];

  const planHints = [
    "follow up", "next visit", "continue", "review", "reassess",
    "home program", "education", "frequency", "next session"
  ];

  const result = {
    subjective: [],
    objective: [],
    assessment: [],
    plan: []
  };

  lines.forEach((line) => {
    const lower = line.toLowerCase();

    if (planHints.some((hint) => lower.includes(hint))) {
      result.plan.push(line);
      return;
    }

    if (assessmentHints.some((hint) => lower.includes(hint))) {
      result.assessment.push(line);
      return;
    }

    if (objectiveHints.some((hint) => lower.includes(hint))) {
      result.objective.push(line);
      return;
    }

    if (subjectiveHints.some((hint) => lower.includes(hint))) {
      result.subjective.push(line);
      return;
    }

    result.subjective.push(line);
  });

  return result;
}

function buildSoap({
  patientName,
  visitType,
  transcript,
  subjectiveInput,
  objectiveInput,
  assessmentInput,
  planInput,
  includeConsent
}) {
  const parsed = parseTranscript(transcript);

  const subjective = [...parsed.subjective, ...splitLines(subjectiveInput)]
    .map(normalizeSentence)
    .filter(Boolean);

  const objective = [...parsed.objective, ...splitLines(objectiveInput)]
    .map(normalizeSentence)
    .filter(Boolean);

  const assessment = [...parsed.assessment, ...splitLines(assessmentInput)]
    .map(normalizeSentence)
    .filter(Boolean);

  const plan = [...parsed.plan, ...splitLines(planInput)]
    .map(normalizeSentence)
    .filter(Boolean);

  let subjectiveText = subjective.join(" ");
  if (includeConsent) {
    subjectiveText = `${subjectiveText}${subjectiveText ? " " : ""}Informed consent for assessment and treatment was obtained.`;
  }

  const headerParts = [];
  if (patientName.trim()) headerParts.push(`Patient: ${patientName.trim()}`);
  if (visitType.trim()) headerParts.push(`Visit: ${visitType.trim()}`);
  const header = headerParts.join("\n");

  return `${header ? `${header}\n\n` : ""}Subjective: ${subjectiveText}

Objective: ${objective.join(" ")}

Assessment: ${assessment.join(" ")}

Plan: ${plan.join(" ")}`.trim();
}

function App() {
  const [patientName, setPatientName] = useState("");
  const [visitType, setVisitType] = useState("Follow-up");
  const [transcript, setTranscript] = useState("");
  const [subjectiveInput, setSubjectiveInput] = useState("");
  const [objectiveInput, setObjectiveInput] = useState("");
  const [assessmentInput, setAssessmentInput] = useState("");
  const [planInput, setPlanInput] = useState(
    "Manual therapy and modalities as indicated.\nContinue home exercise program.\nReassess next session."
  );
  const [includeConsent, setIncludeConsent] = useState(true);
  const [copied, setCopied] = useState(false);

  const soap = useMemo(
    () =>
      buildSoap({
        patientName,
        visitType,
        transcript,
        subjectiveInput,
        objectiveInput,
        assessmentInput,
        planInput,
        includeConsent
      }),
    [
      patientName,
      visitType,
      transcript,
      subjectiveInput,
      objectiveInput,
      assessmentInput,
      planInput,
      includeConsent
    ]
  );

  const exampleTranscript = `Patient reports tightness in the neck and right shoulder after work
Pain worse with overhead reaching
Denies numbness or tingling
Compliant with home exercise program
Cervical ROM WFL with mild pain at end range rotation
Multiple MFTrPs upper trapezius and levator scapulae
Mulligan MWM performed for cervical rotation
Gentle passive stretching performed
Presentation remains consistent with mechanical neck pain and myofascial tightness
Continue treatment 1 to 2 times weekly and review HEP next visit`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(soap);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      alert("Copy failed. Please copy manually.");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([soap], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(patientName || "patient").replace(/\s+/g, "-").toLowerCase()}-soap-note.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page">
      <div className="container">
        <div className="header">
          <div className="iconBox">S</div>
          <div>
            <h1>Physio Scribe</h1>
            <p>Simple deployable SOAP note app for physiotherapy charting.</p>
          </div>
        </div>

        <div className="grid">
          <section className="card">
            <h2>Visit details</h2>

            <label className="field">
              <span>Patient name</span>
              <input
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Enter patient name"
              />
            </label>

            <label className="field">
              <span>Visit type</span>
              <input
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                placeholder="Initial, Follow-up, ICBC, WSBC"
              />
            </label>

            <label className="checkboxRow">
              <input
                type="checkbox"
                checked={includeConsent}
                onChange={(e) => setIncludeConsent(e.target.checked)}
              />
              <span>Include consent statement</span>
            </label>

            <h2>Rough transcript or dictation</h2>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Paste your rough voice transcription here, one point per line"
              className="largeArea"
            />

            <div className="buttonRow">
              <button type="button" onClick={() => setTranscript(exampleTranscript)}>
                Load example
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setTranscript("");
                  setSubjectiveInput("");
                  setObjectiveInput("");
                  setAssessmentInput("");
                  setPlanInput("Manual therapy and modalities as indicated.\nContinue home exercise program.\nReassess next session.");
                }}
              >
                Clear
              </button>
            </div>

            <h2>Manual section edits</h2>

            <label className="field">
              <span>Subjective additions</span>
              <textarea
                value={subjectiveInput}
                onChange={(e) => setSubjectiveInput(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Objective additions</span>
              <textarea
                value={objectiveInput}
                onChange={(e) => setObjectiveInput(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Assessment additions</span>
              <textarea
                value={assessmentInput}
                onChange={(e) => setAssessmentInput(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Plan additions</span>
              <textarea
                value={planInput}
                onChange={(e) => setPlanInput(e.target.value)}
              />
            </label>
          </section>

          <section className="card">
            <h2>Generated SOAP note</h2>

            <textarea value={soap} readOnly className="outputArea" />

            <div className="buttonRow">
              <button type="button" onClick={handleCopy}>
                {copied ? "Copied" : "Copy note"}
              </button>
              <button type="button" className="secondary" onClick={handleDownload}>
                Export .txt
              </button>
            </div>

            <div className="note">
              <p>This version avoids external UI libraries, so it is easier to deploy on GitHub and Vercel.</p>
              <p>Best workflow: paste dictation first, then refine the generated note before charting.</p>
              <p>It uses full SOAP headings and keeps wording straightforward.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default App;
