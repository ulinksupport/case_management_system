"use strict";

/*
  Ulink Assist Case Management System
  ----------------------------
  Endpoint-specific values remain as short paths in this file.
*/

const apiBaseUrl =
  document
    .querySelector('meta[name="api-base-url"]')
    ?.content.trim()
    .replace(/\/+$/, "") ?? "";

const CLIENT_KNOWLEDGE_LIST = [
  {
    id: "singlife_gi",
    name: "Singlife GI"
  },
  {
    id: "singlife_ipmi",
    name: "Singlife IPMI"
  },
  {
    id: "others",
    name: "Others"
  }
];

const appConfig = {
  endpoints: {
    zohoTickets:
      "/webhook/zoho-tickets-feed",

    focusCases:
      "/webhook/cms-focus-cases",

    zohoChildTickets:
      "/webhook/cms2-child-tickets",

    zohoUnreplied:
      "/webhook/cms2-unreplied",

    zohoTicketDetail:
      "/webhook/zoho-ticket-detail",

    markReplyHandled:
      "/webhook/cms-mark-reply-handled",

    aiCaseReport:
      "/webhook/ai-case-report",

    aiCaseGuidance:
      "/webhook/cms-ai-guidance",

    aiCaseGuidanceResolve:
      "/webhook/cms-ai-guidance-resolve",

    aiOpsReviewSave:
      "/webhook/cms-ai-ops-review-save",

    aiDraftReply:
      "/webhook/cms-ai-draft-reply",

    aiMasterChronology:
      "/webhook/ai-master-chronology",

    veloxTranscripts:
      "/webhook/velox-transcripts-feed",

    whatsappChats:
      "/webhook/cms-whatsapp-chats-feed",

    whatsappManualLink:
      "/webhook/cms-whatsapp-manual-link",

    veloxManualLink:
      "/webhook/manually-link-case"

  },

  zohoRefreshIntervalMs: 60000
};

const authElements = {
  loginScreen:
    document.getElementById("loginScreen"),

  loginForm:
    document.getElementById("loginForm"),

  loginPassword:
    document.getElementById("loginPassword"),

  loginError:
    document.getElementById("loginError"),

  appShell:
    document.getElementById("appShell"),

  signoutButton:
    document.getElementById("signoutButton")
};

async function checkSession() {
  const response =
    await fetch("/api/session", {
      method: "GET",
      cache: "no-store"
    });

  const result =
    await response.json();

  return Boolean(
    result.authenticated
  );
}

function showLogin() {
  authElements.loginScreen.hidden =
    false;

  authElements.appShell.hidden =
    true;
}

function showApp() {
  authElements.loginScreen.hidden =
    true;

  authElements.appShell.hidden =
    false;
}

async function handleLogin(event) {
  event.preventDefault();

  authElements.loginError.textContent =
    "";

  const password =
    authElements.loginPassword.value;

  const response =
    await fetch("/api/login", {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json"
      },

      body: JSON.stringify({
        password
      })
    });

  const result =
    await response.json();

  if (
    !response.ok ||
    !result.success
  ) {
    authElements.loginError.textContent =
      result.message ||
      "Unable to sign in.";

    return;
  }

  authElements.loginPassword.value = "";

  const authenticated =
    await checkSession();

  if (!authenticated) {
    authElements.loginError.textContent =
      "Login succeeded but the session could not be created.";

    showLogin();
    return;
  }

  showApp();
  await initializeDashboard();
}

authElements.loginForm.addEventListener(
  "submit",
  handleLogin
);

async function handleSignout() {
  await fetch("/api/logout", {
    method: "POST"
  });

  showLogin();
  window.location.reload();
  return;

  authElements.loginPassword.focus();
}

authElements.signoutButton.addEventListener(
  "click",
  handleSignout
);

function buildApiUrl(path) {
  const normalizedPath = `/${String(path ?? "").replace(/^\/+/, "")}`;
  return apiBaseUrl ? `${apiBaseUrl}${normalizedPath}` : normalizedPath;
}

const mockData = {
  cases: [
    {
      id: "UA-2026-07124",
      contactId: "CT-100238",
      patient: "Mei Lin Tan",
      phone: "+65 8759 4484",
      email: "meilin.tan@example.com",
      location: "Singapore",
      caseType: "admission",
      caseTypeLabel: "Emergency admission",
      caseDescription: "Hospital coordination",
      status: "Open",
      client: "Singlife",
      hospital: "Mount Elizabeth Hospital",
      admissionDate: "13 Jul 2026",
      matchState: "high",
      matchConfidence: 98,
      latestInteraction: "Patient WhatsApp",
      latestInteractionNote: "Requested an approval update",
      updatedAt: "2 min ago",
      updatedTime: "17:25",
      channels: ["email", "whatsapp", "document"],
      tickets: [
        { id: "ZD-24518", party: "Insurer", subject: "Emergency admission assistance request", status: "Open", createdAt: "13 Jul 2026, 14:58" },
        { id: "ZD-24521", party: "Hospital", subject: "Medical report and estimated bill", status: "Open", createdAt: "13 Jul 2026, 15:12" },
        { id: "ZD-24532", party: "Patient", subject: "Admission update", status: "Open", createdAt: "13 Jul 2026, 15:29" }
      ],
      interactions: [
        {
          id: "WA-221784",
          channel: "whatsapp",
          party: "Patient",
          time: "17:22",
          timestamp: "2026-07-13T17:22:00+08:00",
          source: "WhatsApp Business",
          title: "Patient requested an approval update",
          content: "Hi, the hospital said they are still waiting for the guarantee letter. May I know whether it has been approved?",
          confidence: 96,
          signals: "Matched by normalized phone, contact record and hospital context",
          attachments: []
        },
        {
          id: "EM-988201",
          channel: "email",
          party: "Insurer",
          time: "16:45",
          timestamp: "2026-07-13T16:45:00+08:00",
          source: "Zoho ZD-24518",
          title: "Insurer acknowledged admission documents",
          content: "The insurer confirmed that the signed admission form was received and the case remains under review.",
          confidence: 99,
          signals: "Matched by Zoho ticket ID, policy reference and patient name",
          attachments: []
        },
        {
          id: "DOC-55210",
          channel: "document",
          party: "Hospital",
          time: "16:31",
          timestamp: "2026-07-13T16:31:00+08:00",
          source: "Attachment ZD-24521",
          title: "Signed admission form added",
          content: "The file reference is linked to the hospital ticket. Document extraction will be added later.",
          confidence: 100,
          signals: "Matched by source ticket relationship",
          attachments: ["signed-admission-form.pdf"]
        },
        {
          id: "EM-988176",
          channel: "email",
          party: "Hospital",
          time: "15:46",
          timestamp: "2026-07-13T15:46:00+08:00",
          source: "Zoho ZD-24521",
          title: "Medical report and estimated bill received",
          content: "The hospital sent the preliminary medical report and estimated hospital bill for the emergency admission request.",
          confidence: 98,
          signals: "Matched by patient name, hospital, admission date and ticket relationship",
          attachments: ["medical-report.pdf", "estimated-bill.pdf"]
        },
        {
          id: "WA-221760",
          channel: "whatsapp",
          party: "Patient",
          time: "15:20",
          timestamp: "2026-07-13T15:20:00+08:00",
          source: "WhatsApp Business",
          title: "Patient confirmed hospital admission",
          content: "I have been admitted and the hospital will email the documents shortly.",
          confidence: 97,
          signals: "Matched by exact normalized phone and current admission context",
          attachments: []
        },
        {
          id: "EM-988120",
          channel: "email",
          party: "Insurer",
          time: "14:58",
          timestamp: "2026-07-13T14:58:00+08:00",
          source: "Zoho ZD-24518",
          title: "Emergency admission assistance requested",
          content: "The insurer requested Ulink to coordinate admission support and obtain the relevant hospital documents.",
          confidence: 100,
          signals: "Master Case created from strong ticket and contact identifiers",
          attachments: []
        }
      ],
      ai: {
        summary: "The patient was admitted to Mount Elizabeth Hospital. The hospital has provided a medical report, estimated bill and signed admission form. The insurer acknowledged receipt and is reviewing the request.",
        latestUpdate: "The patient asked whether the guarantee letter has been approved.",
        pendingItems: ["Insurer approval or coverage decision", "Confirmation to the patient after insurer response"],
        nextStep: "Check the insurer thread for the latest approval status and update the patient manually through the approved operational channel.",
        suggestedReply: "Thank you for your message. We have received the hospital documents and the request is currently under review. We will update you once there is confirmation from the insurer."
      },
      matchingSummary: [
        { title: "Strong identifiers", status: "Matched", copy: "Zoho ticket IDs, exact contact email and normalized phone are linked to this Master Case." },
        { title: "Supporting context", status: "Consistent", copy: "Patient name, hospital, admission date and message timing are consistent across sources." }
      ]
    },
    {
      id: "UA-2026-07119",
      contactId: "CT-100214",
      patient: "R. Ahmad",
      phone: "+62 812 4455 7712",
      email: "rahmad@example.com",
      location: "Indonesia → Singapore",
      caseType: "evacuation",
      caseTypeLabel: "Medical evacuation",
      caseDescription: "Air ambulance coordination",
      status: "Open",
      client: "Corporate Client",
      hospital: "Jakarta International Hospital",
      admissionDate: "12 Jul 2026",
      matchState: "high",
      matchConfidence: 97,
      latestInteraction: "Provider email",
      latestInteractionNote: "Quotation acknowledgement received",
      updatedAt: "6 min ago",
      updatedTime: "17:21",
      channels: ["email", "whatsapp"],
      tickets: [
        { id: "ZD-24502", party: "Client", subject: "Evacuation assessment", status: "Open", createdAt: "12 Jul 2026, 18:05" },
        { id: "ZD-24506", party: "Hospital", subject: "Medical report request", status: "Open", createdAt: "12 Jul 2026, 18:41" },
        { id: "ZD-24509", party: "Provider", subject: "Air ambulance quotation", status: "Open", createdAt: "13 Jul 2026, 09:30" }
      ],
      interactions: [
        {
          id: "EM-988250",
          channel: "email",
          party: "Air ambulance provider",
          time: "17:21",
          timestamp: "2026-07-13T17:21:00+08:00",
          source: "Zoho ZD-24509",
          title: "Quotation request acknowledged",
          content: "The provider confirmed that flight operations is reviewing aircraft availability and will revert with a quotation.",
          confidence: 99,
          signals: "Matched by linked provider ticket and Master Case ID in subject",
          attachments: []
        },
        {
          id: "WA-221700",
          channel: "whatsapp",
          party: "NOK",
          time: "16:10",
          timestamp: "2026-07-13T16:10:00+08:00",
          source: "WhatsApp Business",
          title: "NOK requested progress update",
          content: "Please let us know whether the medical team has reviewed the report.",
          confidence: 95,
          signals: "Matched by registered NOK phone and case context",
          attachments: []
        }
      ],
      ai: {
        summary: "The evacuation case is open. The provider has acknowledged the quotation request and the NOK is waiting for an update.",
        latestUpdate: "Aircraft availability and quotation are pending from the provider.",
        pendingItems: ["Provider quotation", "Medical review confirmation"],
        nextStep: "Follow up with the provider for the quotation and confirm whether the medical review has been completed.",
        suggestedReply: "We are following up on the aircraft quotation and medical review. We will provide an update once the required information is available."
      },
      matchingSummary: [
        { title: "Strong identifiers", status: "Matched", copy: "The provider ticket and email subject contain the Master Case reference." },
        { title: "Supporting context", status: "Consistent", copy: "NOK phone, provider identity and evacuation route are consistent." }
      ]
    },
    {
      id: "UA-2026-07116",
      contactId: "CT-100205",
      patient: "Lucas Wong",
      phone: "+65 8111 2290",
      email: "lucas.wong@example.com",
      location: "Japan",
      caseType: "outpatient",
      caseTypeLabel: "Outpatient assistance",
      caseDescription: "Clinic arrangement",
      status: "Open",
      client: "Singlife",
      hospital: "Tokyo Medical Clinic",
      admissionDate: "13 Jul 2026",
      matchState: "high",
      matchConfidence: 95,
      latestInteraction: "Clinic email",
      latestInteractionNote: "Appointment availability provided",
      updatedAt: "11 min ago",
      updatedTime: "17:16",
      channels: ["email", "whatsapp"],
      tickets: [
        { id: "ZD-24497", party: "Patient", subject: "Clinic recommendation request", status: "Open", createdAt: "13 Jul 2026, 13:18" },
        { id: "ZD-24504", party: "Clinic", subject: "Appointment availability", status: "Open", createdAt: "13 Jul 2026, 16:58" }
      ],
      interactions: [
        {
          id: "EM-988190",
          channel: "email",
          party: "Clinic",
          time: "17:16",
          timestamp: "2026-07-13T17:16:00+08:00",
          source: "Zoho ZD-24504",
          title: "Appointment slot available",
          content: "The clinic confirmed an available consultation slot tomorrow at 10:30 AM.",
          confidence: 98,
          signals: "Matched by linked clinic ticket and patient email",
          attachments: []
        }
      ],
      ai: {
        summary: "The clinic has offered an appointment slot for tomorrow at 10:30 AM.",
        latestUpdate: "Appointment availability was received from the clinic.",
        pendingItems: ["Patient acceptance of appointment slot"],
        nextStep: "Inform the patient of the proposed appointment time and request confirmation.",
        suggestedReply: "The clinic has an available appointment tomorrow at 10:30 AM. Please confirm whether this timing is suitable."
      },
      matchingSummary: [
        { title: "Strong identifiers", status: "Matched", copy: "Patient email and linked Zoho ticket matched exactly." },
        { title: "Supporting context", status: "Consistent", copy: "Clinic name and consultation request are consistent." }
      ]
    },
    {
      id: "UA-2026-07108",
      contactId: "CT-100171",
      patient: "Match under review",
      phone: "+60 12 882 1044",
      email: "unknown@example.com",
      location: "Malaysia",
      caseType: "admission",
      caseTypeLabel: "Admission support",
      caseDescription: "Identity conflict",
      status: "Open",
      client: "Corporate Client",
      hospital: "Kuala Lumpur Medical Centre",
      admissionDate: "13 Jul 2026",
      matchState: "flagged",
      matchConfidence: 72,
      latestInteraction: "WhatsApp message",
      latestInteractionNote: "Phone matched but patient name differed",
      updatedAt: "21 min ago",
      updatedTime: "17:06",
      channels: ["email", "whatsapp"],
      tickets: [
        { id: "ZD-24461", party: "Client", subject: "Possible admission case", status: "Open", createdAt: "13 Jul 2026, 14:02" }
      ],
      interactions: [
        {
          id: "WA-221770",
          channel: "whatsapp",
          party: "Unknown sender",
          time: "17:06",
          timestamp: "2026-07-13T17:06:00+08:00",
          source: "WhatsApp Business",
          title: "Possible case update",
          content: "The hospital will send the report tonight.",
          confidence: 72,
          signals: "Phone matched; patient name conflicted",
          attachments: []
        }
      ],
      ai: {
        summary: "An interaction may relate to this admission case, but the sender identity conflicts with the existing patient record.",
        latestUpdate: "A WhatsApp message stated that the hospital will send a report.",
        pendingItems: ["Identity verification outside the Storyboard"],
        nextStep: "Do not rely on this interaction until the match is resolved through the separate admin process.",
        suggestedReply: "No reply should be generated until the sender and case relationship are confirmed."
      },
      matchingSummary: [
        { title: "Strong identifiers", status: "Conflict", copy: "The phone number matched, but the patient name was different." },
        { title: "Backend decision", status: "Flagged", copy: "The interaction remains visible but should not be treated as confirmed." }
      ]
    }
  ],
  unmatched: [
    {
      id: "WA-221799",
      source: "WhatsApp",
      sender: "+65 9000 1122",
      preview: "The hospital asked me to contact your assistance team.",
      possibleCase: "None",
      confidence: 24,
      signals: "Phone number not found; no case reference",
      received: "17:29"
    },
    {
      id: "EM-988280",
      source: "Email",
      sender: "billing@samplehospital.com",
      preview: "Please find attached the revised estimate for the patient.",
      possibleCase: "UA-2026-07124",
      confidence: 61,
      signals: "Hospital matched; patient and case reference missing",
      received: "17:18"
    },
    {
      id: "WA-221742",
      source: "WhatsApp",
      sender: "+60 12 882 1044",
      preview: "The hospital will send the report tonight.",
      possibleCase: "UA-2026-07108",
      confidence: 72,
      signals: "Phone matched; patient name conflicted",
      received: "17:06"
    }
  ],
  ingestion: [
    {
      source: "Email / Zoho Desk",
      status: "Ready for n8n",
      statusClass: "green",
      lastEvent: "17:25:18",
      delay: "12 sec",
      reference: "EM-988201",
      method: "Webhook / API sync"
    },
    {
      source: "WhatsApp Business API",
      status: "Ready for n8n",
      statusClass: "green",
      lastEvent: "17:22:04",
      delay: "9 sec",
      reference: "WA-221784",
      method: "Webhook"
    },
    {
      source: "AI Case Suggestion",
      status: "Planned",
      statusClass: "amber",
      lastEvent: "Not connected",
      delay: "—",
      reference: "—",
      method: "n8n + AI model"
    },
    {
      source: "Velox Call Events",
      status: "Paused",
      statusClass: "grey",
      lastEvent: "Test completed",
      delay: "—",
      reference: "test-call-001",
      method: "Webhook metadata"
    }
  ]
};

function cloneDummySnapshot(reason = "") {
  return {
    mode: "dummy",
    message: reason
      ? `Live Zoho data could not be loaded (${reason}). Showing built-in dummy records.`
      : "Showing built-in dummy records while waiting for live Zoho data.",
    generatedAt: new Date().toISOString(),
    cases: structuredClone(mockData.cases).map((item) => ({
      ...item,
      isDummy: true,
      dataSource: "dummy"
    })),
    unmatched: structuredClone(mockData.unmatched).map((item) => ({
      ...item,
      isDummy: true
    })),
    ingestion: structuredClone(mockData.ingestion).map((item) => ({
      ...item,
      isDummy: true
    }))
  };
}

function formatChronologyDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value || "";
  }

  return new Intl.DateTimeFormat(
    "en-SG",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Singapore"
    }
  ).format(date);
}

function chronologyHasExactTime(value) {
  const text =
    String(value ?? "").trim();

  return /T\d{1,2}:\d{2}/i.test(text) ||
    /\s\d{1,2}:\d{2}/i.test(text);
}


function formatChronologyDateOnly(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value || "");
  }

  return new Intl.DateTimeFormat(
    "en-SG",
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Singapore"
    }
  ).format(date);
}


function formatChronologyClock(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(
    "en-SG",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Singapore"
    }
  ).format(date);
}


function getChronologyDateKey(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat(
    "en-CA",
    {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Singapore"
    }
  ).format(date);
}


function formatChronologyRange(item) {
  const start =
    String(
      item?.startTimestamp ||
      item?.timestamp ||
      ""
    ).trim();

  const end =
    String(
      item?.endTimestamp ||
      start
    ).trim();

  if (!start) {
    return "";
  }

  /*
    If either source only contains a DATE,
    do not manufacture a time.
  */
  const startHasTime =
    chronologyHasExactTime(start);

  const endHasTime =
    chronologyHasExactTime(end);

  const sameDate =
    getChronologyDateKey(start) ===
    getChronologyDateKey(end);

  const sameTimestamp =
    start === end;

  if (
    !startHasTime ||
    !endHasTime
  ) {
    if (sameDate) {
      return formatChronologyDateOnly(start);
    }

    return (
      `${formatChronologyDateOnly(start)} – ` +
      `${formatChronologyDateOnly(end)}`
    );
  }

  /*
    Only one actual source interaction.
  */
  if (sameTimestamp) {
    return formatChronologyDate(start);
  }

  /*
    Several related interactions on same date.
  */
  if (sameDate) {
    return (
      `${formatChronologyDateOnly(start)}, ` +
      `${formatChronologyClock(start)} – ` +
      `${formatChronologyClock(end)}`
    );
  }

  /*
    Development spans more than one date.
  */
  return (
    `${formatChronologyDate(start)} – ` +
    `${formatChronologyDate(end)}`
  );
}

function formatTicketDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-SG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Singapore"
  }).format(date);
}

function formatTicketTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-SG", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Singapore"
  }).format(date);
}

function normalizeChannel(channel) {
  const value = String(channel ?? "").trim().toLowerCase();

  if (value.includes("whatsapp")) return "whatsapp";
  if (value.includes("document")) return "document";
  return "email";
}

function mapZohoTicketToCase(ticket, index) {
  const ticketNumber = String(ticket.ticketNumber ?? "").trim();
  const ticketId = String(ticket.ticketId ?? "").trim();
  const subject = String(ticket.subject ?? "").trim() || "Zoho ticket";
  const patientName =
    String(ticket.patientName ?? "").trim() ||
    "Patient not identified";
  const patientPhone = String(ticket.patientPhone ?? "").trim();
  const hospitalName =
    String(ticket.hospitalName ?? "").trim();

  const dateOfBirth =
    String(ticket.dateOfBirth ?? "").trim();

  const doctorName =
    String(ticket.doctorName ?? "").trim();

  const diagnosis =
    String(ticket.diagnosis ?? "").trim();

  const admissionTreatmentDate =
    String(
      ticket.admissionTreatmentDate ?? ""
    ).trim();

  const nationality =
    String(ticket.nationality ?? "").trim();
  const requestorEmail = String(ticket.requestorEmail ?? "").trim();
  const status = String(ticket.status ?? "").trim() || "Unknown";
  const priority = String(ticket.priority ?? "").trim();
  const channel = normalizeChannel(ticket.channel);
  const createdAt = ticket.createdAt || "";
  const updatedAt =
    ticket.zohoUpdatedAt ||
    ticket.updatedAt ||
    createdAt;
  const rawMatchState = String(
    ticket.matchState ?? ""
  )
    .trim()
    .toLowerCase();

  const rawMatchConfidence =
    ticket.matchConfidence;

  const hasMatchConfidence =
    rawMatchConfidence !== null &&
    rawMatchConfidence !== undefined &&
    String(rawMatchConfidence).trim() !== "" &&
    Number.isFinite(
      Number(rawMatchConfidence)
    );

  const confidence = hasMatchConfidence
    ? Math.max(
      0,
      Math.min(
        100,
        Number(rawMatchConfidence)
      )
    )
    : null;

  let matchState = "not-evaluated";

  if (
    rawMatchState === "matched" ||
    rawMatchState === "linked" ||
    rawMatchState === "high"
  ) {
    matchState = "high";
  } else if (
    rawMatchState === "flagged" ||
    rawMatchState === "needs-review" ||
    rawMatchState === "review" ||
    rawMatchState === "conflict" ||
    rawMatchState === "uncertain"
  ) {
    matchState = "flagged";
  }

  const displayTicketId =
    ticketNumber ? `ZD-${ticketNumber}` : ticketId || `ZD-${index + 1}`;

  const masterCaseId =
    String(ticket.masterCaseId ?? "").trim() ||
    `ZOHO-${ticketNumber || ticketId || index + 1}`;

  const signals =
    String(ticket.signals ?? "").trim() ||
    "No matching evidence has been generated yet.";

  const aiSuggestion =
    ticket.aiSuggestion &&
      ticket.aiSuggestion.status === "ready"
      ? ticket.aiSuggestion
      : null;

  const ai = aiSuggestion
    ? {
      status: "ready",

      summary:
        String(aiSuggestion.summary ?? "").trim() ||
        "No AI summary was returned.",

      latestUpdate:
        String(aiSuggestion.latestUpdate ?? "").trim() ||
        "No latest update was returned.",

      pendingItems:
        Array.isArray(aiSuggestion.pendingItems)
          ? aiSuggestion.pendingItems
            .map((item) => String(item ?? "").trim())
            .filter(Boolean)
          : [],

      nextStep:
        String(aiSuggestion.nextStep ?? "").trim() ||
        "No next step was returned.",

      suggestedReply:
        String(aiSuggestion.suggestedReply ?? "").trim() ||
        "No suggested reply was returned.",

      riskFlags:
        Array.isArray(aiSuggestion.riskFlags)
          ? aiSuggestion.riskFlags
            .map((item) => String(item ?? "").trim())
            .filter(Boolean)
          : [],

      confidence: Math.max(
        0,
        Math.min(
          100,
          Number(aiSuggestion.confidence ?? 0) || 0
        )
      ),

      generatedAt:
        String(aiSuggestion.generatedAt ?? "").trim(),

      model:
        String(aiSuggestion.model ?? "").trim()
    }
    : {
      status: "pending",

      summary:
        "AI guidance has not been generated for this live ticket yet.",

      latestUpdate: subject,

      pendingItems: [
        "Waiting for the AI case-guidance workflow"
      ],

      nextStep:
        "Review the live Zoho ticket in the approved operational system.",

      suggestedReply:
        "No suggested reply has been generated.",

      riskFlags: [],

      confidence: 0,

      generatedAt: "",

      model: ""
    };

  return {
    id: masterCaseId,
    associatedType:
      String(ticket.associatedType ?? "").trim(),

    ulinkSgCaseId:
      String(ticket.ulinkSgCaseId ?? "").trim(),

    // Long internal Zoho ID used by the detail API.
    zohoTicketId: ticketId,

    contactId: String(ticket.contactId ?? "").trim(),
    patient: patientName,
    phone: patientPhone,
    email: requestorEmail,
    hospitalName,
    dateOfBirth,
    doctorName,
    diagnosis,
    admissionTreatmentDate,
    nationality,
    location: "Not available",
    caseType: "zoho",
    caseTypeLabel: "Zoho ticket",
    caseDescription: subject,
    status,
    priority,
    client: requestorEmail || "Not identified",
    hospital: "Not available",
    admissionDate: formatTicketDate(createdAt),
    matchState,
    matchConfidence: confidence,
    latestInteraction: "Zoho Desk ticket",
    latestInteractionNote: subject,
    updatedAt: formatTicketDate(updatedAt),
    updatedTime: formatTicketTime(updatedAt),
    sourceUpdatedAt: updatedAt,
    channels: [channel],
    isDummy: false,
    dataSource: "live",
    needsReply:
      ticket.needsReply === true,

    replyStateReady:
      ticket.replyStateReady === true,

    latestIncomingAt:
      String(
        ticket.latestIncomingAt ?? ""
      ).trim(),

    latestIncomingEventId:
      String(
        ticket.latestIncomingEventId ?? ""
      ).trim(),

    latestOutgoingAt:
      String(
        ticket.latestOutgoingAt ?? ""
      ).trim(),
    relatedTickets: Array.isArray(ticket.relatedTickets)
      ? ticket.relatedTickets.map((item) => ({
        ticketId: String(item.ticketId ?? "").trim(),
        ticketNumber: String(item.ticketNumber ?? "").trim(),
        subject: String(item.subject ?? "").trim(),
        status: String(item.status ?? "").trim(),
        associatedType: String(item.associatedType ?? "").trim(),
        ulinkSgCaseId: String(item.ulinkSgCaseId ?? "").trim()
      }))
      : [],
    tickets: [
      {
        id: displayTicketId,
        party: "Requestor",
        subject,
        status,
        createdAt: formatTicketDate(createdAt),
        webUrl: String(ticket.webUrl ?? "").trim()
      }
    ],
    interactions: [
      {
        id: displayTicketId,
        channel,
        party: "Requestor",
        time: formatTicketTime(updatedAt),
        timestamp: updatedAt || createdAt || new Date().toISOString(),
        source: "Zoho Desk",
        title: subject,
        content: `Status: ${status}. Threads: ${Number(ticket.threadCount ?? 0)}. Comments: ${Number(ticket.commentCount ?? 0)}.`,
        confidence,
        signals,
        attachments: []
      }
    ],
    ai,
    matchingSummary: [
      {
        title: "Master Case link status",
        status: getLinkStatusLabel(matchState),
        statusClass: getLinkStatusClass(matchState),
        copy:
          matchState === "not-evaluated"
            ? "The Master Case linking engine has not evaluated this ticket yet."
            : signals
      },
      {
        title: "Data source",
        status: "Consistent",
        copy: "This row was loaded from the live Zoho ticket feed."
      }
    ]
  };
}

function buildLiveSnapshot(payload) {
  const root = Array.isArray(payload) ? payload[0] : payload;

  if (!root || !Array.isArray(root.tickets)) {
    throw new Error("the response did not contain a tickets array");
  }

  const sortedTickets = [...root.tickets].sort((a, b) => {
    const aTime = new Date(
      a.zohoUpdatedAt ||
      a.updatedAt ||
      a.createdAt ||
      0
    ).getTime();

    const bTime = new Date(
      b.zohoUpdatedAt ||
      b.updatedAt ||
      b.createdAt ||
      0
    ).getTime();

    return bTime - aTime;
  });

  const cases = sortedTickets.map(mapZohoTicketToCase);
  const generatedAt = root.generatedAt || new Date().toISOString();

  return {
    mode: "live",
    message: cases.length
      ? `Zoho feed connected. ${cases.length} live ticket${cases.length === 1 ? "" : "s"} replaced the dummy records. Tickets are shown as temporary case rows until Master Case matching is completed.`
      : "Zoho feed connected successfully, but it returned 0 tickets. Dummy records were removed.",
    generatedAt,
    cases,
    unmatched: [],
    ingestion: [
      {
        source: "Zoho Desk",
        status: "Connected",
        statusClass: "green",
        lastEvent: formatTicketDate(generatedAt),
        delay: "Auto refresh",
        reference: `${cases.length} ticket${cases.length === 1 ? "" : "s"}`,
        method: "n8n dashboard feed"
      },
      {
        source: "WhatsApp Business API",
        status: "Not connected",
        statusClass: "grey",
        lastEvent: "—",
        delay: "—",
        reference: "—",
        method: "Webhook"
      },
      {
        source: "AI Case Suggestion",
        status: "Not connected",
        statusClass: "grey",
        lastEvent: "—",
        delay: "—",
        reference: "—",
        method: "n8n + AI model"
      },
      {
        source: "Velox Call Events",
        status: "Webhook tested",
        statusClass: "amber",
        lastEvent: "Test completed",
        delay: "—",
        reference: "—",
        method: "Webhook metadata"
      }
    ]
  };
}

async function fetchZohoSnapshot() {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      buildApiUrl(appConfig.endpoints.zohoTickets),
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    return buildLiveSnapshot(payload);
  } finally {
    clearTimeout(timeout);
  }
}


async function fetchChildTickets() {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      buildApiUrl(appConfig.endpoints.zohoChildTickets),
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `Child tickets returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();
    const root = Array.isArray(payload)
      ? payload[0]
      : payload;

    if (!root?.success || !Array.isArray(root.tickets)) {
      throw new Error("Invalid Child Tickets response");
    }

    return root.tickets
      .filter(ticket =>
        String(ticket.associatedType || "")
          .trim()
          .toLowerCase() === "child"
      )
      .map(mapZohoTicketToCase);

  } finally {
    clearTimeout(timeout);
  }
}


async function fetchUnrepliedTickets() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(
      buildApiUrl(appConfig.endpoints.zohoUnreplied),
      {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `Unreplied endpoint returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();
    const root = Array.isArray(payload)
      ? payload[0]
      : payload;

    if (!root?.success || !Array.isArray(root.tickets)) {
      throw new Error("Invalid Unreplied response");
    }

    return root.tickets
      .filter(ticket =>
        ticket.needsReply === true &&
        ticket.replyStateReady === true &&
        String(ticket.statusType || ticket.status || "")
          .trim().toLowerCase() !== "closed"
      )
      .map(mapZohoTicketToCase);

  } finally {
    clearTimeout(timeout);
  }
}

async function loadUnrepliedCasesOnDemand() {
  if (state.unrepliedCasesLoading) return;

  state.unrepliedCasesLoading = true;
  state.unrepliedCasesError = "";

  renderCaseTable();

  try {
    state.unrepliedCases = await fetchUnrepliedTickets();
    state.unrepliedCasesLoaded = true;

  } catch (error) {
    state.unrepliedCasesError =
      error?.message || "Unable to load Unreplied tickets";

    console.error("Unreplied tickets error:", error);

    showToast(
      "Unable to load Unreplied tickets. Click Unreplied to retry."
    );

  } finally {
    state.unrepliedCasesLoading = false;
    renderCaseTable();
  }
}

function mergeChildCases(parentCases) {
  if (!state.childCasesLoaded) {
    return parentCases;
  }

  const existingIds = new Set(
    parentCases.map(item => item.zohoTicketId)
  );

  return parentCases.concat(
    state.childCases.filter(
      item => !existingIds.has(item.zohoTicketId)
    )
  );
}

async function loadChildCasesOnDemand() {
  if (
    state.childCasesLoaded ||
    state.childCasesLoading
  ) {
    return;
  }

  state.childCasesLoading = true;
  state.childCasesError = "";
  renderCaseTable();

  try {
    const childCases = await fetchChildTickets();

    state.childCases = childCases;
    state.childCasesLoaded = true;

    state.cases = mergeChildCases(
      state.cases.filter(item =>
        String(item.associatedType || "")
          .trim()
          .toLowerCase() !== "child"
      )
    );

  } catch (error) {
    state.childCasesError =
      error?.message || "Unable to load Child tickets";

    console.error("Child tickets error:", error);

    showToast(
      "Unable to load Child tickets. Click Child to retry."
    );

  } finally {
    state.childCasesLoading = false;

    renderKpis();

    if (
      state.relationshipFilter === "Child" ||
      state.relationshipFilter === "linked"
    ) {
      renderCaseTable();
    }
  }

}

async function fetchVeloxTranscripts() {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      buildApiUrl(
        appConfig.endpoints.veloxTranscripts
      ),
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `Velox feed returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();

    const root = Array.isArray(payload)
      ? payload[0]
      : payload;

    if (
      !root?.success ||
      !Array.isArray(root.transcripts)
    ) {
      throw new Error(
        "Velox response did not contain a transcripts array."
      );
    }

    return root.transcripts
      .map((item) => ({
        id:
          String(item.id ?? "").trim(),

        fileName:
          String(item.fileName ?? "").trim(),

        turboScribeZipName:
          String(
            item.turboScribeZipName ?? ""
          ).trim(),

        filePath:
          String(item.filePath ?? "").trim(),

        participant:
          String(item.participant ?? "").trim(),

        phone:
          String(item.phone ?? "").trim(),

        email:
          String(item.email ?? "").trim(),

        callDate:
          String(item.callDate ?? "").trim(),

        linkedMasterCase:
          String(
            item.linkedMasterCase ?? ""
          ).trim(),

        linkedZohoTickets: (() => {
          const value =
            item.linkedZohoTickets ??
            item.linked_zoho_tickets ??
            "";

          if (Array.isArray(value)) {
            return value
              .map(id => String(id).trim())
              .filter(Boolean);
          }

          if (typeof value === "string") {
            try {
              const parsed = JSON.parse(value);

              if (Array.isArray(parsed)) {
                return parsed
                  .map(id => String(id).trim())
                  .filter(Boolean);
              }
            } catch {
              // Fall back to the legacy single-link field.
            }
          }

          const legacy =
            String(
              item.linkedZohoTicket ?? ""
            ).trim();

          return legacy
            ? [legacy]
            : [];
        })(),

        updatedAt:
          String(item.updatedAt ?? "").trim(),

        source:
          String(
            item.source ?? "TurboScribe"
          ).trim(),

        transcript:
          String(
            item.transcript ?? ""
          ).trim(),

        pdfPages:
          item.pdfPages ?? null,

        linkStatus:
          String(
            item.linkStatus ??
            "not_evaluated"
          ).trim(),

        linkMethod:
          String(
            item.linkMethod ?? ""
          ).trim(),

        linkReason:
          String(
            item.linkReason ?? ""
          ).trim()
      }))
      .filter(
        (item) =>
          item.id &&
          item.fileName
      )
      .sort((a, b) => {
        const aTime =
          new Date(
            a.callDate ||
            a.updatedAt ||
            0
          ).getTime();

        const bTime =
          new Date(
            b.callDate ||
            b.updatedAt ||
            0
          ).getTime();

        return bTime - aTime;
      });
  } finally {
    clearTimeout(timeout);
  }
}


async function fetchWhatsappConversations() {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    30000
  );

  try {
    const response = await fetch(
      buildApiUrl(appConfig.endpoints.whatsappChats),
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `WhatsApp feed returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();

    const root = Array.isArray(payload)
      ? payload[0]
      : payload;

    if (
      !root?.success ||
      !Array.isArray(root.conversations)
    ) {
      throw new Error(
        "WhatsApp response did not contain a conversations array."
      );
    }

    return root.conversations.map((item) => {
      let messages = [];

      try {
        const parsed =
          typeof item.messages_json === "string"
            ? JSON.parse(item.messages_json)
            : item.messages_json;

        messages = Array.isArray(parsed)
          ? parsed
          : [];
      } catch {
        messages = [];
      }

      let contactNames = [];

      try {
        const parsed =
          typeof item.contact_names_json === "string"
            ? JSON.parse(item.contact_names_json)
            : item.contact_names_json;

        contactNames = Array.isArray(parsed)
          ? parsed
          : [];
      } catch {
        contactNames = [];
      }

      return {
        id: String(item.chat_id ?? "").trim(),
        chatId: String(item.chat_id ?? "").trim(),

        contactPhone:
          String(item.contact_phone ?? "").trim(),

        contactNames,

        contactName:
          contactNames[0] ||
          String(item.contact_phone ?? "").trim() ||
          "Unknown contact",

        messageCount:
          Number(item.message_count ?? messages.length),

        firstMessageAt:
          String(item.first_message_at ?? "").trim(),

        lastMessageAt:
          String(item.last_message_at ?? "").trim(),

        source:
          String(item.source ?? "WhatsApp").trim(),

        sourceZipNames: (() => {
          try {
            const value = item.source_zip_names_json ?? "[]";
            const parsed = typeof value === "string"
              ? JSON.parse(value)
              : value;

            return Array.isArray(parsed)
              ? parsed.map(String).filter(Boolean)
              : [];
          } catch {
            return [];
          }
        })(),

        messages,

        syncedAt:
          String(item.synced_at ?? "").trim(),

        linkedMasterCase:
          String(
            item.linked_master_case ??
            item.linkedMasterCase ??
            ""
          ).trim(),

        linkedZohoTickets: (() => {
          const value =
            item.linked_zoho_tickets_json ??
            item.linkedZohoTickets ??
            [];

          if (Array.isArray(value)) {
            return value.map(String).filter(Boolean);
          }

          try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed)
              ? parsed.map(String).filter(Boolean)
              : [];
          } catch {
            return [];
          }
        })(),

        linkStatus:
          String(item.link_status ?? "not_linked").trim(),

        linkMethod:
          String(item.link_method ?? "").trim()

      };
    });
  } finally {
    clearTimeout(timeout);
  }
}


function mapZohoDetailEventToInteraction(event) {
  const eventType = String(
    event.eventType ?? ""
  ).toLowerCase();

  const direction = String(
    event.direction ?? ""
  ).toLowerCase();

  const isComment =
    eventType === "comment" ||
    event.channel === "internal_comment";

  const channel = isComment
    ? "comment"
    : normalizeChannel(event.channel);

  let party = "Unknown";

  if (isComment) {
    party =
      String(event.from ?? "").trim() ||
      "Internal user";
  } else if (direction === "out") {
    party =
      String(event.from ?? "").trim() ||
      "Ulink Assist";
  } else {
    party =
      String(event.from ?? "").trim() ||
      "External sender";
  }

  let fallbackTitle = "Zoho activity";

  if (isComment) {
    fallbackTitle = event.isPublic
      ? "Public comment"
      : "Internal comment";
  } else if (direction === "out") {
    fallbackTitle = "Outgoing email";
  } else if (direction === "in") {
    fallbackTitle = "Incoming email";
  }

  const attachmentFiles = Array.isArray(
    event.attachments
  )
    ? event.attachments
      .map((file) => ({
        name:
          String(
            file?.name ??
            file?.fileName ??
            "Unnamed file"
          ).trim(),

        id:
          String(
            file?.id ??
            file?.attachmentId ??
            ""
          ).trim(),

        contentType:
          String(
            file?.contentType ??
            file?.mimeType ??
            ""
          ).trim(),

        size:
          file?.size ??
          file?.fileSize ??
          null,

        url:
          String(
            file?.downloadUrl ??
            file?.url ??
            file?.href ??
            ""
          ).trim()
      }))
      .filter((file) => file.name)
    : [];

  const attachmentNames =
    attachmentFiles.map(
      (file) => file.name
    );

  return {
    id: String(event.id ?? ""),

    channel,

    party,

    time: formatTicketDate(
      event.timestamp
    ),

    timestamp: String(
      event.timestamp ?? ""
    ),

    source: isComment
      ? "Zoho Desk comment"
      : "Zoho Desk email",

    title:
      String(event.title ?? "").trim() ||
      fallbackTitle,

    // Full main email or comment content.
    content:
      String(event.content ?? "").trim() ||
      "No readable content was returned.",

    aiSummary:
      String(
        event.aiSummary ?? ""
      ).trim(),

    direction,

    eventType: isComment
      ? "comment"
      : "email",

    status: String(
      event.status ?? ""
    ),

    isPublic:
      Boolean(event.isPublic),

    isDescriptionThread:
      Boolean(event.isDescriptionThread),

    // Matching confidence does not apply
    // to individual Zoho timeline events.
    confidence: null,

    signals: isComment
      ? "Internal Zoho Desk activity"
      : direction === "out"
        ? "Outgoing Zoho Desk email"
        : "Incoming Zoho Desk email",

    attachments: attachmentNames,
    attachmentFiles
  };
}

async function fetchZohoTicketDetail(
  ticketId
) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!/^\d{10,30}$/.test(
    normalizedTicketId
  )) {
    throw new Error(
      "A valid internal Zoho ticket ID is required."
    );
  }

  const controller =
    new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    45000
  );

  try {
    const endpoint =
      `${appConfig.endpoints.zohoTicketDetail}` +
      `?ticketId=${encodeURIComponent(
        normalizedTicketId
      )}`;

    const response = await fetch(
      buildApiUrl(endpoint),
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `Ticket history request returned HTTP ${response.status}`
      );
    }

    const payload =
      await response.json();

    const root = Array.isArray(payload)
      ? payload[0]
      : payload;

    if (
      !root?.success ||
      !Array.isArray(root.events)
    ) {
      throw new Error(
        "The ticket history response did not contain an events array."
      );
    }

    return {
      ticket: root.ticket ?? null,

      totalThreads: Number(
        root.totalThreads ?? 0
      ),

      totalComments: Number(
        root.totalComments ?? 0
      ),

      interactions: root.events
        .map(
          mapZohoDetailEventToInteraction
        )
        .filter(
          (interaction) =>
            interaction.id &&
            interaction.timestamp
        )
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchAiMasterChronology(
  ticketId
) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!/^\d{10,30}$/.test(
    normalizedTicketId
  )) {
    throw new Error(
      "A valid internal Zoho ticket ID is required."
    );
  }

  const controller =
    new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    60000
  );

  try {
    const endpoint =
      `${appConfig.endpoints.aiMasterChronology}` +
      `?ticketId=${encodeURIComponent(
        normalizedTicketId
      )}`;

    const response = await fetch(
      buildApiUrl(endpoint),
      {
        method: "GET",

        headers: {
          Accept: "application/json"
        },

        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `Master chronology returned HTTP ${response.status}`
      );
    }

    const payload =
      await response.json();

    const root =
      Array.isArray(payload)
        ? payload[0]
        : payload;

    if (
      !root?.success ||
      !Array.isArray(root.chronology)
    ) {
      throw new Error(
        "Master chronology response was invalid."
      );
    }

    return root;
  } finally {
    clearTimeout(timeout);
  }
}

const dataRepository = {
  async getDashboardSnapshot() {
    try {
      return await fetchZohoSnapshot();
    } catch (error) {
      console.warn("Live Zoho feed unavailable. Using dummy data.", error);

      const reason =
        error?.name === "AbortError"
          ? "request timed out"
          : error?.message || "connection error";

      return cloneDummySnapshot(reason);
    }
  }
};

const state = {
  cases: [],
  zohoInitialLoading: true,
  veloxInitialLoading: true,
  casePage: 1,
  casePageSize: 10,

  unmatched: [],
  ingestion: [],

  veloxTranscripts: [],
  veloxPage: 1,
  veloxPageSize: 10,

  selectedVeloxId: null,


  // WhatsApp Chats
  whatsappConversations: [],
  whatsappPage: 1,
  whatsappPageSize: 10,
  selectedWhatsappId: null,
  whatsappLoading: false,
  whatsappError: null,


  relationshipFilter: "all",

  unrepliedCases: [],
  unrepliedCasesLoaded: false,
  unrepliedCasesLoading: false,
  unrepliedCasesError: "",

  childCases: [],
  childCasesLoaded: false,
  childCasesLoading: false,
  childCasesError: "",

  selectedCaseId: null,
  activeTimelineChannel: "all",
  dataMode: "dummy",
  dataMessage: "Waiting for data.",
  generatedAt: null,

  // Used for silent background updates.
  snapshotSignature: "",
  refreshInProgress: false,

  detailCache: new Map(),
  detailRequestSequence: 0,

  aiCaseGuidance: new Map(),
  aiCaseGuidanceRequestSequence: 0,

  aiCaseReports: new Map(),
  aiCaseReportRequestSequence: 0,

  aiMasterChronologies: new Map(),
  aiMasterChronologyRequestSequence: 0,

  aiCaseReportRequestSequence: 0,

  aiMasterChronologies: new Map(),
  aiMasterChronologyRequestSequence: 0,

  // Keep Ops UI choices during background refresh.
  preservedVeloxSearch: "",
  preservedVeloxSelection: [],
  expandedTimelineIds: new Set()
};

const elements = {
  sidebar: document.getElementById("sidebar"),
  menuButton: document.getElementById("menuButton"),
  globalSearch: document.getElementById("globalSearch"),
  toast: document.getElementById("toast"),
  environmentBadge: document.getElementById("environmentBadge"),
  dataSourceNotice: document.getElementById("dataSourceNotice"),
  dataSourceIcon: document.getElementById("dataSourceIcon"),
  dataSourceBadge: document.getElementById("dataSourceBadge"),
  dataSourceMessage: document.getElementById("dataSourceMessage"),
  navCaseCount: document.getElementById("navCaseCount"),
  navUnmatchedCount: document.getElementById("navUnmatchedCount"),
  lastUpdatedText: document.getElementById("lastUpdatedText"),
  ingestionUpdatedText: document.getElementById("ingestionUpdatedText"),
  kpiGrid: document.getElementById("kpiGrid"),
  ingestionKpis: document.getElementById("ingestionKpis"),
  caseSearch: document.getElementById("caseSearch"),

  caseCount: document.getElementById("caseCount"),
  unrepliedCount:
    document.getElementById("unrepliedCount"),
  caseTableBody: document.getElementById("caseTableBody"),
  casePriorityHeader:
    document.getElementById("casePriorityHeader"),
  casePrevPage:
    document.getElementById("casePrevPage"),

  caseNextPage:
    document.getElementById("caseNextPage"),

  casePageInfo:
    document.getElementById("casePageInfo"),

  casePageSize:
    document.getElementById("casePageSize"),
  unmatchedTableBody: document.getElementById("unmatchedTableBody"),
  unmatchedSummary: document.getElementById("unmatchedSummary"),
  ingestionTableBody: document.getElementById("ingestionTableBody"),
  backButton: document.getElementById("backButton"),
  caseHero: document.getElementById("caseHero"),
  timelineContainer: document.getElementById("timelineContainer"),

  aiSummaryTimeline:
    document.getElementById("aiSummaryTimeline"),

  timelineCount:
    document.getElementById("timelineCount"),

  ticketTableBody:
    document.getElementById("ticketTableBody"),
  aiPanel: document.getElementById("aiPanel"),
  caseRecord: document.getElementById("caseRecord"),

  caseMediaList:
    document.getElementById("caseMediaList"),

  caseMediaCount:
    document.getElementById("caseMediaCount"),
  navVeloxCount: document.getElementById("navVeloxCount"),
  veloxSummary: document.getElementById("veloxSummary"),
  veloxSearch: document.getElementById("veloxSearch"),
  veloxCount: document.getElementById("veloxCount"),
  veloxTableBody: document.getElementById("veloxTableBody"),
  veloxPrevPage:
    document.getElementById("veloxPrevPage"),

  veloxNextPage:
    document.getElementById("veloxNextPage"),

  veloxPageInfo:
    document.getElementById("veloxPageInfo"),

  veloxPageSize:
    document.getElementById("veloxPageSize"),
  veloxBackButton: document.getElementById("veloxBackButton"),
  veloxHero: document.getElementById("veloxHero"),
  veloxTranscriptContent: document.getElementById("veloxTranscriptContent"),
  veloxFileRecord: document.getElementById("veloxFileRecord")
};

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getVeloxValue(value) {
  const normalized =
    String(value ?? "").trim();

  return normalized || "Not available";
}

function formatVeloxDate(value) {
  const normalized =
    String(value ?? "").trim();

  if (!normalized) {
    return "Not available";
  }

  const formatted =
    formatTicketDate(normalized);

  return formatted === "—"
    ? "Not available"
    : formatted;
}

function formatVeloxCallDate(value) {
  const normalized =
    String(value ?? "").trim();

  if (!normalized) {
    return "Not available";
  }

  const date =
    new Date(`${normalized}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(
    "en-SG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }
  ).format(date);
}

function formatVeloxTranscript(value) {
  const text = String(value ?? "").trim();

  if (!text) {
    return `
      <div class="velox-speaker-text">
        Transcript content is not available.
      </div>
    `;
  }

  const pattern =
    /(\[Speaker\s+\d+\])/g;

  const parts =
    text.split(pattern);

  const blocks = [];

  for (
    let i = 0;
    i < parts.length;
    i++
  ) {
    const part =
      String(parts[i] ?? "").trim();

    if (!part) {
      continue;
    }

    if (
      /^\[Speaker\s+\d+\]$/.test(part)
    ) {
      const content =
        String(
          parts[i + 1] ?? ""
        ).trim();

      blocks.push(`
        <div class="velox-speaker-block">
          <div class="velox-speaker-label">
            ${escapeHtml(part)}
          </div>

          <div class="velox-speaker-text">
            ${escapeHtml(content)}
          </div>
        </div>
      `);

      i++;
    } else {
      blocks.push(`
        <div class="velox-speaker-block">
          <div class="velox-speaker-text">
            ${escapeHtml(part)}
          </div>
        </div>
      `);
    }
  }

  return blocks.join("");
}

function getVeloxPreview(
  value,
  limit = 130
) {
  const normalized =
    String(value ?? "")
      .replace(/\s+/g, " ")
      .trim();

  if (!normalized) {
    return "Transcript content not available.";
  }

  if (normalized.length <= limit) {
    return normalized;
  }

  return `${normalized
    .slice(0, limit)
    .trim()}…`;
}

function getLinkStatusLabel(matchState) {
  if (matchState === "high") {
    return "Linked";
  }

  if (matchState === "flagged") {
    return "Needs review";
  }

  return "Not evaluated";
}

function getLinkStatusClass(matchState) {
  if (matchState === "high") {
    return "green";
  }

  if (matchState === "flagged") {
    return "amber";
  }

  return "grey";
}

function getPriorityClass(priority) {
  const value =
    String(priority ?? "")
      .trim()
      .toLowerCase();

  if (value === "high") {
    return "priority-high";
  }

  if (value === "medium") {
    return "priority-medium";
  }

  if (value === "low") {
    return "priority-low";
  }

  return "grey";
}

function getLinkStatusText(caseItem) {
  if (
    caseItem.matchState === "not-evaluated" ||
    caseItem.matchConfidence === null
  ) {
    return "Not evaluated";
  }

  return `${getLinkStatusLabel(
    caseItem.matchState
  )} · ${caseItem.matchConfidence}%`;
}

function showToast(message) {
  clearTimeout(showToast.timer);
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2600);
}

function showView(viewName) {
  document.querySelectorAll(".view").forEach((view) => {
    view.classList.toggle("active", view.id === `view-${viewName}`);
  });

  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.view === viewName);
  });

  elements.sidebar.classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function formatCurrentTime() {
  return new Intl.DateTimeFormat("en-SG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Singapore"
  }).format(new Date());
}

function renderDataSourceStatus() {
  const isLive = state.dataMode === "live";

  elements.environmentBadge.textContent = isLive
    ? "Live Zoho Data"
    : "Dummy Data";
}


function renderKpis() {
  const primaryTickets = state.cases.filter(item =>
    String(item.associatedType || "")
      .trim()
      .toLowerCase() !== "child"
  );

  const isOpen = item =>
    String(item.status || "")
      .trim()
      .toLowerCase() === "open";

  const parentCount = primaryTickets.filter(item =>
    isOpen(item) &&
    String(item.associatedType || "")
      .trim()
      .toLowerCase() === "parent"
  ).length;

  const unlinkedCount = primaryTickets.filter(item =>
    isOpen(item) &&
    !String(item.associatedType || "").trim()
  ).length;

  // Child tickets load only when the Child tab is opened.
  const childCount = state.childCasesLoaded
    ? state.childCases.filter(isOpen).length
    : "—";

  const cards = [
    {
      label: "Open Parent Tickets",
      value: parentCount,
      foot: "Zoho Parent tickets"
    },
    {
      label: "Open Child Tickets",
      value: childCount,
      foot: state.childCasesLoaded
        ? "Zoho Child tickets"
        : "Count available after Child tickets load"
    },
    {
      label: "Open Unlinked Tickets",
      value: unlinkedCount,
      foot: "Tickets without Parent/Child association"
    }
  ];

  elements.kpiGrid.innerHTML = cards.map(card => `
    <div class="card kpi-card">
      <div class="kpi-label">${escapeHtml(card.label)}</div>
      <div class="kpi-value">${escapeHtml(card.value)}</div>
      <div class="kpi-foot">${escapeHtml(card.foot)}</div>
    </div>
  `).join("");
}


function getChannelLabel(channel) {
  const labels = {
    email: "@",
    whatsapp: "WA",
    velox: "V"
  };

  return labels[channel] ?? "?";
}

async function markReplyHandled(
  ticketId,
  eventId
) {
  const normalizedTicketId =
    String(ticketId || "").trim();

  const normalizedEventId =
    String(eventId || "").trim();

  if (
    !normalizedTicketId ||
    !normalizedEventId
  ) {
    showToast(
      "Unable to mark this message as handled."
    );

    return;
  }

  const response =
    await fetch(
      buildApiUrl(
        appConfig.endpoints
          .markReplyHandled
      ),
      {
        method: "POST",

        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          ticketId:
            normalizedTicketId,

          eventId:
            normalizedEventId
        })
      }
    );

  if (!response.ok) {
    throw new Error(
      `Mark handled returned HTTP ${response.status}`
    );
  }

  const caseItem =
    [...state.unrepliedCases, ...state.cases].find(
      (item) =>
        String(item.zohoTicketId || "").trim() ===
        normalizedTicketId
    );

  if (
    caseItem &&
    caseItem.latestIncomingEventId ===
    normalizedEventId
  ) {
    caseItem.needsReply = false;
  }

  // Remove the successfully handled email from Unreplied.
  state.unrepliedCases = state.unrepliedCases.filter(item =>
    !(
      String(item.zohoTicketId || "").trim() === normalizedTicketId &&
      String(item.latestIncomingEventId || "").trim() === normalizedEventId
    )
  );

  renderCaseTable();

  showToast(
    "Message marked as handled."
  );

}

function renderCaseTable() {

  if (state.zohoInitialLoading) {
    elements.caseCount.textContent = "Loading";

    elements.caseTableBody.innerHTML = `
      <tr>
        <td colspan="8">
          <div class="empty-state">
            Loading Zoho Cases...
          </div>
        </td>
      </tr>
    `;

    return;
  }

  const query = elements.caseSearch.value.trim().toLowerCase();
  const relationship =
    state.relationshipFilter || "all";

  const showPriority =
    relationship === "unreplied";

  if (elements.casePriorityHeader) {
    elements.casePriorityHeader.hidden =
      !showPriority;
  }

  if (elements.unrepliedCount) {
    elements.unrepliedCount.textContent =
      state.unrepliedCasesLoaded
        ? String(state.unrepliedCases.length)
        : "—";
  }

  const linkedZohoTicketIds =
    new Set(
      state.veloxTranscripts
        .filter(
          (transcript) =>
            String(
              transcript.linkStatus || ""
            ).toLowerCase() === "linked"
        )
        .flatMap(
          (transcript) =>
            Array.isArray(
              transcript.linkedZohoTickets
            )
              ? transcript.linkedZohoTickets
              : []
        )
        .map(
          (id) =>
            String(id ?? "").trim()
        )
        .filter(Boolean)
    );

  const linkedMasterCaseIds =
    new Set(
      state.veloxTranscripts
        .filter(
          (transcript) =>
            String(
              transcript.linkStatus || ""
            ).toLowerCase() === "linked"
        )
        .map(
          (transcript) =>
            String(
              transcript.linkedMasterCase ||
              ""
            ).trim()
        )
        .filter(Boolean)
    );

  const visibleCases =
    relationship === "unreplied"
      ? state.unrepliedCases
      : state.cases;

  const filtered = visibleCases.filter((item) => {
    const searchable = [
      item.id,
      item.zohoTicketId,
      item.patient,
      item.phone,
      item.email,
      item.client,
      item.location,
      item.caseTypeLabel,
      item.caseDescription,
      ...(item.tickets ?? []).map((ticket) => ticket.id),
      ...(item.tickets ?? []).map((ticket) => ticket.subject)
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const relationship =
      state.relationshipFilter;


    return searchable.includes(query)
      && (
        (
          relationship === "all" &&
          String(item.associatedType || "")
            .trim()
            .toLowerCase() !== "child"
        ) ||

        (
          relationship === "Parent" &&
          String(item.associatedType || "")
            .trim()
            .toLowerCase() === "parent"
        ) ||

        (
          relationship === "Child" &&
          String(item.associatedType || "")
            .trim()
            .toLowerCase() === "child"
        ) ||

        (
          relationship === "linked" &&
          Array.isArray(item.relatedTickets) &&
          item.relatedTickets.some(ticket => {
            const relatedId = String(ticket.ticketId || "").trim();
            const currentId = String(item.zohoTicketId || "").trim();
            const role = String(ticket.associatedType || "").trim().toLowerCase();

            return relatedId &&
              relatedId !== currentId &&
              (role === "parent" || role === "child");
          })
        ) ||

        (
          relationship === "unreplied" &&
          item.needsReply === true &&
          item.replyStateReady === true &&
          String(item.status ?? "")
            .trim()
            .toLowerCase() !== "closed"
        )

      );
  });


  if (
    relationship === "unreplied" &&
    (
      state.unrepliedCasesLoading ||
      (
        !state.unrepliedCasesLoaded &&
        !state.unrepliedCasesError
      )
    )
  ) {
    elements.caseCount.textContent = "Loading";

    elements.caseTableBody.innerHTML =
      '<tr><td colspan="8"><div class="empty-state">' +
      'Loading Unreplied tickets...' +
      '</div></td></tr>';

    return;
  }

  if (
    relationship === "unreplied" &&
    state.unrepliedCasesError
  ) {
    elements.caseCount.textContent = "—";

    elements.caseTableBody.innerHTML =
      '<tr><td colspan="8"><div class="empty-state">' +
      'Unable to load Unreplied tickets. Click Unreplied to retry.' +
      '</div></td></tr>';

    return;
  }

  if (
    (state.relationshipFilter === "Child" || state.relationshipFilter === "linked") &&
    state.childCasesLoading
  ) {
    elements.caseCount.textContent = "Loading";

    elements.caseTableBody.innerHTML =
      '<tr><td colspan="7"><div class="empty-state">Loading Child tickets...</div></td></tr>';

    return;
  }

  if (
    (state.relationshipFilter === "Child" || state.relationshipFilter === "linked") &&
    state.childCasesError
  ) {
    elements.caseCount.textContent = "—";

    elements.caseTableBody.innerHTML =
      '<tr><td colspan="7"><div class="empty-state">Unable to load Child tickets. Click Child to retry.</div></td></tr>';

    return;
  }

  elements.caseCount.textContent = filtered.length;

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        filtered.length /
        state.casePageSize
      )
    );

  if (state.casePage > totalPages) {
    state.casePage = totalPages;
  }

  if (state.casePage < 1) {
    state.casePage = 1;
  }

  const startIndex =
    (state.casePage - 1) *
    state.casePageSize;

  const endIndex =
    startIndex +
    state.casePageSize;

  const pagedCases =
    filtered.slice(
      startIndex,
      endIndex
    );

  elements.casePageInfo.textContent =
    `Page ${state.casePage} of ${totalPages}`;

  elements.casePrevPage.disabled =
    state.casePage <= 1;

  elements.caseNextPage.disabled =
    state.casePage >= totalPages;

  if (!filtered.length) {
    const tableColumnCount =
      showPriority ? 8 : 7;

    elements.caseTableBody.innerHTML =
      `<tr><td colspan="${tableColumnCount}"><div class="empty-state">No cases match the current filters.</div></td></tr>`;
    return;
  }

  elements.caseTableBody.innerHTML =
    pagedCases.map((item) => {
      const caseZohoTicketId =
        String(
          item.zohoTicketId || ""
        ).trim();

      const veloxLinkedCount =
        state.veloxTranscripts.filter(
          (transcript) => {

            if (
              String(
                transcript.linkStatus || ""
              ).toLowerCase() !== "linked"
            ) {
              return false;
            }

            const linkedTickets =
              Array.isArray(
                transcript.linkedZohoTickets
              )
                ? transcript.linkedZohoTickets
                : [];

            return linkedTickets.some(
              (ticketId) =>
                String(
                  ticketId || ""
                )
                  .replace(/^ZD-/i, "")
                  .trim() ===
                caseZohoTicketId
            );
          }
        ).length;

      const displayLinkText =
        veloxLinkedCount > 0
          ? `${veloxLinkedCount} Velox linked`
          : "Not Linked";

      const displayLinkClass =
        veloxLinkedCount > 0
          ? "green"
          : "grey";

      return `
    <tr data-case-id="${escapeHtml(item.id)}">
      <td>
        <div class="case-link">
          ${escapeHtml(item.id)}
          <span class="pill ${item.isDummy ? "amber" : "green"}">
            ${item.isDummy ? "DUMMY" : "LIVE"}
          </span>
        </div>

        <div class="primary-text">
          ${escapeHtml(item.patient)}

          ${item.associatedType
          ? `
                <span class="pill blue case-relationship-badge">
                  ${escapeHtml(item.associatedType)}
                </span>
              `
          : ""
        }
        </div>

        <div class="secondary-text">
          Zoho ID: ${escapeHtml(item.zohoTicketId || "—")}
        </div>

        <div class="secondary-text">
          ${escapeHtml(item.location)}
        </div>
      </td>
      
            <td>
        <div class="primary-text">${escapeHtml(item.caseTypeLabel)}</div>
        <div class="secondary-text">${escapeHtml(item.caseDescription)}</div>
      </td>

      <td>
        <div class="primary-text">${escapeHtml(item.updatedAt)}</div>
        <div class="secondary-text">${escapeHtml(item.updatedTime)}</div>

        ${state.relationshipFilter === "unreplied" &&
          item.needsReply === true &&
          item.latestIncomingEventId
          ? `
              <button
                type="button"
                class="media-view-button mark-reply-handled-button"
                data-mark-reply-handled
                data-ticket-id="${escapeHtml(item.zohoTicketId)}"
                data-event-id="${escapeHtml(item.latestIncomingEventId)}"
              >
                Mark handled
              </button>
            `
          : ""
        }
      </td>

      <td>
        <div class="primary-text">${escapeHtml(item.latestInteraction)}</div>
        <div class="secondary-text">${escapeHtml(item.latestInteractionNote)}</div>
      </td>

      <td>
        <div class="primary-text">
          ${Array.isArray(item.relatedTickets)
          ? item.relatedTickets.length
          : 0
        } tickets
        </div>
      </td>

      <td>
        <span class="pill ${displayLinkClass}">
          ${escapeHtml(displayLinkText)}
        </span>
      </td>

      <td>
        <div class="channel-stack">
          ${item.channels.map((channel) => `<span class="channel-icon" title="${escapeHtml(channel)}">${escapeHtml(getChannelLabel(channel))}</span>`).join("")}
        </div>
      </td>

      ${showPriority
          ? `
      <td>
        <span class="pill ${getPriorityClass(item.priority)}">
          ${escapeHtml(item.priority || "—")}
        </span>
      </td>
    `
          : ""
        }
        </tr>
  `}).join("");
}

function renderUnmatched() {
  if (elements.navUnmatchedCount) {
    elements.navUnmatchedCount.textContent =
      state.unmatched.length;
  }

  elements.unmatchedSummary.textContent =
    `${state.unmatched.length} items`;

  elements.unmatchedTableBody.innerHTML = state.unmatched.map((item) => `
    <tr>
      <td><div class="case-link">${escapeHtml(item.id)}</div><div class="secondary-text">${escapeHtml(item.source)}</div></td>
      <td>${escapeHtml(item.sender)}</td>
      <td>${escapeHtml(item.preview)}</td>
      <td>${item.possibleCase === "None" ? "None" : `<span class="case-link">${escapeHtml(item.possibleCase)}</span>`}</td>
      <td><span class="pill ${item.confidence >= 60 ? "amber" : "grey"}">${escapeHtml(item.confidence)}%</span></td>
      <td>${escapeHtml(item.signals)}</td>
      <td>${escapeHtml(item.received)}</td>
    </tr>
  `).join("");
}

function renderVeloxTable() {

  if (state.veloxInitialLoading) {
    elements.veloxCount.textContent = "Loading";

    elements.veloxTableBody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            Loading Velox Transcripts...
          </div>
        </td>
      </tr>
    `;

    return;
  }

  const query =
    elements.veloxSearch
      .value
      .trim()
      .toLowerCase();

  const filtered =
    state.veloxTranscripts.filter(
      (item) => {
        const searchable = [
          item.id,
          item.fileName,
          item.turboScribeZipName,
          item.participant,
          item.phone,
          item.email,
          item.callDate,
          item.linkedMasterCase,
          item.linkedZohoTicket,
          item.transcript
        ]
          .join(" ")
          .toLowerCase();

        return searchable.includes(query);
      }
    );

  elements.navVeloxCount.textContent =
    state.veloxTranscripts.length;

  elements.veloxSummary.textContent =
    `${state.veloxTranscripts.length} ` +
    `transcript${state.veloxTranscripts.length === 1
      ? ""
      : "s"
    }`;

  elements.veloxCount.textContent =
    filtered.length;

  const totalPages =
    Math.max(
      1,
      Math.ceil(
        filtered.length /
        state.veloxPageSize
      )
    );

  if (state.veloxPage > totalPages) {
    state.veloxPage = totalPages;
  }

  if (state.veloxPage < 1) {
    state.veloxPage = 1;
  }

  const startIndex =
    (state.veloxPage - 1) *
    state.veloxPageSize;

  const endIndex =
    startIndex +
    state.veloxPageSize;

  const pagedVelox =
    filtered.slice(
      startIndex,
      endIndex
    );

  elements.veloxPageInfo.textContent =
    `Page ${state.veloxPage} of ${totalPages}`;

  elements.veloxPrevPage.disabled =
    state.veloxPage <= 1;

  elements.veloxNextPage.disabled =
    state.veloxPage >= totalPages;

  if (!filtered.length) {
    elements.veloxTableBody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            No Velox transcripts match the current search.
          </div>
        </td>
      </tr>
    `;

    return;
  }

  elements.veloxTableBody.innerHTML =
    pagedVelox
      .map((item) => {
        const contact = [
          String(item.phone ?? "").trim(),
          String(item.email ?? "").trim()
        ]
          .filter(Boolean)
          .join(" · ") ||
          "Not available";

        const linkedRecord =
          Array.isArray(
            item.linkedZohoTickets
          ) &&
            item.linkedZohoTickets.length
            ? `${item.linkedZohoTickets.length} Zoho Case${item.linkedZohoTickets.length === 1
              ? ""
              : "s"
            } linked`
            : "Not linked";

        return `
          <tr
            data-velox-id="${escapeHtml(
          item.id
        )}"
            tabindex="0"
            role="button"
          >
            <td>
              <div class="case-link">
                ${escapeHtml(
          getVeloxValue(
            item.turboScribeZipName
          )
        )}
              </div>

              <div class="primary-text">
                ${escapeHtml(
          getVeloxValue(
            item.fileName
          )
        )}
              </div>

              <div class="secondary-text">
                ${escapeHtml(
          getVeloxPreview(
            item.transcript
          )
        )}
              </div>
            </td>

            <td>
              <div class="primary-text">
                ${escapeHtml(
          getVeloxValue(
            item.participant
          )
        )}
              </div>

              <div class="secondary-text">
                ${escapeHtml(item.id)}
              </div>
            </td>

            <td>
              ${escapeHtml(contact)}
            </td>

            <td>
              ${escapeHtml(
          formatVeloxCallDate(
            item.callDate
          )
        )}
            </td>

            <td>
              <span class="pill ${linkedRecord ===
            "Not linked"
            ? "grey"
            : "green"
          }">
                ${escapeHtml(
            linkedRecord
          )}
              </span>
            </td>

            <td>
              ${escapeHtml(
            formatVeloxDate(
              item.updatedAt
            )
          )}
            </td>
          </tr>
        `;
      })
      .join("");
}


function renderWhatsappTable() {
  const tbody =
    document.getElementById("whatsappTableBody");

  const searchInput =
    document.getElementById("whatsappSearch");

  const count =
    document.getElementById("whatsappCount");

  const summary =
    document.getElementById("whatsappSummary");

  const navCount =
    document.getElementById("navWhatsappCount");

  const pageInfo =
    document.getElementById("whatsappPageInfo");

  const prevButton =
    document.getElementById("whatsappPrevPage");

  const nextButton =
    document.getElementById("whatsappNextPage");

  if (!tbody) return;


  if (state.whatsappLoading &&
    state.whatsappConversations.length === 0) {

    if (count) count.textContent = "Loading";

    tbody.innerHTML = `
      <tr>
        <td colspan="7">
          <div class="empty-state">
            Loading WhatsApp Chats...
          </div>
        </td>
      </tr>
    `;

    return;
  }

  const conversations =
    state.whatsappConversations || [];

  const search =
    String(searchInput?.value || "")
      .trim()
      .toLowerCase();

  const filtered = conversations.filter((item) => {
    const searchable = [
      item.contactName,
      item.contactPhone,
      item.chatId,
      ...(item.contactNames || [])
    ].join(" ").toLowerCase();

    return searchable.includes(search);
  });

  const pageSize =
    Number(state.whatsappPageSize) || 10;

  const totalPages =
    Math.max(1, Math.ceil(filtered.length / pageSize));

  state.whatsappPage =
    Math.min(
      Math.max(1, state.whatsappPage || 1),
      totalPages
    );

  const start =
    (state.whatsappPage - 1) * pageSize;

  const pageRows =
    filtered.slice(start, start + pageSize);

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-SG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Singapore"
    }).format(date);
  };

  // Use DOM textContent to display imported data safely.
  const addCell = (row, value) => {
    const cell = document.createElement("td");
    cell.textContent = String(value ?? "");
    row.appendChild(cell);
  };

  tbody.replaceChildren();

  if (!pageRows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.className = "empty-state";

    cell.textContent = state.whatsappError
      ? `Unable to load WhatsApp conversations: ${state.whatsappError}`
      : "No WhatsApp conversations found.";

    row.appendChild(cell);
    tbody.appendChild(row);
  }

  for (const item of pageRows) {
    const row = document.createElement("tr");

    row.dataset.whatsappId = item.id;
    row.tabIndex = 0;
    row.setAttribute("role", "button");


    addCell(row, item.contactName || "Unknown contact");
    addCell(row, item.contactPhone || "—");
    addCell(row, item.messageCount ?? 0);
    addCell(row, formatDate(item.firstMessageAt));
    addCell(row, formatDate(item.lastMessageAt));

    // Linked Record
    const linkedRecords = Array.isArray(item.linkedZohoTickets)
      ? item.linkedZohoTickets.filter(Boolean)
      : [];

    addCell(
      row,
      linkedRecords.length > 0
        ? linkedRecords.join(", ")
        : "Not Linked"
    );

    addCell(row, item.source || "WhatsApp");


    tbody.appendChild(row);
  }

  if (count) count.textContent = filtered.length;

  if (summary) {
    summary.textContent =
      `${conversations.length} conversations`;
  }

  if (navCount) {
    navCount.textContent = conversations.length;
  }

  if (pageInfo) {
    pageInfo.textContent =
      `Page ${state.whatsappPage} of ${totalPages}`;
  }

  if (prevButton) {
    prevButton.disabled = state.whatsappPage <= 1;
  }

  if (nextButton) {
    nextButton.disabled =
      state.whatsappPage >= totalPages;
  }
}


function renderWhatsappDetail() {
  const conversation =
    state.whatsappConversations.find(
      item => item.id === state.selectedWhatsappId
    );

  if (!conversation) return;

  const hero =
    document.getElementById("whatsappHero");

  const chatContent =
    document.getElementById("whatsappChatContent");

  const fileRecord =
    document.getElementById("whatsappFileRecord");

  if (!hero || !chatContent || !fileRecord) return;

  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return String(value);
    }

    return new Intl.DateTimeFormat("en-SG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Singapore"
    }).format(date);
  }

  function addInfo(container, label, value) {
    const wrapper = document.createElement("div");
    const labelElement = document.createElement("div");
    const valueElement = document.createElement("div");

    labelElement.className = "info-label";
    labelElement.textContent = label;

    valueElement.className = "info-value";
    valueElement.textContent = String(value ?? "—");

    wrapper.append(labelElement, valueElement);
    container.appendChild(wrapper);
  }

  // Conversation heading
  hero.replaceChildren();

  const title = document.createElement("h1");
  title.textContent =
    conversation.contactName || "Unknown contact";

  const subtitle = document.createElement("p");
  subtitle.className = "hero-subtitle";
  subtitle.textContent =
    conversation.contactPhone ||
    conversation.chatId;

  const infoGrid = document.createElement("div");
  infoGrid.className = "hero-grid";

  addInfo(
    infoGrid,
    "Messages",
    conversation.messageCount
  );

  addInfo(
    infoGrid,
    "First Message",
    formatDate(conversation.firstMessageAt)
  );

  addInfo(
    infoGrid,
    "Last Message",
    formatDate(conversation.lastMessageAt)
  );

  hero.append(title, subtitle, infoGrid);

  // Conversation messages
  chatContent.replaceChildren();

  const messages = [...(conversation.messages || [])]
    .sort((a, b) =>
      new Date(a.timestamp).getTime() -
      new Date(b.timestamp).getTime()
    );

  if (!messages.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      "No messages are available for this conversation.";

    chatContent.appendChild(empty);
  }

  for (const message of messages) {
    const direction = String(
      message.direction || "incoming"
    ).toLowerCase();

    const wrapper = document.createElement("div");

    wrapper.className =
      "whatsapp-message " +
      (direction === "outgoing"
        ? "outgoing"
        : direction === "system"
          ? "system"
          : "incoming");

    const sender = document.createElement("div");
    sender.className = "whatsapp-message-sender";
    sender.textContent =
      message.sender || "Unknown sender";

    const body = document.createElement("div");
    body.className = "whatsapp-message-body";
    body.textContent = message.content || "";

    const timestamp = document.createElement("div");
    timestamp.className = "whatsapp-message-time";
    timestamp.textContent =
      formatDate(message.timestamp);

    wrapper.append(sender, body, timestamp);
    chatContent.appendChild(wrapper);
  }

  // Source information
  fileRecord.replaceChildren();

  addInfo(
    fileRecord,
    "Chat ID",
    conversation.chatId
  );

  addInfo(
    fileRecord,
    "Contact Phone",
    conversation.contactPhone || "Not available"
  );

  addInfo(
    fileRecord,
    "Contact Names",
    conversation.contactNames.join(", ") || "Not available"
  );

  addInfo(
    fileRecord,
    "Source",
    conversation.source
  );


  addInfo(
    fileRecord,
    "Last Synced",
    formatDate(conversation.syncedAt)
  );

  // Linked Zoho tickets with individual Unlink buttons
  const linkedSection = document.createElement("div");
  linkedSection.className = "whatsapp-linked-cases";

  const heading = document.createElement("h3");
  heading.textContent = "Linked Zoho Cases";
  linkedSection.appendChild(heading);

  const linkedTickets = conversation.linkedZohoTickets || [];

  if (!linkedTickets.length) {
    const empty = document.createElement("p");
    empty.textContent = "Not linked";
    linkedSection.appendChild(empty);
  }

  for (const ticketId of linkedTickets) {
    const item = document.createElement("div");
    item.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;" +
      "gap:12px;margin:8px 0;flex-wrap:wrap;";


    const ticketLabel = document.createElement("span");

    const linkedCase = state.cases.find(
      item =>
        String(item.zohoTicketId || "").trim() ===
        String(ticketId).trim()
    );

    const caseType = String(
      linkedCase?.associatedType || "Unknown"
    ).trim();

    const caseNumber = linkedCase?.id || `Zoho Ticket ${ticketId}`;

    const patientName = linkedCase?.patient || "";
    const ulinkCaseId = linkedCase?.ulinkSgCaseId || "";

    ticketLabel.style.cssText =
      "display:flex;flex-direction:column;gap:4px;" +
      "font-size:12px;min-width:0;";

    const title = document.createElement("strong");
    title.textContent = `${caseNumber} · ${caseType}`;

    const details = document.createElement("span");
    details.style.cssText =
      "font-size:11px;color:#64748b;";

    details.textContent = [
      patientName,
      ulinkCaseId && ulinkCaseId !== "-"
        ? ulinkCaseId
        : "",
      `Ticket ID: ${ticketId}`
    ].filter(Boolean).join(" · ");

    ticketLabel.append(title, details);

    const unlinkButton = document.createElement("button");
    unlinkButton.type = "button";
    unlinkButton.className = "media-view-button";
    unlinkButton.textContent = "Unlink";

    unlinkButton.addEventListener("click", async () => {
      if (!confirm(`Unlink Zoho ticket ${ticketId}?`)) return;

      unlinkButton.disabled = true;
      unlinkButton.textContent = "Unlinking...";

      try {
        const response = await fetch(
          buildApiUrl(appConfig.endpoints.whatsappManualLink),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json"
            },
            body: JSON.stringify({
              action: "unlink",
              chat_id: conversation.chatId,
              unlink_zoho_ticket: ticketId
            })
          }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || result.error || "Unlink failed."
          );
        }

        await loadWhatsappConversations();
        renderWhatsappDetail();

      } catch (error) {
        console.error("WhatsApp unlink failed:", error);
        alert(error.message);
        unlinkButton.disabled = false;
        unlinkButton.textContent = "Unlink";
      }
    });

    item.append(ticketLabel, unlinkButton);
    linkedSection.appendChild(item);
  }

  fileRecord.appendChild(linkedSection);

  populateWhatsappCaseSelect();
}


function populateWhatsappCaseSelect(searchQuery = "") {
  const select = document.getElementById(
    "whatsappManualCaseSelect"
  );

  if (!select) return;

  const query = searchQuery.trim().toLowerCase();

  const matchingCases = state.cases
    .filter(caseItem =>
      !caseItem.isDummy && caseItem.zohoTicketId
    )
    .filter(caseItem => {
      if (!query) return true;

      const searchable = [
        caseItem.id,
        caseItem.patient,
        caseItem.phone,
        caseItem.email,
        caseItem.zohoTicketId,
        ...(caseItem.tickets || []).map(ticket => ticket.id)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(query);
    });

  select.replaceChildren();

  for (const caseItem of matchingCases) {
    const option = document.createElement("option");

    option.value = caseItem.id;
    option.textContent = [
      caseItem.id,
      caseItem.patient,
      caseItem.tickets?.[0]?.id
    ].filter(Boolean).join(" · ");

    select.appendChild(option);
  }

  if (matchingCases.length === 0) {
    const option = document.createElement("option");
    option.textContent = "No matching Zoho Cases";
    option.disabled = true;
    select.appendChild(option);
  }
}

async function refreshVeloxData() {
  try {
    const transcripts =
      await fetchVeloxTranscripts();

    state.veloxTranscripts =
      transcripts;

    state.veloxInitialLoading = false;

    renderVeloxTable();
    renderCaseTable();

    if (state.selectedCaseId) {
      const selectedCase =
        state.cases.find(
          (item) =>
            item.id ===
            state.selectedCaseId
        );

      if (selectedCase) {
        renderTimeline(
          selectedCase
        );
      }
    }
  } catch (error) {
    state.veloxInitialLoading = false;

    console.error(
      "Velox transcript feed unavailable:",
      error
    );

    if (
      state.veloxTranscripts.length === 0
    ) {
      elements.navVeloxCount.textContent =
        "0";

      elements.veloxSummary.textContent =
        "Velox unavailable";

      elements.veloxCount.textContent =
        "0";

      elements.veloxTableBody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state">
              Unable to load Velox transcripts from Operi.
            </div>
          </td>
        </tr>
      `;
    }
  }
}

async function submitManualVeloxLink(
  veloxId,
  caseIds
) {
  const transcript =
    state.veloxTranscripts.find(
      (item) =>
        item.id === veloxId
    );

  if (!transcript) {
    throw new Error(
      "Velox transcript not found."
    );
  }

  const selectedCaseIds = [
    ...new Set(
      (Array.isArray(caseIds)
        ? caseIds
        : [caseIds]
      )
        .map(id => String(id).trim())
        .filter(Boolean)
    )
  ];

  if (!selectedCaseIds.length) {
    throw new Error(
      "At least one Zoho Case must be selected."
    );
  }

  const selectedCases =
    selectedCaseIds
      .map(caseId =>
        state.cases.find(
          item =>
            item.id === caseId
        )
      )
      .filter(Boolean);

  if (
    selectedCases.length !==
    selectedCaseIds.length
  ) {
    throw new Error(
      "One or more selected Zoho Cases could not be found."
    );
  }

  const zohoTicketIds =
    selectedCases
      .map(
        caseItem =>
          String(
            caseItem.zohoTicketId || ""
          ).trim()
      )
      .filter(Boolean);

  if (
    zohoTicketIds.length !==
    selectedCases.length
  ) {
    throw new Error(
      "One or more selected Zoho Cases has no ticket ID."
    );
  }

  const body =
    new URLSearchParams({
      action: "link",

      record_id:
        transcript.id,

      linked_master_case:
        selectedCases[0].id,

      linked_zoho_tickets:
        JSON.stringify(
          zohoTicketIds
        )
    });

  const response =
    await fetch(
      buildApiUrl(
        appConfig.endpoints
          .veloxManualLink
      ),
      {
        method: "POST",

        headers: {
          Accept:
            "application/json"
        },

        body
      }
    );

  if (!response.ok) {
    throw new Error(
      `Manual link returned HTTP ${response.status}`
    );
  }

  transcript.linkedMasterCase =
    selectedCases[0].id;

  transcript.linkedZohoTickets =
    zohoTicketIds;

  transcript.linkedZohoTicket =
    zohoTicketIds[0];

  transcript.linkStatus =
    "linked";

  transcript.linkMethod =
    "manual";

  transcript.linkReason =
    "Manually linked by Ops";

  await refreshVeloxData();
}

async function submitManualVeloxUnlink(
  veloxId
) {
  const transcript =
    state.veloxTranscripts.find(
      (item) =>
        item.id === veloxId
    );

  if (!transcript) {
    throw new Error(
      "Velox transcript not found."
    );
  }

  const body =
    new URLSearchParams({
      action:
        "unlink",

      record_id:
        transcript.id
    });

  const response =
    await fetch(
      buildApiUrl(
        appConfig.endpoints
          .veloxManualLink
      ),
      {
        method: "POST",

        headers: {
          Accept:
            "application/json"
        },

        body
      }
    );

  if (!response.ok) {
    throw new Error(
      `Manual unlink returned HTTP ${response.status}`
    );
  }

  transcript.linkedMasterCase =
    "";

  transcript.linkedZohoTicket =
    "";

  transcript.linkStatus =
    "not_linked";

  transcript.linkMethod =
    "manual";

  transcript.linkReason =
    "Manually unlinked by Ops";

  await refreshVeloxData();
}

async function submitManualVeloxTicketUnlink(
  veloxId,
  zohoTicketId
) {

  const transcript =
    state.veloxTranscripts.find(
      (item) =>
        item.id === veloxId
    );

  if (!transcript) {
    throw new Error(
      "Velox transcript not found."
    );
  }

  const normalizedTicketId =
    String(
      zohoTicketId || ""
    ).trim();

  if (!normalizedTicketId) {
    throw new Error(
      "Zoho ticket ID is required."
    );
  }

  const body =
    new URLSearchParams({
      action: "unlink",

      record_id:
        transcript.id,

      unlink_zoho_ticket:
        normalizedTicketId
    });

  const response =
    await fetch(
      buildApiUrl(
        appConfig.endpoints
          .veloxManualLink
      ),
      {
        method: "POST",

        headers: {
          Accept:
            "application/json"
        },

        body
      }
    );

  if (!response.ok) {
    throw new Error(
      `Manual ticket unlink returned HTTP ${response.status}`
    );
  }

  await refreshVeloxData();
}

function renderVeloxDetail(
  transcript
) {
  state.selectedVeloxId =
    transcript.id;

  const linkedZohoTickets =
    Array.isArray(
      transcript.linkedZohoTickets
    )
      ? transcript.linkedZohoTickets
        .map(id => String(id ?? "").trim())
        .filter(Boolean)
      : [];

  const isLinked =
    linkedZohoTickets.length > 0;

  elements.veloxHero.innerHTML = `
    <div class="hero-top">
      <div>
        <div class="hero-title-row">
          <h1>
            ${escapeHtml(
    getVeloxValue(
      transcript.turboScribeZipName
    )
  )}
          </h1>

          <span class="pill blue">
            VELOX TRANSCRIPT
          </span>

          <span class="pill grey">
            READ ONLY
          </span>
        </div>

        <div class="hero-subtitle">
  TXT file
  <strong>
          ${escapeHtml(
    getVeloxValue(
      transcript.fileName
    )
  )}
          </strong>
          · TurboScribe transcript
        </div>
      </div>

      <div
        style="
          display: flex;
          align-items: center;
          gap: 8px;
        "
      >
        <div
          style="
            display: flex;
            align-items: center;
            gap: 8px;
          "
        >
          <span class="pill ${isLinked
      ? "green"
      : "grey"
    }">
            ${isLinked
      ? `Linked · ${linkedZohoTickets.length} Zoho Case${linkedZohoTickets.length === 1 ? "" : "s"}`
      : "Not linked"
    }
          </span>
        </div>
      </div>
    </div>

    <div class="hero-grid">
      <div>
        <div class="info-label">
          Participant
        </div>

        <div class="info-value">
          ${escapeHtml(
      getVeloxValue(
        transcript.participant
      )
    )}
        </div>
      </div>

      <div>
        <div class="info-label">
          Phone
        </div>

        <div class="info-value">
          ${escapeHtml(
      getVeloxValue(
        transcript.phone
      )
    )}
        </div>
      </div>

      <div>
        <div class="info-label">
          Email
        </div>

        <div class="info-value">
          ${escapeHtml(
      getVeloxValue(
        transcript.email
      )
    )}
        </div>
      </div>

      <div>
        <div class="info-label">
          Call Date
        </div>

        <div class="info-value">
          ${escapeHtml(
      formatVeloxCallDate(
        transcript.callDate
      )
    )}
        </div>
      </div>

      <div class="info-label">
        Linked Zoho Cases
      </div>

      <div class="info-value">
        ${Array.isArray(
      transcript.linkedZohoTickets
    ) &&
      transcript.linkedZohoTickets.length
      ? transcript.linkedZohoTickets
        .map(
          (ticketId) => {

            const normalizedTicketId =
              String(
                ticketId || ""
              ).trim();

            const linkedCase =
              state.cases.find(
                (caseItem) =>
                  String(
                    caseItem.zohoTicketId || ""
                  ).trim() ===
                  normalizedTicketId
              );

            const displayCase =
              linkedCase?.id ||
              `ZD-${normalizedTicketId}`;

            return `
                      <div
                        style="
                          display:flex;
                          align-items:center;
                          justify-content:space-between;
                          gap:8px;
                          margin-bottom:6px;
                        "
                      >

                        <span>
                          ${escapeHtml(
              displayCase
            )}
                        </span>

                        <button
                          type="button"
                          class="media-view-button velox-unlink-ticket-button"
                          data-velox-id="${escapeHtml(
              transcript.id
            )}"
                          data-zoho-ticket-id="${escapeHtml(
              normalizedTicketId
            )}"
                        >
                          Unlink
                        </button>

                      </div>
                    `;
          }
        )
        .join("")
      : "Not linked"
    }
      </div>
      </div>
    </div>
  `;

  const transcriptText =
    String(
      transcript.transcript ?? ""
    ).trim() ||
    "Transcript content is not available.";

  elements.veloxTranscriptContent.innerHTML =
    formatVeloxTranscript(
      transcriptText
    );

  const recordRows = [
    [
      "TurboScribe export",
      getVeloxValue(
        transcript.turboScribeZipName
      )
    ],
    [
      "TXT filename",
      getVeloxValue(
        transcript.fileName
      )
    ],
    [
      "Velox record ID",
      getVeloxValue(
        transcript.id
      )
    ],
    [
      "Source",
      getVeloxValue(
        transcript.source
      )
    ],
    [
      "Last updated",
      formatVeloxDate(
        transcript.updatedAt
      )
    ],
    [
      "Participant",
      getVeloxValue(
        transcript.participant
      )
    ],
    [
      "Phone",
      getVeloxValue(
        transcript.phone
      )
    ],
    [
      "Email",
      getVeloxValue(
        transcript.email
      )
    ],
    [
      "Call date",
      formatVeloxCallDate(
        transcript.callDate
      )
    ],
    [
      "Zoho Case",
      getVeloxValue(
        transcript.linkedMasterCase
      )
    ],
    [
      "Zoho ticket",
      getVeloxValue(
        transcript.linkedZohoTicket
      )
    ]
  ];

  const caseOptions =
    state.cases
      .filter(
        (caseItem) =>
          !caseItem.isDummy &&
          caseItem.zohoTicketId
      )
      .map((caseItem) => {
        const searchText = [
          caseItem.id,
          caseItem.patient,
          caseItem.phone,
          caseItem.email,
          caseItem.zohoTicketId,
          ...(caseItem.tickets ?? [])
            .map((ticket) => ticket.id)
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return `
        <option
          value="${escapeHtml(
          caseItem.id
        )}"
          data-search="${escapeHtml(
          searchText
        )}"
        >
          ${escapeHtml(caseItem.id)}
          ·
          ${escapeHtml(caseItem.patient)}
          ·
          ${escapeHtml(
          caseItem.tickets?.[0]?.id || ""
        )}
        </option>
      `;
      })
      .join("");

  elements.veloxFileRecord.innerHTML =
    recordRows
      .map(
        ([label, value]) => `
        <div class="record-row">
          <span class="record-label">
            ${escapeHtml(label)}
          </span>

          <span class="record-value">
            ${escapeHtml(value)}
          </span>
        </div>
      `
      )
      .join("") +
    `
    <div class="velox-manual-link">
      <div class="velox-manual-link-title">
        Manual Case Link
      </div>

     <input
        id="veloxManualCaseSearch"
        type="search"
        placeholder="Search case ID, ticket, name, phone or email..."
      />

      <div class="velox-case-select-label">
        Select Zoho Cases
      </div>

      <select
        id="veloxManualCaseSelect"
        multiple
        size="6"
      >
        ${caseOptions}
      </select>

      <div class="velox-case-select-help">
        Hold Ctrl and click to select multiple cases.
      </div>

      <button
        class="media-view-button"
        id="veloxManualLinkButton"
        type="button"
        data-velox-id="${escapeHtml(
      transcript.id
    )}"
      >
        Link Selected Zoho Cases
      </button>
    </div>
  `;
}

function openVeloxTranscript(
  veloxId
) {
  const transcript =
    state.veloxTranscripts.find(
      (item) =>
        item.id === veloxId
    );

  if (!transcript) {
    showToast(
      "The selected transcript could not be found."
    );

    return;
  }

  renderVeloxDetail(transcript);
  showView("velox-detail");
}

function renderIngestion() {
  const activeSources = state.ingestion.filter((item) => item.statusClass === "green").length;
  const cards = [
    { label: "Data Sources", value: state.ingestion.length, foot: "Email · WhatsApp · AI · Velox" },
    { label: "Ready Sources", value: activeSources, foot: "Email and WhatsApp" },
    { label: "Average Processing Delay", value: "11s", foot: "Target: under 1 minute" },
    { label: "Failed Events", value: 0, foot: "Current integration status" }
  ];

  elements.ingestionKpis.innerHTML = cards.map((card) => `
    <div class="card kpi-card">
      <div class="kpi-label">${escapeHtml(card.label)}</div>
      <div class="kpi-value">${escapeHtml(card.value)}</div>
      <div class="kpi-foot">${escapeHtml(card.foot)}</div>
    </div>
  `).join("");

  elements.ingestionTableBody.innerHTML = state.ingestion.map((item) => `
    <tr>
      <td><div class="primary-text">${escapeHtml(item.source)}</div></td>
      <td><span class="pill ${escapeHtml(item.statusClass)}">${escapeHtml(item.status)}</span></td>
      <td>${escapeHtml(item.lastEvent)}</td>
      <td>${escapeHtml(item.delay)}</td>
      <td>${escapeHtml(item.reference)}</td>
      <td>${escapeHtml(item.method)}</td>
    </tr>
  `).join("");
}

function sortInteractions(interactions) {
  return [...interactions].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

function getMediaType(fileName, contentType = "") {
  const name =
    String(fileName ?? "")
      .toLowerCase();

  const mime =
    String(contentType ?? "")
      .toLowerCase();

  if (
    mime.startsWith("image/") ||
    /\.(jpg|jpeg|png|gif|webp|bmp|heic)$/i.test(name)
  ) {
    return "Image";
  }

  if (
    mime.startsWith("video/") ||
    /\.(mp4|mov|avi|mkv|webm)$/i.test(name)
  ) {
    return "Video";
  }

  if (
    mime.startsWith("audio/") ||
    /\.(mp3|wav|m4a|aac|ogg)$/i.test(name)
  ) {
    return "Audio";
  }

  if (
    mime.includes("pdf") ||
    /\.pdf$/i.test(name)
  ) {
    return "PDF";
  }

  if (
    /\.(doc|docx)$/i.test(name)
  ) {
    return "Word";
  }

  if (
    /\.(xls|xlsx|csv)$/i.test(name)
  ) {
    return "Spreadsheet";
  }

  return "Document";
}


function collectCaseMedia(caseItem) {
  const files = [];

  for (
    const interaction of
    caseItem.interactions ?? []
  ) {
    const detailedFiles =
      Array.isArray(
        interaction.attachmentFiles
      )
        ? interaction.attachmentFiles
        : [];

    if (detailedFiles.length) {
      for (const file of detailedFiles) {
        files.push({
          name:
            String(
              file.name ??
              "Unnamed file"
            ),

          id:
            String(
              file.id ?? ""
            ),

          url:
            String(
              file.url ?? ""
            ),

          contentType:
            String(
              file.contentType ?? ""
            ),

          size:
            file.size ?? null,

          ticketId:
            String(
              caseItem.zohoTicketId ?? ""
            ),

          parentId:
            String(
              interaction.id ?? ""
            ),

          parentType:
            interaction.eventType === "comment"
              ? "comment"
              : "thread",

          type:
            getMediaType(
              file.name,
              file.contentType
            ),

          interactionId:
            interaction.id ?? "",

          source:
            interaction.source ??
            "Zoho Desk",

          timestamp:
            interaction.timestamp ??
            ""
        });
      }

      continue;
    }

    /*
      Backward compatibility for records where
      only attachment filenames are available.
    */
    const attachmentNames =
      Array.isArray(
        interaction.attachments
      )
        ? interaction.attachments
        : [];

    for (const name of attachmentNames) {
      files.push({
        name: String(name),
        id: "",
        url: "",
        contentType: "",
        size: null,

        type:
          getMediaType(name),

        interactionId:
          interaction.id ?? "",

        source:
          interaction.source ??
          "Zoho Desk",

        timestamp:
          interaction.timestamp ??
          ""
      });
    }
  }

  return files;
}

function openCaseMedia(file) {
  if (!file.ticketId || !file.parentId || !file.id) {
    showToast(
      "This attachment does not have enough information to open."
    );
    return;
  }

  const params = new URLSearchParams({
    ticketId: file.ticketId,
    parentType: file.parentType,
    parentId: file.parentId,
    attachmentId: file.id,
    fileName: file.name
  });

  const url =
    buildApiUrl("/webhook/cms-media") +
    `?${params.toString()}`;

  window.open(url, "_blank", "noopener,noreferrer");
}

function renderCaseMedia(caseItem) {
  const files =
    collectCaseMedia(caseItem);

  elements.caseMediaCount.textContent =
    `${files.length} file${files.length === 1
      ? ""
      : "s"
    }`;

  if (!files.length) {
    elements.caseMediaList.innerHTML = `
      <div class="empty-state">
        No documents or media were found
        in this Case.
      </div>
    `;

    return;
  }

  elements.caseMediaList.innerHTML =
    files
      .map((file) => `
        <div class="media-item">
          <div class="media-file-icon">
            ${escapeHtml(
        getMediaIcon(file.type)
      )}
          </div>

          <div class="media-file-info">
            <div class="media-file-name">
              ${escapeHtml(file.name)}
            </div>

            <div class="media-file-meta">
              ${escapeHtml(file.type)}
              ·
              ${escapeHtml(
        file.source ||
        "Zoho Desk"
      )}
            </div>

            ${file.timestamp
          ? `
                  <div class="media-file-meta">
                    ${escapeHtml(
            formatTicketDate(
              file.timestamp
            )
          )}
                  </div>
                `
          : ""
        }
          </div>

          <button
  class="media-view-button"
  type="button"

  data-media-ticket-id="${escapeHtml(
          file.ticketId
        )}"

  data-media-parent-type="${escapeHtml(
          file.parentType
        )}"

  data-media-parent-id="${escapeHtml(
          file.parentId
        )}"

  data-media-attachment-id="${escapeHtml(
          file.id
        )}"

  data-media-file-name="${escapeHtml(
          file.name
        )}"
>
  View
</button>
        </div>
      `)
      .join("");
}


function getMediaIcon(type) {
  const icons = {
    PDF: "PDF",
    Image: "IMG",
    Video: "VID",
    Audio: "AUD",
    Word: "DOC",
    Spreadsheet: "XLS",
    Document: "FILE"
  };

  return icons[type] ?? "FILE";
}

function renderCaseDetail(caseItem) {
  const isRefreshingSameCase =
    state.selectedCaseId === caseItem.id;

  /*
    Preserve temporary Ops UI state only when
    the SAME case is being refreshed.

    If Ops opens another case, start clean.
  */
  if (isRefreshingSameCase) {
    const veloxSearch =
      document.getElementById(
        "caseManualVeloxSearch"
      );

    const veloxSelect =
      document.getElementById(
        "caseManualVeloxSelect"
      );

    if (veloxSearch) {
      state.preservedVeloxSearch =
        veloxSearch.value;
    }

    if (veloxSelect) {
      state.preservedVeloxSelection =
        Array.from(
          veloxSelect.selectedOptions || []
        )
          .map(
            option =>
              String(
                option.value || ""
              ).trim()
          )
          .filter(Boolean);
    }

    state.expandedTimelineIds =
      new Set(
        Array.from(
          document.querySelectorAll(
            ".timeline-entry .timeline-preview.expanded"
          )
        )
          .map(preview =>
            preview
              .closest(".timeline-entry")
              ?.dataset.interactionId
          )
          .filter(Boolean)
      );
  } else {
    state.preservedVeloxSearch = "";
    state.preservedVeloxSelection = [];
    state.expandedTimelineIds =
      new Set();
  }

  const activeTabBeforeRender =
    isRefreshingSameCase
      ? document.querySelector(".tab.active")
        ?.dataset.tab || "timeline"
      : "timeline";

  const isChildCase =
    String(
      caseItem?.associatedType ?? ""
    )
      .trim()
      .toLowerCase() === "child";

  const activeChannelBeforeRender =
    isRefreshingSameCase
      ? state.activeTimelineChannel
      : "all";

  const safeActiveTab =
    isChildCase &&
      activeTabBeforeRender === "ai-summary"
      ? "timeline"
      : activeTabBeforeRender;

  state.selectedCaseId = caseItem.id;
  state.activeTimelineChannel =
    activeChannelBeforeRender;

  window.dispatchEvent(
    new CustomEvent(
      "cms-case-changed",
      {
        detail: {
          caseId: caseItem.id,
          ticketId:
            caseItem.zohoTicketId || "",
          label:
            caseItem.id || "Case"
        }
      }
    )
  );

  const aiSummaryTab =
    document.getElementById(
      "aiSummaryTab"
    );

  if (aiSummaryTab) {
    aiSummaryTab.style.display =
      isChildCase
        ? "none"
        : "";
  }

  elements.caseHero.innerHTML = `
    <div class="hero-top">
      <div>
        <div class="hero-title-row">
          <h1>${escapeHtml(caseItem.patient)}</h1>
          <span class="pill ${caseItem.isDummy ? "amber" : "green"}">${caseItem.isDummy ? "DUMMY DATA" : "LIVE DATA"}</span>
          <span class="pill blue">${escapeHtml(caseItem.status)}</span>
        </div>
        <div class="hero-subtitle">
          Zoho Case <strong>${escapeHtml(caseItem.id)}</strong>
          · ${escapeHtml(caseItem.caseTypeLabel)}
          · ${escapeHtml(caseItem.location)}
          ${caseItem.associatedType
      ? ` · <strong>${escapeHtml(caseItem.associatedType)}</strong>`
      : ""}
          ${caseItem.ulinkSgCaseId
      ? ` · Case ID <strong>${escapeHtml(caseItem.ulinkSgCaseId)}</strong>`
      : ""}
        </div>
      </div>
      <div
        style="
          display: flex;
          align-items: center;
          gap: 8px;
        "
      >
        <span class="pill ${getLinkedVeloxInteractions(caseItem).length
      ? "green"
      : "grey"
    }">
          Velox Case link:
          ${escapeHtml(
      getLinkedVeloxInteractions(caseItem).length
        ? "Linked"
        : "Not Linked"
    )}
        </span>

        ${/^\d{10,30}$/.test(String(caseItem.zohoTicketId || "").trim())
      ? `
        <a
          class="media-view-button"
          href="https://desk.zoho.com/support/ulink/ShowHomePage.do#Cases/dv/${encodeURIComponent(String(caseItem.zohoTicketId).trim())}"
          target="_blank"
          rel="noopener noreferrer"
          style="text-decoration:none;"
        >
          Open in Zoho ↗
        </a>
      `
      : ""
    }
      </div>
    </div>

    <div class="linked-velox-case-section">

  <div class="info-label">
    Linked Velox Calls
  </div>

      <div class="linked-velox-list">

        ${getLinkedVeloxInteractions(caseItem).length
      ? getLinkedVeloxInteractions(caseItem)
        .map((velox) => {

          const transcript =
            state.veloxTranscripts.find(
              item =>
                item.id === velox.veloxId
            );

          const fileName =
            transcript?.fileName ||
            velox.title ||
            velox.veloxId;

          return `
                    <div class="linked-velox-row">

                      <div class="linked-velox-info">
                        <div class="linked-velox-name">
                          ${escapeHtml(fileName)}
                        </div>

                        <div class="linked-velox-meta">
                          ${escapeHtml(
            velox.time ||
            "Date not available"
          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        class="media-view-button case-velox-unlink-button"
                        data-velox-id="${escapeHtml(
            velox.veloxId
          )}"
                        data-zoho-ticket-id="${escapeHtml(
            caseItem.zohoTicketId
          )}"
                      >
                        Unlink
                      </button>

                    </div>
                  `;
        })
        .join("")
      : `
                <div class="secondary-text">
                  No linked Velox calls
                </div>
              `
    }

      </div>

    </div>


    <div class="linked-velox-case-section">
      <div class="info-label">
        Linked WhatsApp Chats
      </div>

      <div class="linked-velox-list">
        ${state.whatsappConversations
      .filter(chat =>
        (chat.linkedZohoTickets || []).includes(
          String(caseItem.zohoTicketId || "").trim()
        )
      )
      .map(chat => `
            <div class="linked-velox-row">
              <div class="linked-velox-info">
                <div class="linked-velox-name">
                  ${escapeHtml(chat.contactName || chat.chatId)}
                </div>
                <div class="linked-velox-meta">
                  ${escapeHtml(chat.contactPhone || "")}
                  · ${chat.messageCount} messages
                  · ${escapeHtml(chat.linkMethod || "auto")}
                </div>
              </div>
              <button
                type="button"
                class="media-view-button case-whatsapp-unlink-button"
                data-chat-id="${escapeHtml(chat.chatId)}"
                data-zoho-ticket-id="${escapeHtml(caseItem.zohoTicketId || "")}"
              >
                Unlink
              </button>
            </div>
          `)
      .join("") || `
            <div class="secondary-text">
              No linked WhatsApp chats
            </div>
          `}
      </div>
    </div>

    <div class="hero-grid">
      <div><div class="info-label">Client</div><div class="info-value">${escapeHtml(caseItem.client)}</div></div>
      <div><div class="info-label">Patient Phone</div><div class="info-value">${escapeHtml(caseItem.phone)}</div></div>
      <div><div class="info-label">Patient Email</div><div class="info-value">${escapeHtml(caseItem.email)}</div></div>
      <div><div class="info-label">Hospital</div><div class="info-value">${escapeHtml(caseItem.hospital)}</div></div>
      <div><div class="info-label">Admission / Visit</div><div class="info-value">${escapeHtml(caseItem.admissionDate)}</div></div>
    </div>
  `;

  renderTimeline(caseItem);

  if (!isChildCase) {
    renderAiSummaryTimeline(caseItem);
  }

  const relatedTickets =
    Array.isArray(caseItem.relatedTickets)
      ? caseItem.relatedTickets
      : [];

  elements.ticketTableBody.innerHTML =
    relatedTickets.length
      ? relatedTickets.map((ticket) => `
        <tr>
          <td>
            <span class="case-link">
              ZD-${escapeHtml(ticket.ticketNumber)}
            </span>
          </td>

          <td>
            <span class="pill blue">
              ${escapeHtml(ticket.associatedType || "Linked")}
            </span>
          </td>

          <td>
            ${escapeHtml(ticket.subject || "—")}
          </td>

          <td>
            <span class="pill blue">
              ${escapeHtml(ticket.status || "Unknown")}
            </span>
          </td>

          <td>
            ${/^\d{10,30}$/.test(String(ticket.ticketId || "").trim())
          ? `
        <a
          class="media-view-button"
          href="${escapeHtml(
            window.location.pathname +
            "?openTicket=" +
            encodeURIComponent(String(ticket.ticketId).trim())
          )}"
          target="_blank"
          rel="noopener noreferrer"
          style="text-decoration:none;"
        >
          Open ${escapeHtml(ticket.associatedType || "Linked")} Case ↗
        </a>

        <a
          class="media-view-button"
          href="https://desk.zoho.com/support/ulink/ShowHomePage.do#Cases/dv/${encodeURIComponent(String(ticket.ticketId).trim())}"
          target="_blank"
          rel="noopener noreferrer"
          style="text-decoration:none;"
        >
          Open in Zoho ↗
        </a>
      `
          : ""
        }
          </td>
        </tr>
      `).join("")
      : `
        <tr>
          <td colspan="5">
            <div class="empty-state">
              No linked Parent/Child tickets found.
            </div>
          </td>
        </tr>
      `;

  renderAiCaseGuidance(
    caseItem
  );

  const recordRows = [
    ["Master Case ID", caseItem.id],
    ["Zoho Ticket ID", caseItem.zohoTicketId],
    ["Ulink SG Case ID", caseItem.ulinkSgCaseId],
    ["Association", caseItem.associatedType],
    ["Case Status", caseItem.status],

    ["Patient Name", caseItem.patient],
    ["Date of Birth", caseItem.dateOfBirth],
    ["Nationality", caseItem.nationality],
    ["Phone", caseItem.phone],
    ["Email", caseItem.email],

    ["Hospital", caseItem.hospitalName],
    ["Doctor", caseItem.doctorName],
    ["Diagnosis", caseItem.diagnosis],
    ["Admission / Treatment", caseItem.admissionTreatmentDate],

    ["Contact ID", caseItem.contactId],
    ["Interactions", caseItem.interactions.length],
    ["Linked Tickets", caseItem.tickets.length]
  ];

  elements.caseRecord.innerHTML =
    recordRows
      .map(([label, value]) => `
      <div class="record-row">
        <span class="record-label">
          ${escapeHtml(label)}
        </span>

        <span class="record-value">
          ${escapeHtml(
        value === null ||
          value === undefined ||
          String(value).trim() === ""
          ? "Not available"
          : value
      )}
        </span>
      </div>
    `)
      .join("");

  renderCaseMedia(caseItem);

  const availableVeloxOptions =
    state.veloxTranscripts
      .filter((transcript) => {
        if (!transcript.id) {
          return false;
        }

        const currentZohoId =
          String(
            caseItem.zohoTicketId || ""
          ).trim();

        const currentMasterCase =
          String(
            caseItem.id || ""
          ).trim();

        const linkedZohoTickets =
          Array.isArray(
            transcript.linkedZohoTickets
          )
            ? transcript.linkedZohoTickets
            : [];

        const alreadyLinkedToThisCase =
          linkedZohoTickets.some(
            id =>
              String(id).trim() ===
              currentZohoId
          ) ||
          String(
            transcript.linkedMasterCase || ""
          ).trim() ===
          currentMasterCase;

        return !alreadyLinkedToThisCase;
      })
      .map((transcript) => {
        const searchText = [
          transcript.id,
          transcript.fileName,
          transcript.participant,
          transcript.phone,
          transcript.email,
          transcript.callDate
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return `
        <option
          value="${escapeHtml(
          transcript.id
        )}"
          data-search="${escapeHtml(
          searchText
        )}"
        >
          ${escapeHtml(
          transcript.fileName ||
          transcript.id
        )}
          ·
          ${escapeHtml(
          transcript.callDate ||
          "No date"
        )}
        </option>
      `;
      })
      .join("");

  document.getElementById("caseCommunicationLinks").innerHTML = `
  <div class="velox-manual-link">
    <div class="velox-manual-link-title">
      Link Selected Velox Calls
    </div>

    <input
  id="caseManualVeloxSearch"
      type="search"
      placeholder="Search filename, date, phone or email..."
    />

    <select
      id="caseManualVeloxSelect"
      multiple
      size="6"
    >
      <option value="" disabled>
        Select Velox transcript(s)...
      </option>

      ${availableVeloxOptions}
    </select>

    <div class="velox-case-select-help">
      Hold Ctrl and click to select multiple Velox transcripts.
    </div>

    <button
      class="media-view-button"
      id="caseManualVeloxLinkButton"
      type="button"
      data-case-id="${escapeHtml(
    caseItem.id
  )}"
    >
      Link Selected Velox Calls
    </button>
  </div>
`;


  // Zoho Case -> WhatsApp manual linking
  const currentZohoTicketId =
    String(caseItem.zohoTicketId || "").trim();

  const availableWhatsappOptions =
    state.whatsappConversations
      .filter(chat =>
        chat.chatId &&
        !(chat.linkedZohoTickets || []).includes(
          currentZohoTicketId
        )
      )
      .map(chat => {
        const name = chat.contactName || "Unknown contact";
        const phone = chat.contactPhone || "";
        const label = [
          name,
          phone,
          `${chat.messageCount || 0} messages`
        ].filter(Boolean).join(" · ");

        return `
          <option
            value="${escapeHtml(chat.chatId)}"
            data-search="${escapeHtml(
          [name, phone, chat.chatId]
            .join(" ")
            .toLowerCase()
        )}"
          >
            ${escapeHtml(label)}
          </option>
        `;
      })
      .join("");

  document.getElementById("caseCommunicationLinks").innerHTML += `
    <div class="velox-manual-link">
      <div class="velox-manual-link-title">
        Link WhatsApp Chats
      </div>

      <input
        id="caseManualWhatsappSearch"
        type="search"
        placeholder="Search WhatsApp name or phone..."
      />

      <select
        id="caseManualWhatsappSelect"
        multiple
        size="6"
      >
        ${availableWhatsappOptions}
      </select>

      <div class="velox-case-select-help">
        Hold Ctrl and click to select multiple chats.
      </div>

      <button
        class="media-view-button"
        id="caseManualWhatsappLinkButton"
        type="button"
        data-zoho-ticket-id="${escapeHtml(currentZohoTicketId)}"
      >
        Link Selected WhatsApp Chats
      </button>
    </div>
  `;

  const restoredVeloxSearch =
    document.getElementById(
      "caseManualVeloxSearch"
    );

  const restoredVeloxSelect =
    document.getElementById(
      "caseManualVeloxSelect"
    );

  /*
    Restore search text and rebuild the filtered
    dropdown exactly as it was before refresh.
  */
  if (restoredVeloxSearch) {
    restoredVeloxSearch.value =
      state.preservedVeloxSearch || "";

    if (state.preservedVeloxSearch) {
      restoredVeloxSearch.dispatchEvent(
        new Event("input", {
          bubbles: true
        })
      );
    }
  }

  /*
    Restore the actual selected transcript AFTER
    the search has rebuilt the dropdown.
  */
  if (
    restoredVeloxSelect &&
    Array.isArray(
      state.preservedVeloxSelection
    )
  ) {
    const preservedIds =
      new Set(
        state.preservedVeloxSelection
      );

    Array.from(
      restoredVeloxSelect.options
    ).forEach(
      option => {
        option.selected =
          preservedIds.has(
            option.value
          );
      }
    );
  }

  activateTab(safeActiveTab);

  document
    .querySelectorAll("#timelineFilters .segment")
    .forEach((segment) => {
      segment.classList.toggle(
        "active",
        segment.dataset.channel ===
        state.activeTimelineChannel
      );
    });
}

function getStrongIdentifiers(interaction, caseItem) {
  if (interaction.source.includes("Zoho")) return "Ticket ID / thread reference";
  if (interaction.channel === "whatsapp") return `Phone ${caseItem.phone}`;
  if (interaction.channel === "document") return "Parent ticket relationship";
  return "Case reference";
}

function formatTimelineContent(value) {
  let text = String(value ?? "");

  // Remove invisible / zero-width characters
  // often found in newsletters and copied HTML.
  text = text
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();

  if (!text) {
    return "No readable content was returned.";
  }

  // Preserve existing line breaks where available.
  text = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]*\n[ \t]*/g, "\n");

  // Add separation around common email sections.
  text = text
    .replace(
      /\s+(?=(?:View in browser|Great news|What's On|For Enquiries|Follow us|If you wish to unsubscribe)\b)/gi,
      "\n\n"
    )
    .replace(
      /\s+(?=(?:Date|Promo code|Email|Phone|WhatsApp|Whats App|Contact Number|Company Name|Number of Participants|Preferred Activities)\s*:)/gi,
      "\n"
    )
    .replace(
      /\s+(?=Book here\b)/gi,
      "\n"
    );

  // Break long plain-text email bodies into readable paragraphs.
  if (!text.includes("\n\n")) {
    text = text.replace(
      /([.!?])\s+(?=[A-Z])/g,
      "$1\n\n"
    );
  }

  return text
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function getLinkedVeloxInteractions(
  caseItem
) {
  const caseMasterId =
    String(
      caseItem.id ?? ""
    ).trim();

  const caseZohoId =
    String(
      caseItem.zohoTicketId ?? ""
    ).trim();

  const caseTicketNumbers =
    (caseItem.tickets ?? [])
      .map(
        (ticket) =>
          String(
            ticket.id ?? ""
          )
            .replace(/^ZD-/i, "")
            .trim()
      )
      .filter(Boolean);

  return state.veloxTranscripts
    .filter((transcript) => {
      if (
        String(
          transcript.linkStatus ?? ""
        ).toLowerCase() !== "linked"
      ) {
        return false;
      }

      const linkedMasterCase =
        String(
          transcript.linkedMasterCase ?? ""
        ).trim();

      const linkedZohoTickets =
        Array.isArray(
          transcript.linkedZohoTickets
        )
          ? transcript.linkedZohoTickets
          : [];

      const normalizedZohoTickets =
        linkedZohoTickets
          .map(
            (id) =>
              String(id ?? "")
                .replace(/^ZD-/i, "")
                .trim()
          )
          .filter(Boolean);

      const masterCaseMatches =
        linkedMasterCase &&
        caseMasterId &&
        linkedMasterCase ===
        caseMasterId;

      const zohoIdMatches =
        caseZohoId &&
        normalizedZohoTickets.includes(
          caseZohoId
        );

      const ticketNumberMatches =
        caseTicketNumbers.some(
          (ticketNumber) =>
            normalizedZohoTickets.includes(
              ticketNumber
            )
        );

      return (
        masterCaseMatches ||
        zohoIdMatches ||
        ticketNumberMatches
      );
    })
    .map((transcript) => {
      const callDate =
        String(
          transcript.callDate ?? ""
        ).trim();

      const timestamp =
        callDate
          ? `${callDate}T00:00:00+08:00`
          : transcript.updatedAt ||
          new Date(0).toISOString();

      return {
        id: transcript.id,

        channel: "velox",

        party:
          transcript.participant ||
          "Caller",

        time:
          callDate
            ? formatVeloxCallDate(
              callDate
            )
            : "Not available",

        timestamp,

        source:
          "Operi / TurboScribe",

        title:
          transcript.fileName ||
          "Velox call transcript",

        content:
          transcript.transcript ||
          "Transcript content is not available.",

        confidence: null,

        signals:
          transcript.linkReason ||
          (
            transcript.linkMethod ===
              "manual"
              ? "Manually linked to this case"
              : "Automatically linked by exact identifier"
          ),

        attachments: [],

        veloxId:
          transcript.id
      };
    });
}

function renderMasterChronology(caseItem) {
  elements.timelineContainer.classList.add(
    "master-chronology-mode"
  );

  const ticketId =
    String(
      caseItem?.zohoTicketId || ""
    ).trim();

  if (!ticketId) {
    elements.timelineCount.textContent = "0";

    elements.timelineContainer.innerHTML = `
      <div class="empty-state">
        Chronology is not available because
        this case has no Zoho ticket ID.
      </div>
    `;

    return;
  }

  const cached =
    state.aiMasterChronologies.get(
      ticketId
    );

  if (!cached) {
    elements.timelineCount.textContent = "—";

    elements.timelineContainer.innerHTML = `
      <div class="ai-case-report-loading">
        <div class="ai-case-report-spinner"></div>

        <div>
          <div class="ai-case-report-loading-title">
            Building Chronology...
          </div>

          <div class="ai-case-report-loading-copy">
            AI is reading the complete case history
            and arranging the important developments
            in chronological order.
          </div>
        </div>
      </div>
    `;

    generateAiMasterChronology(
      caseItem
    );

    return;
  }

  if (cached.status === "loading") {
    elements.timelineCount.textContent = "—";

    elements.timelineContainer.innerHTML = `
      <div class="ai-case-report-loading">
        <div class="ai-case-report-spinner"></div>

        <div>
          <div class="ai-case-report-loading-title">
            Building Chronology...
          </div>

          <div class="ai-case-report-loading-copy">
            Reading emails, comments and linked
            Operi calls together.
          </div>
        </div>
      </div>
    `;

    return;
  }

  if (cached.status === "error") {
    elements.timelineCount.textContent = "0";

    elements.timelineContainer.innerHTML = `
      <div class="ai-case-report-error">
        <strong>
          Unable to generate Chronology.
        </strong>

        <div>
          ${escapeHtml(
      cached.message ||
      "Please try again."
    )}
        </div>

        <button
          class="media-view-button master-chronology-retry"
          type="button"
        >
          Try again
        </button>
      </div>
    `;

    return;
  }

  const chronology =
    Array.isArray(cached.chronology)
      ? cached.chronology
      : [];

  elements.timelineCount.textContent =
    chronology.length;

  const chronologyHtml =
    chronology
      .map((item) => {

        const sourceRefs =
          Array.isArray(item.sourceRefs)
            ? item.sourceRefs
            : [];

        const sourceButtonsHtml =
          sourceRefs
            .filter(
              sourceRef =>
                String(
                  sourceRef?.sourceId || ""
                ).trim()
            )
            .map(
              sourceRef => `
        <button
          type="button"
          class="chronology-source-button"
          data-chronology-source-id="${escapeHtml(
                sourceRef.sourceId || ""
              )}"
          data-chronology-channel="${escapeHtml(
                sourceRef.channel || ""
              )}"
          data-chronology-ticket-id="${escapeHtml(
                sourceRef.ticketId || ""
              )}"
          data-chronology-ticket-number="${escapeHtml(
                sourceRef.ticketNumber || ""
              )}"
        >
          ${escapeHtml(
                getChronologySourceButtonLabel(
                  sourceRef
                )
              )}
        </button>
      `
            )
            .join("");

        return `
        <article
          class="chronology-entry chronology-${escapeHtml(
          item.status || "information"
        )}"
        >

          <div class="chronology-title">
            ${escapeHtml(
          formatChronologyRange(item)
        )}
            — 
            ${escapeHtml(
          item.actor || "Not identified"
        )}
          </div>

          <div class="chronology-action">
            ${escapeHtml(item.title || "")}
          </div>

          <div class="chronology-copy">
            ${escapeHtml(item.summary || "")}
          </div>

          ${item.source
            ? `
            <div class="chronology-source">
              ${escapeHtml(item.source)}
            </div>
          `
            : ""
          }

          ${sourceButtonsHtml
            ? `
              <div class="chronology-source-actions">
                ${sourceButtonsHtml}
              </div>
            `
            : ""
          }

        </article>
        `;
      })
      .join("");

  const caseOverview =
    cached.caseOverview &&
      typeof cached.caseOverview === "object"
      ? cached.caseOverview
      : {};

  const assistanceInvolved =
    Array.isArray(
      caseOverview.assistanceInvolved
    )
      ? caseOverview.assistanceInvolved
      : [];

  const caseOverviewHtml = `
  <div class="chronology-overview-grid">

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        Client
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview.clientName ||
    "Not available"
  )}
      </div>
    </div>

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        First Contact Date
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview.firstContactDate ||
    "Not available"
  )}
      </div>
    </div>

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        First Contact From
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview.firstContactFrom ||
    "Not confirmed"
  )}
      </div>
    </div>

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        Patient / Member
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview.patientMember ||
    "Not available"
  )}
      </div>
    </div>

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        Location
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview.location ||
    "Not available"
  )}
      </div>
    </div>

    <div class="chronology-overview-item">
      <div class="chronology-overview-label">
        Admission / Incident / Appointment
      </div>
      <div class="chronology-overview-value">
        ${escapeHtml(
    caseOverview
      .admissionIncidentOrAppointmentDate ||
    "Not available"
  )}
      </div>
    </div>

  </div>

  <div class="chronology-overview-block">
    <div class="chronology-overview-label">
      Assistance Involved
    </div>

    ${assistanceInvolved.length
      ? `
          <ul class="chronology-overview-list">
            ${assistanceInvolved
        .map(
          item => `
                  <li>
                    ${escapeHtml(item)}
                  </li>
                `
        )
        .join("")}
          </ul>
        `
      : `
          <div class="chronology-overview-value">
            Not available
          </div>
        `
    }
  </div>

  <div class="chronology-overview-block">
    <div class="chronology-overview-label">
      Case Summary
    </div>
    <div class="chronology-overview-value">
      ${escapeHtml(
      caseOverview.caseSummary ||
      "Not available"
    )}
    </div>
  </div>

  <div class="chronology-overview-block">
    <div class="chronology-overview-label">
      Current Situation
    </div>
    <div class="chronology-overview-value">
      ${escapeHtml(
      caseOverview.currentSituation ||
      "Not available"
    )}
    </div>
  </div>
`;

  elements.timelineContainer.innerHTML = `
    <div class="master-chronology">

      <section class="chronology-summary-section">
        <div class="chronology-section-label">
          CASE OVERVIEW
        </div>

        <div class="chronology-summary-copy">
          ${caseOverviewHtml}
        </div>
      </section>

      <div class="chronology-heading">
        CASE CHRONOLOGY
      </div>

      <div class="chronology-events">
        ${chronologyHtml || `
          <div class="empty-state">
            No chronology events were generated.
          </div>
        `}
      </div>
  `;
}

function getChronologySourceButtonLabel(
  sourceRef
) {
  const channel =
    String(
      sourceRef?.channel || ""
    )
      .trim()
      .toLowerCase();

  const labels = {
    email: "Email",
    comment: "Comment",
    whatsapp: "WhatsApp",
    velox: "Operi Call"
  };

  const sourceLabel =
    labels[channel] || "Source";

  const ticketNumber =
    String(
      sourceRef?.ticketNumber || ""
    ).trim();

  return ticketNumber
    ? `View ${sourceLabel} · ZD-${ticketNumber}`
    : `View ${sourceLabel}`;
}


function activateTimelineChannel(channel) {
  document
    .querySelectorAll(
      "#timelineFilters .segment"
    )
    .forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.channel === channel
      );
    });

  state.activeTimelineChannel =
    channel;
}


function findTimelineInteraction(
  container,
  interactionId
) {
  const normalizedId =
    String(interactionId || "").trim();

  if (!container || !normalizedId) {
    return null;
  }

  return Array.from(
    container.querySelectorAll(
      "[data-interaction-id]"
    )
  ).find(
    element =>
      String(
        element.dataset.interactionId || ""
      ).trim() === normalizedId
  ) || null;
}


function highlightTimelineSource(element) {
  if (!element) {
    return;
  }

  element.classList.add(
    "chronology-source-highlight"
  );

  element.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });

  window.setTimeout(
    () => {
      element.classList.remove(
        "chronology-source-highlight"
      );
    },
    4000
  );
}


async function loadChronologyTicketGroup(
  group,
  ticketId,
  channel
) {
  const detail =
    await fetchZohoTicketDetail(
      ticketId
    );

  const interactions =
    Array.isArray(detail.interactions)
      ? detail.interactions
      : [];

  state.detailCache.set(
    ticketId,
    {
      interactions,
      totalThreads:
        detail.totalThreads,
      totalComments:
        detail.totalComments
    }
  );

  const filtered =
    channel === "email"
      ? interactions.filter(
        item =>
          item.channel === "email" ||
          item.channel === "comment"
      )
      : interactions.filter(
        item =>
          item.channel === channel
      );

  const content =
    group.querySelector(
      ".timeline-ticket-group-content"
    );

  if (content) {
    content.innerHTML =
      renderTimelineInteractions(
        filtered
      );
  }

  group.dataset.ticketGroupLoaded =
    "true";

  const count =
    group.querySelector(
      ".timeline-group-count"
    );

  if (count) {
    count.textContent =
      filtered.length;
  }

  elements.timelineCount.textContent =
    document.querySelectorAll(
      "#timelineContainer .timeline-entry"
    ).length;
}


async function navigateToChronologySource(
  sourceRef
) {
  const selectedCase =
    state.cases.find(
      item =>
        item.id ===
        state.selectedCaseId
    );

  if (!selectedCase) {
    showToast(
      "Unable to identify the current case."
    );
    return;
  }

  const sourceId =
    String(
      sourceRef?.sourceId || ""
    ).trim();

  const sourceChannel =
    String(
      sourceRef?.channel || ""
    )
      .trim()
      .toLowerCase();

  /*
    OPERI CALL
  */
  if (sourceChannel === "velox") {
    activateTimelineChannel(
      "velox"
    );

    renderTimeline(
      selectedCase
    );

    await new Promise(
      resolve =>
        requestAnimationFrame(resolve)
    );

    const interaction =
      findTimelineInteraction(
        elements.timelineContainer,
        sourceId
      );

    if (!interaction) {
      showToast(
        "The Operi call source could not be located."
      );
      return;
    }

    const group =
      interaction.closest(
        ".timeline-ticket-group"
      );

    if (group) {
      group.open = true;
    }

    highlightTimelineSource(
      interaction
    );

    return;
  }


  /*
    EMAIL / COMMENT / WHATSAPP

    Comments appear under Email.
  */
  const timelineChannel =
    sourceChannel === "whatsapp"
      ? "whatsapp"
      : "email";

  activateTimelineChannel(
    timelineChannel
  );

  /*
    Use the normal timeline renderer so
    Master Chronology mode is removed
    before showing Email / WhatsApp.
  */
  renderTimeline(
    selectedCase
  );

  await new Promise(
    resolve =>
      requestAnimationFrame(resolve)
  );


  const ticketId =
    String(
      sourceRef?.ticketId || ""
    ).trim();

  if (!ticketId) {
    showToast(
      "The source ticket could not be identified."
    );
    return;
  }


  const group =
    Array.from(
      document.querySelectorAll(
        "#timelineContainer .timeline-ticket-group"
      )
    ).find(
      element =>
        String(
          element.dataset.ticketGroupId ||
          ""
        ).trim() === ticketId
    );

  if (!group) {
    showToast(
      "The Parent/Child ticket could not be located."
    );
    return;
  }

  group.open = true;


  /*
    Child ticket history may not have been
    loaded yet. Load it automatically.
  */
  if (
    group.dataset.ticketGroupLoaded !==
    "true"
  ) {
    try {
      await loadChronologyTicketGroup(
        group,
        ticketId,
        timelineChannel
      );
    } catch (error) {
      console.error(
        "Unable to load chronology source:",
        error
      );

      showToast(
        "Unable to load the source interaction."
      );

      return;
    }
  }


  let interaction =
    findTimelineInteraction(
      group,
      sourceId
    );


  /*
    Parent history might be cached but stale.
    Refresh once if the exact source isn't found.
  */
  if (!interaction) {
    try {
      await loadChronologyTicketGroup(
        group,
        ticketId,
        timelineChannel
      );

      interaction =
        findTimelineInteraction(
          group,
          sourceId
        );
    } catch {
      // handled below
    }
  }


  if (!interaction) {
    showToast(
      "The ticket was opened, but the exact source interaction could not be located."
    );

    group.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    return;
  }


  highlightTimelineSource(
    interaction
  );
}


function renderWhatsappTimeline(caseItem) {
  const ticketId = String(
    caseItem.zohoTicketId || ""
  ).trim();

  const linkedChats = state.whatsappConversations.filter(
    chat =>
      (chat.linkedZohoTickets || [])
        .map(String)
        .includes(ticketId)
  );

  elements.timelineContainer.classList.remove(
    "master-chronology-mode"
  );

  const totalMessages = linkedChats.reduce(
    (total, chat) =>
      total + (chat.messages || []).length,
    0
  );

  elements.timelineCount.textContent = totalMessages;

  if (!linkedChats.length) {
    elements.timelineContainer.innerHTML = `
      <div class="empty-state">
        No linked WhatsApp conversations found.
      </div>
    `;
    return;
  }

  elements.timelineContainer.innerHTML =
    linkedChats.map((chat, index) => {
      const fileName =
        chat.sourceZipNames?.[0] ||
        `WhatsApp Chat - ${chat.contactPhone || chat.chatId}.zip`;

      const interactions = [...(chat.messages || [])]
        .sort((a, b) =>
          new Date(a.timestamp).getTime() -
          new Date(b.timestamp).getTime()
        )
        .map((message, messageIndex) => ({
          id: `${chat.chatId}-${messageIndex}`,
          channel: "whatsapp",
          party: message.sender || "Unknown sender",
          time: formatTicketDate(message.timestamp),
          timestamp: message.timestamp,
          source: fileName,
          title:
            message.direction === "outgoing"
              ? "Outgoing WhatsApp message"
              : message.direction === "system"
                ? "WhatsApp system message"
                : "Incoming WhatsApp message",
          content: message.content || "",
          attachments: []
        }));

      return `
        <details
          class="timeline-ticket-group"
          ${index === 0 ? "open" : ""}
        >
          <summary>
            <span>
              ${escapeHtml(
        chat.contactName || chat.contactPhone || chat.chatId
      )}
              · ${escapeHtml(fileName)}
            </span>

            <span class="timeline-group-count">
              ${interactions.length} messages
            </span>
          </summary>

          <div class="timeline-ticket-group-content">
            <div class="secondary-text">
              ${escapeHtml(chat.contactPhone || "")}
              · ${escapeHtml(chat.linkMethod || "auto")}
              link
            </div>
            
            <div style="
              display:flex;
              flex-direction:column;
              gap:12px;
              padding:14px;
              background:#f4f7fa;
              border-radius:10px;
            ">
              ${interactions.map(item => {
        const direction =
          item.title.startsWith("Outgoing") ? "outgoing" :
            item.title.startsWith("WhatsApp system") ? "system" :
              "incoming";

        const isOutgoing = direction === "outgoing";
        const isSystem = direction === "system";

        return `
                  <div style="
                    display:flex;
                    justify-content:${isSystem ? "center" :
            isOutgoing ? "flex-end" : "flex-start"
          };
                    width:100%;
                  ">
                    <div style="
                      max-width:85%;
                      min-width:0;
                      padding:10px 12px;
                      border-radius:10px;
                      background:${isSystem ? "#e8edf2" :
            isOutgoing ? "#e4f6ed" : "#ffffff"
          };
                      border:1px solid ${isSystem ? "#d8e0e8" :
            isOutgoing ? "#c8e8d8" : "#dce4ed"
          };
                      overflow-wrap:anywhere;
                    ">
                      <div style="
                        font-weight:600;
                        font-size:12px;
                        margin-bottom:6px;
                      ">
                        ${escapeHtml(item.party)}
                      </div>

                      <div style="
                        font-size:12px;
                        line-height:1.6;
                        white-space:pre-wrap;
                        overflow-wrap:anywhere;
                      ">${escapeHtml(item.content)}</div>

                      <div style="
                        font-size:10px;
                        color:#64748b;
                        text-align:right;
                        margin-top:8px;
                      ">
                        ${escapeHtml(item.time)}
                      </div>
                    </div>
                  </div>
                `;
      }).join("")}
            </div>

          </div>
        </details>
      `;
    }).join("");
}

function renderTimeline(caseItem) {
  const isChild =
    String(
      caseItem.associatedType ?? ""
    ).trim().toLowerCase() === "child";

  /*
    ALL:
    Parent / unidentified case = Master Chronology.
    Child case = show a message instead.
  */
  if (
    state.activeTimelineChannel === "all"
  ) {
    if (isChild) {
      elements.timelineContainer.classList.remove(
        "master-chronology-mode"
      );

      elements.timelineCount.textContent = "0";

      elements.timelineContainer.innerHTML = `
        <div class="empty-state">
          Complete chronology is available under the Parent ticket.
        </div>
      `;

      return;
    }

    renderMasterChronology(caseItem);
    return;
  }

  elements.timelineContainer.classList.remove(
    "master-chronology-mode"
  );


  if (state.activeTimelineChannel === "whatsapp") {
    renderWhatsappTimeline(caseItem);
    return;
  }

  if (state.activeTimelineChannel === "email") {
    renderGroupedTicketTimeline(caseItem, "email");
    return;
  }


  if (
    state.activeTimelineChannel === "velox"
  ) {
    renderGroupedVeloxTimeline(
      caseItem
    );

    return;
  }

  elements.timelineCount.textContent = "0";

  elements.timelineContainer.innerHTML = `
    <div class="empty-state">
      No interactions found.
    </div>
  `;
}

async function renderGroupedTicketTimeline(
  caseItem,
  channel
) {
  const currentTicketId =
    String(
      caseItem.zohoTicketId ?? ""
    ).trim();

  const relatedTickets =
    Array.isArray(caseItem.relatedTickets)
      ? caseItem.relatedTickets
      : [];

  const tickets = [
    {
      ticketId: currentTicketId,
      ticketNumber:
        String(
          caseItem.tickets?.[0]?.id ?? ""
        ).replace(/^ZD-/i, ""),
      associatedType:
        String(
          caseItem.associatedType ?? ""
        ).trim() || "Parent",
      interactions:
        Array.isArray(caseItem.interactions)
          ? caseItem.interactions
          : null
    },

    ...relatedTickets
      .filter(
        ticket =>
          ticket.ticketId &&
          ticket.ticketId !== currentTicketId
      )
      .map(ticket => ({
        ticketId:
          String(
            ticket.ticketId
          ).trim(),

        ticketNumber:
          String(
            ticket.ticketNumber ?? ""
          ).trim(),

        associatedType:
          String(
            ticket.associatedType ?? ""
          ).trim() || "Child",

        interactions: null
      }))
  ];

  elements.timelineContainer.innerHTML =
    tickets.map((ticket, index) => {

      const label =
        ticket.associatedType === "Child"
          ? `Child Ticket${ticket.ticketNumber ? ` — ZD-${ticket.ticketNumber}` : ""}`
          : `Parent Ticket${ticket.ticketNumber ? ` — ZD-${ticket.ticketNumber}` : ""}`;

      return `
        <details
          class="timeline-ticket-group"
          data-ticket-group-id="${escapeHtml(
        ticket.ticketId
      )}"
          data-ticket-group-channel="${escapeHtml(
        channel
      )}"
          data-ticket-group-loaded="${ticket.interactions !== null
          ? "true"
          : "false"
        }"
        >

          <summary>
            <span>
              ${escapeHtml(label)}
            </span>

            <span class="timeline-group-count">
              ${ticket.interactions !== null
          ? ticket.interactions.filter(
            item =>
              channel === "email"
                ? (
                  item.channel === "email" ||
                  item.channel === "comment"
                )
                : item.channel === channel
          ).length
          : "Load"
        }
            </span>
          </summary>

          <div
            class="timeline-ticket-group-content"
            data-ticket-group-content="${escapeHtml(
          ticket.ticketId
        )}"
          >
            ${ticket.interactions !== null
          ? renderTimelineInteractions(
            ticket.interactions.filter(
              item =>
                channel === "email"
                  ? (
                    item.channel === "email" ||
                    item.channel === "comment"
                  )
                  : item.channel === channel
            )
          )
          : `
                  <div class="empty-state">
                    Expand to load ticket history.
                  </div>
                `
        }
          </div>

        </details>
      `;
    }).join("");

  elements.timelineCount.textContent =
    tickets.reduce(
      (total, ticket) => {
        if (!ticket.interactions) {
          return total;
        }

        return (
          total +
          ticket.interactions.filter(
            item =>
              channel === "email"
                ? (
                  item.channel === "email" ||
                  item.channel === "comment"
                )
                : item.channel === channel
          ).length
        );
      },
      0
    );
}

function renderTimelineInteractions(interactions) {
  if (!interactions.length) {
    return `
      <div class="empty-state">
        No interactions found.
      </div>
    `;
  }

  return interactions.map((item) => `
    <article
      class="timeline-entry"
      data-channel="${escapeHtml(item.channel)}"
      data-interaction-id="${escapeHtml(item.id)}"
    >
      <div class="timeline-node ${escapeHtml(item.channel)}">
        ${escapeHtml(getChannelLabel(item.channel))}
      </div>

      <div class="timeline-card">

        <div class="timeline-meta">
          <span class="timeline-channel">
            ${escapeHtml(formatChannelName(item.channel))}
            ·
            ${escapeHtml(item.party)}
          </span>

          <span class="timeline-time">
            ${escapeHtml(item.time)}
          </span>

          <span class="timeline-source">
            ${escapeHtml(item.source)}
          </span>
        </div>

        <div class="timeline-title">
          ${escapeHtml(item.title)}
        </div>

        ${(
      item.channel === "email" ||
      item.channel === "comment"
    ) && item.aiSummary
      ? `
              <div class="thread-ai-summary">
                <div class="thread-ai-summary-label">
                  AI SUMMARY
                </div>

                <div class="thread-ai-summary-text">
                  ${escapeHtml(item.aiSummary)}
                </div>
              </div>
            `
      : ""
    }

        <div
          class="timeline-preview ${item.channel === "email"
      ? "timeline-preview-collapsed"
      : ""
    }"
        >
          ${escapeHtml(
      formatTimelineContent(item.content)
    )}
        </div>

        ${item.channel === "email"
      ? `
              <button
                class="timeline-read-more"
                type="button"
              >
                Read more
              </button>
            `
      : ""
    }

        ${item.attachments?.length
      ? `
              <div class="attachment-list">
                ${item.attachments
        .map(
          (file) => `
                      <span class="attachment-chip">
                        ${escapeHtml(file)}
                      </span>
                    `
        )
        .join("")}
              </div>
            `
      : ""
    }

      </div>
    </article>
  `).join("");
}

function renderGroupedVeloxTimeline(caseItem) {
  const linkedVelox =
    getLinkedVeloxInteractions(caseItem);

  elements.timelineCount.textContent =
    linkedVelox.length;

  if (!linkedVelox.length) {
    elements.timelineContainer.innerHTML = `
      <div class="empty-state">
        No linked Operi calls found.
      </div>
    `;
    return;
  }

  elements.timelineContainer.innerHTML =
    linkedVelox.map((item, index) => `
      <details
        class="timeline-ticket-group velox-call-group"
        ${index === 0 ? "open" : ""}
      >
        <summary>
          <span>
            Call ${index + 1}
            ${item.time
        ? ` — ${escapeHtml(item.time)}`
        : ""
      }
          </span>

          <span class="timeline-group-count">
            Transcript
          </span>
        </summary>

        <div class="timeline-ticket-group-content">
          ${renderTimelineInteractions([item])}
        </div>
      </details>
    `).join("");
}

function renderAiSummaryTimeline(caseItem) {
  if (!elements.aiSummaryTimeline) {
    return;
  }

  const ticketId =
    String(
      caseItem?.zohoTicketId || ""
    ).trim();

  if (!ticketId) {
    elements.aiSummaryTimeline.innerHTML = `
      <div class="empty-state">
        AI case report is not available because
        this case has no Zoho ticket ID.
      </div>
    `;
    return;
  }

  const cached =
    state.aiCaseReports.get(ticketId);

  /*
    Nothing generated yet.
    Do NOT generate automatically when case opens.
    AI runs only when Ops clicks AI Summary.
  */
  if (!cached) {
    elements.aiSummaryTimeline.innerHTML = `
      <div class="ai-case-report-placeholder">
        <div class="ai-case-report-placeholder-title">
          AI Case Report
        </div>

        <div class="ai-case-report-placeholder-copy">
          Open this tab to generate a current executive
          summary from the latest stored case interactions.
        </div>
      </div>
    `;
    return;
  }

  if (cached.status === "loading") {
    elements.aiSummaryTimeline.innerHTML = `
      <div class="ai-case-report-loading">
        <div class="ai-case-report-spinner"></div>

        <div>
          <div class="ai-case-report-loading-title">
            Generating case report...
          </div>

          <div class="ai-case-report-loading-copy">
            Reading the case history in chronological
            order and preparing the latest report.
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (cached.status === "error") {
    elements.aiSummaryTimeline.innerHTML = `
      <div class="ai-case-report-error">
        <strong>Unable to generate case report.</strong>
        <div>
          ${escapeHtml(
      cached.message ||
      "Please try again."
    )}
        </div>

        <button
          class="media-view-button ai-case-report-retry"
          type="button"
        >
          Try again
        </button>
      </div>
    `;
    return;
  }

  const report =
    String(cached.report || "").trim();

  const generatedAt =
    cached.generatedAt
      ? formatTicketDate(cached.generatedAt)
      : "";

  /*
    Convert report headings/paragraphs into
    readable HTML while escaping model output.
  */
  const sections =
    report
      .split(/\n(?=[A-Z][A-Z /&-]{3,}\n)/)
      .map(section => section.trim())
      .filter(Boolean);

  const reportHtml =
    sections
      .map(section => {
        const lines =
          section.split("\n");

        const heading =
          String(lines.shift() || "").trim();

        const body =
          lines.join("\n").trim();

        const bodyHtml =
          escapeHtml(body)
            .replace(
              /^-\s+(.+)$/gm,
              "<li>$1</li>"
            )
            .replace(
              /(<li>.*<\/li>)/gs,
              "<ul class=\"ai-case-report-list\">$1</ul>"
            )
            .replace(/\n\n+/g, "</p><p>")
            .replace(/\n/g, "<br>");

        return `
          <section class="ai-case-report-section">
            <h3>
              ${escapeHtml(heading)}
            </h3>

            <div class="ai-case-report-copy">
              <p>${bodyHtml}</p>
            </div>
          </section>
        `;
      })
      .join("");

  elements.aiSummaryTimeline.innerHTML = `
    <div class="ai-case-report">

      <div class="ai-case-report-header">
        <div>
          <div class="ai-case-report-title">
            Executive Case Report
          </div>

          <div class="ai-case-report-subtitle">
            Generated from the current stored
            case history
          </div>
        </div>

        <button
          class="media-view-button ai-case-report-regenerate"
          type="button"
        >
          Regenerate
        </button>
      </div>

      ${reportHtml}

      ${generatedAt
      ? `
          <div class="ai-case-report-generated">
            Generated ${escapeHtml(generatedAt)}
          </div>
        `
      : ""
    }

    </div>
  `;
}

async function generateAiCaseReport(
  caseItem,
  force = false
) {
  if (
    !caseItem ||
    caseItem.isDummy ||
    !caseItem.zohoTicketId
  ) {
    return;
  }

  const ticketId =
    String(caseItem.zohoTicketId).trim();

  const existing =
    state.aiCaseReports.get(ticketId);

  if (
    existing?.status === "loading"
  ) {
    return;
  }

  /*
    If already generated and this was not
    an explicit regenerate request, keep it.
  */
  if (
    !force &&
    existing?.status === "ready"
  ) {
    renderAiSummaryTimeline(caseItem);
    return;
  }

  const requestSequence =
    ++state.aiCaseReportRequestSequence;

  state.aiCaseReports.set(
    ticketId,
    {
      status: "loading"
    }
  );

  renderAiSummaryTimeline(caseItem);

  try {
    const result =
      await fetchAiCaseReport(ticketId);

    /*
      Ignore an old response if another report
      request was started afterwards.
    */
    if (
      requestSequence !==
      state.aiCaseReportRequestSequence
    ) {
      return;
    }

    state.aiCaseReports.set(
      ticketId,
      {
        status: "ready",
        report: result.report,
        generatedAt: result.generatedAt
      }
    );

    /*
      Only render if Ops is still looking
      at the same case.
    */
    if (
      state.selectedCaseId === caseItem.id
    ) {
      renderAiSummaryTimeline(caseItem);
    }
  } catch (error) {
    console.error(
      "AI case report generation failed:",
      error
    );

    state.aiCaseReports.set(
      ticketId,
      {
        status: "error",
        message:
          error?.name === "AbortError"
            ? "The report generation timed out."
            : error?.message ||
            "The report could not be generated."
      }
    );

    if (
      state.selectedCaseId === caseItem.id
    ) {
      renderAiSummaryTimeline(caseItem);
    }
  }
}

async function generateAiMasterChronology(
  caseItem,
  force = false
) {
  if (
    !caseItem ||
    caseItem.isDummy ||
    !caseItem.zohoTicketId
  ) {
    return;
  }

  const ticketId =
    String(caseItem.zohoTicketId).trim();

  const existing =
    state.aiMasterChronologies.get(
      ticketId
    );

  if (existing?.status === "loading") {
    return;
  }

  if (
    !force &&
    existing?.status === "ready" &&
    existing.sourceUpdatedAt ===
    caseItem.sourceUpdatedAt
  ) {
    renderTimeline(caseItem);
    return;
  }

  const requestSequence =
    ++state.aiMasterChronologyRequestSequence;

  state.aiMasterChronologies.set(
    ticketId,
    {
      status: "loading"
    }
  );

  renderTimeline(caseItem);

  try {
    const result =
      await fetchAiMasterChronology(
        ticketId
      );

    if (
      requestSequence !==
      state.aiMasterChronologyRequestSequence
    ) {
      return;
    }

    state.aiMasterChronologies.set(
      ticketId,
      {
        status: "ready",

        sourceUpdatedAt:
          caseItem.sourceUpdatedAt,

        generatedAt:
          result.generatedAt || "",

        caseOverview:
          result.caseOverview || {},

        chronology:
          Array.isArray(
            result.chronology
          )
            ? result.chronology
            : []
      }
    );

    if (
      state.selectedCaseId ===
      caseItem.id
    ) {
      renderTimeline(caseItem);
    }
  } catch (error) {
    console.error(
      "AI chronology generation failed:",
      error
    );

    state.aiMasterChronologies.set(
      ticketId,
      {
        status: "error",
        message:
          error?.name === "AbortError"
            ? "The chronology generation timed out."
            : error?.message ||
            "The chronology could not be generated."
      }
    );

    if (
      state.selectedCaseId ===
      caseItem.id
    ) {
      renderTimeline(caseItem);
    }
  }
}

function formatChannelName(channel) {
  const names = {
    email: "Email",
    whatsapp: "WhatsApp",
    velox: "Velox"
  };

  return names[channel] ?? channel;
}

function activateTab(tabName) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
}

let caseDetailRefreshTimer = null;
let caseDetailRefreshInProgress = false;

async function refreshOpenCaseFromDatabase() {
  if (
    document.hidden ||
    caseDetailRefreshInProgress ||
    !document.getElementById("view-detail")
      ?.classList.contains("active")
  ) {
    return;
  }
  const caseId = state.selectedCaseId;

  if (!caseId) {
    return;
  }

  const currentCase =
    state.cases.find(
      item => item.id === caseId
    );

  if (
    !currentCase ||
    currentCase.isDummy ||
    !currentCase.zohoTicketId
  ) {
    return;
  }

  caseDetailRefreshInProgress = true;

  try {
    const detail =
      await fetchZohoTicketDetail(
        currentCase.zohoTicketId
      );

    const interactions =
      sortInteractions(
        detail.interactions || []
      );

    const currentSignature =
      JSON.stringify(
        (currentCase.interactions || []).map(
          item => ({
            id: item.id,
            timestamp: item.timestamp,
            content: item.content,
            title: item.title,
            status: item.status
          })
        )
      );

    const newSignature =
      JSON.stringify(
        interactions.map(
          item => ({
            id: item.id,
            timestamp: item.timestamp,
            content: item.content,
            title: item.title,
            status: item.status
          })
        )
      );

    const detailsChanged =
      currentSignature !== newSignature ||
      currentCase.totalThreads !==
      (detail.totalThreads || 0) ||
      currentCase.totalComments !==
      (detail.totalComments || 0);

    if (!detailsChanged) {
      return;
    }

    currentCase.interactions =
      interactions;

    currentCase.totalThreads =
      detail.totalThreads || 0;

    currentCase.totalComments =
      detail.totalComments || 0;

    currentCase.detailLoaded = true;

    state.detailCache.set(
      currentCase.zohoTicketId,
      {
        interactions,
        totalThreads:
          currentCase.totalThreads,
        totalComments:
          currentCase.totalComments
      }
    );

    const scrollPosition =
      window.scrollY;

    renderCaseDetail(currentCase);

    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: scrollPosition,
        behavior: "auto"
      });
    });

  } catch (error) {
    console.warn(
      "Background case refresh failed:",
      error
    );
  } finally {
    caseDetailRefreshInProgress = false;
  }
}

function parseGuidanceJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ""
  ) {
    return [];
  }

  try {
    const parsed =
      JSON.parse(String(value));

    return Array.isArray(parsed)
      ? parsed
      : [];
  } catch {
    return [];
  }
}


function formatGuidanceClassification(value) {
  const labels = {
    ulink_action_required:
      "Ulink action required",

    awaiting_external_party:
      "Awaiting external party",

    ops_confirmation_required:
      "Ops confirmation required",

    follow_up_delayed:
      "Follow-up delayed",

    information_only:
      "Information only"
  };

  const normalized =
    String(value || "")
      .trim()
      .toLowerCase();

  return (
    labels[normalized] ||
    normalized ||
    "Action"
  );
}


async function fetchAiCaseGuidance(ticketId) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (
    !/^\d{10,30}$/.test(
      normalizedTicketId
    )
  ) {
    throw new Error(
      "A valid internal Zoho ticket ID is required."
    );
  }

  const controller =
    new AbortController();

  const timeout =
    setTimeout(
      () => controller.abort(),
      120000
    );

  try {
    const response =
      await fetch(
        buildApiUrl(
          appConfig.endpoints
            .aiCaseGuidance
        ),
        {
          method: "POST",

          headers: {
            Accept:
              "application/json",

            "Content-Type":
              "application/json"
          },

          cache: "no-store",

          signal:
            controller.signal,

          body:
            JSON.stringify({
              ticketId:
                normalizedTicketId
            })
        }
      );

    if (!response.ok) {
      throw new Error(
        `AI Guidance returned HTTP ${response.status}`
      );
    }

    const payload =
      await response.json();

    const root =
      Array.isArray(payload)
        ? payload[0]
        : payload;

    if (!root) {
      throw new Error(
        "AI Guidance returned an empty response."
      );
    }

    if (root.success === false) {
      throw new Error(
        root.message ||
        "AI Guidance request failed."
      );
    }

    /*
      Supports both:
      - normalized cached/generated response
      - direct Save AI Suggestion row
    */
    return {
      status:
        String(
          root.status || "ready"
        ).trim(),

      source:
        String(
          root.source || "generated"
        ).trim(),

      generated:
        Boolean(root.generated),

      suggestionKey:
        String(
          root.suggestionKey || ""
        ).trim(),

      caseIdentifier:
        String(
          root.caseIdentifier || ""
        ).trim(),

      sourceFingerprint:
        String(
          root.sourceFingerprint || ""
        ).trim(),

      latestUpdate:
        String(
          root.latestUpdate || ""
        ).trim(),

      nextSteps:
        parseGuidanceJsonArray(
          root.nextStepsJson
        ),

      suggestedReplies:
        parseGuidanceJsonArray(
          root.suggestedRepliesJson
        ),

      requiresOpsConfirmation:
        parseGuidanceJsonArray(
          root.requiresOpsConfirmationJson
        )
          .map(
            item =>
              String(item || "").trim()
          )
          .filter(Boolean),

      generatedAt:
        String(
          root.generatedAt || ""
        ).trim(),

      model:
        String(
          root.model || ""
        ).trim()
    };

  } finally {
    clearTimeout(timeout);
  }
}

async function resolveAiGuidanceAction(
  ticketId,
  suggestionKey,
  caseIdentifier,
  dismissedAction
) {
  const normalizedTicketId =
    String(ticketId || "").trim();

  const normalizedSuggestionKey =
    String(suggestionKey || "").trim();

  const normalizedCaseIdentifier =
    String(caseIdentifier || "").trim();

  const normalizedAction =
    String(dismissedAction || "").trim();

  if (
    !/^\d{10,30}$/.test(normalizedTicketId) ||
    !/^case:\d{10,30}$/.test(normalizedSuggestionKey) ||
    !normalizedAction
  ) {
    throw new Error(
      "Verified case information is required. Please refresh the case."
    );
  }

  const response =
    await fetch(
      buildApiUrl(
        appConfig.endpoints.aiCaseGuidanceResolve
      ),
      {
        method: "POST",

        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          ticketId: normalizedTicketId,
          suggestionKey: normalizedSuggestionKey,
          caseIdentifier: normalizedCaseIdentifier,
          dismissedAction: normalizedAction
        })
      }
    );

  if (!response.ok) {
    throw new Error(
      `AI guidance resolution returned HTTP ${response.status}`
    );
  }

  const result = await response.json();

  if (!result?.success) {
    throw new Error(
      result?.message ||
      "Unable to dismiss AI guidance action."
    );
  }

  return result;
}

function renderAiCaseGuidance(caseItem) {

  const opsReviewPanel =
    document.getElementById("caseOpsReview");

  if (opsReviewPanel) {
    opsReviewPanel.innerHTML = `
      <div class="empty-state">
        Ops Review becomes available when
        AI Case Guidance is ready.
      </div>
    `;
  }

  const ticketId =
    String(
      caseItem?.zohoTicketId || ""
    ).trim();

  const isClosed =
    String(
      caseItem?.status || ""
    )
      .trim()
      .toLowerCase() === "closed";

  if (isClosed) {
    elements.aiPanel.innerHTML = `
      <div class="ai-guidance-status">
        <strong>
          Case Closed
        </strong>

        <div>
          No further AI guidance is required for this case.
        </div>
      </div>
    `;

    return;
  }

  if (!ticketId) {
    elements.aiPanel.innerHTML = `
      <div class="empty-state">
        AI Guidance is not available because
        this case has no Zoho ticket ID.
      </div>
    `;

    return;
  }

  const guidance =
    state.aiCaseGuidance.get(
      ticketId
    );


  if (!guidance) {
    elements.aiPanel.innerHTML = `
      <div class="ai-guidance-status">
        AI Guidance will load automatically
        when this case is opened.
      </div>
    `;

    return;
  }


  if (
    guidance.status === "loading"
  ) {
    elements.aiPanel.innerHTML = `
      <div class="ai-guidance-status">
        <strong>
          Checking current AI Guidance…
        </strong>

        <div>
          Looking for saved guidance and
          checking whether the case has changed.
        </div>
      </div>
    `;

    return;
  }


  if (
    guidance.status === "error"
  ) {
    elements.aiPanel.innerHTML = `
      <div class="ai-guidance-status error">
        <strong>
          Unable to load AI Guidance.
        </strong>

        <div>
          ${escapeHtml(
      guidance.message ||
      "Please reopen the case and try again."
    )}
        </div>
      </div>
    `;

    return;
  }


  const nextSteps =
    Array.isArray(
      guidance.nextSteps
    )
      ? guidance.nextSteps
      : [];

  const suggestedReplies =
    Array.isArray(
      guidance.suggestedReplies
    )
      ? guidance.suggestedReplies
      : [];

  const confirmations =
    Array.isArray(
      guidance.requiresOpsConfirmation
    )
      ? guidance.requiresOpsConfirmation
      : [];


  const nextStepsHtml =
    nextSteps.length
      ? nextSteps
        .map(step => `
          <div class="ai-guidance-item">

            <div class="ai-guidance-item-head">

              <strong>
                ${escapeHtml(
          step.party ||
          "Relevant party"
        )}
              </strong>

              <span class="pill ${step.urgent
            ? "red"
            : "blue"
          }">
                ${escapeHtml(
            formatGuidanceClassification(
              step.classification
            )
          )}
              </span>

            </div>

            <div class="ai-guidance-action">
              ${escapeHtml(
            step.action || ""
          )}
            </div>

            ${step.urgent &&
            step.urgencyNote
            ? `
                  <div class="ai-guidance-urgent">
                    ${escapeHtml(
              step.urgencyNote
            )}
                  </div>
                `
            : ""
          }

          <div class="ai-guidance-item-actions">
            <button
              type="button"
              class="media-view-button ai-guidance-resolve-button"
              data-ai-guidance-resolve
              data-case-identifier="${escapeHtml(
            guidance.caseIdentifier || ""
          )}"
              data-dismissed-action="${escapeHtml(
            step.action || ""
          )}"
            
            >
              Resolved / Not required
            </button>

            <button
              type="button"
              class="media-view-button ai-draft-reply-button"
              data-ai-draft-reply
              data-step-index="${nextSteps.indexOf(step)}"
            >
              Draft Reply
            </button>
          </div>


          </div>
        `)
        .join("")
      : `
        <div class="ai-copy">
          No additional next step was identified.
        </div>
      `;


  const confirmationsHtml =
    confirmations.length
      ? `
        <div class="ai-section">

          <div class="ai-label">
            Ops Confirmation Required
          </div>

          <ul class="pending-list">
            ${confirmations
        .map(
          item => `
                  <li>
                    ${escapeHtml(item)}
                  </li>
                `
        )
        .join("")}
          </ul>

        </div>
      `
      : "";


  const repliesHtml =
    suggestedReplies.length
      ? suggestedReplies
        .map(reply => `
          <div class="suggested-reply ai-guidance-reply">

            <div class="ai-guidance-item-head">
              <strong>
                ${escapeHtml(
          reply.party ||
          "Relevant party"
        )}
              </strong>
            </div>

            ${reply.instruction
            ? `
                  <div class="ai-guidance-instruction">
                    ${escapeHtml(
              reply.instruction
            )}
                  </div>
                `
            : ""
          }

            <div class="ai-copy">
              ${escapeHtml(
            reply.draft || ""
          )}
            </div>

          </div>
        `)
        .join("")
      : `
        <div class="ai-copy">
          No suggested reply is currently required.
        </div>
      `;


  const generatedAt =
    guidance.generatedAt
      ? formatTicketDate(
        guidance.generatedAt
      )
      : "";

  const sourceLabel =
    guidance.source === "cache"
      ? "Saved guidance"
      : guidance.source === "regenerated"
        ? "Regenerated guidance"
        : "Generated guidance";


  elements.aiPanel.innerHTML = `

    <div class="ai-section">
      <div class="ai-label">
        Latest Update
      </div>

      <div class="ai-copy emphasis">
        ${escapeHtml(
    guidance.latestUpdate ||
    "No latest update was returned."
  )}
      </div>
    </div>


    <div class="ai-section">
      <div class="ai-label">
        Suggested Next Steps
      </div>

      <div class="ai-guidance-list">
        ${nextStepsHtml}
      </div>
    </div>


        <div class="ai-guidance-meta">
      ${escapeHtml(sourceLabel)}
      ${generatedAt
      ? ` · ${escapeHtml(
        generatedAt
      )}`
      : ""
    }
    </div>
  `;

  opsReviewPanel.innerHTML = `

    <div class="ops-review-section">

      <div class="ai-label">
        Ops Review
      </div>

      <div class="ops-review-help">
        Review the AI suggestion and record any correction,
        improvement or guidance that should be remembered.
      </div>

      <textarea
        class="ops-review-textarea"
        id="opsReviewInput"
        placeholder="Enter Ops review..."
        rows="5"
      ></textarea>

      <div class="ops-client-selection">
        <div class="ai-label">
          Select Client(s)
        </div>

        <div class="ops-client-options">
          ${CLIENT_KNOWLEDGE_LIST.map(client => `
            <label class="ops-client-option">
              <input
                type="checkbox"
                name="opsClient"
                value="${escapeHtml(client.id)}"
              >
              <span>${escapeHtml(client.name)}</span>
            </label>
          `).join("")}
        </div>

        <div class="ops-review-help">
          Select one or more clients when saving to Client Knowledge Base.
        </div>
      </div>

      <div class="ops-review-actions">

        <button
          type="button"
          class="ops-review-button"
          id="saveKnowledgeBaseButton"
        >
          Save to General KB (for all clients)
        </button>

        <button
          type="button"
          class="ops-review-button secondary"
          id="saveCaseKnowledgeBaseButton"
        >
          Save to KB Specific to this case
        </button>

        <button
          type="button"
          class="ops-review-button secondary"
          id="saveClientKnowledgeBaseButton"
          data-ai-save-client-kb
        >
          Save to Client Specific KB (choose multiple clients)
        </button>

      </div>

    </div>
  `;
}



async function loadAiCaseGuidance(
  caseItem
) {
  if (
    !caseItem ||
    caseItem.isDummy ||
    !caseItem.zohoTicketId ||
    String(caseItem.status ?? "")
      .trim()
      .toLowerCase() === "closed"
  ) {
    return;
  }

  const ticketId =
    String(
      caseItem.zohoTicketId
    ).trim();

  const requestSequence =
    ++state.aiCaseGuidanceRequestSequence;


  state.aiCaseGuidance.set(
    ticketId,
    {
      status: "loading"
    }
  );


  if (
    state.selectedCaseId ===
    caseItem.id
  ) {
    renderAiCaseGuidance(
      caseItem
    );
  }


  try {
    const result =
      await fetchAiCaseGuidance(
        ticketId
      );


    if (
      requestSequence !==
      state.aiCaseGuidanceRequestSequence
    ) {
      return;
    }


    state.aiCaseGuidance.set(
      ticketId,
      {
        ...result,
        status: "ready"
      }
    );


    if (
      state.selectedCaseId ===
      caseItem.id
    ) {
      renderAiCaseGuidance(
        caseItem
      );
    }

  } catch (error) {

    console.error(
      "AI Guidance request failed:",
      error
    );


    if (
      requestSequence !==
      state.aiCaseGuidanceRequestSequence
    ) {
      return;
    }


    state.aiCaseGuidance.set(
      ticketId,
      {
        status: "error",

        message:
          error?.name ===
            "AbortError"
            ? "The AI Guidance request timed out."
            : error?.message ||
            "AI Guidance could not be loaded."
      }
    );


    if (
      state.selectedCaseId ===
      caseItem.id
    ) {
      renderAiCaseGuidance(
        caseItem
      );
    }
  }
}

async function fetchAiCaseReport(ticketId) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!/^\d{10,30}$/.test(normalizedTicketId)) {
    throw new Error(
      "A valid internal Zoho ticket ID is required."
    );
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    60000
  );

  try {
    const endpoint =
      `${appConfig.endpoints.aiCaseReport}` +
      `?ticketId=${encodeURIComponent(
        normalizedTicketId
      )}`;

    const response = await fetch(
      buildApiUrl(endpoint),
      {
        method: "GET",
        headers: {
          Accept: "application/json"
        },
        cache: "no-store",
        signal: controller.signal
      }
    );

    if (!response.ok) {
      throw new Error(
        `AI case report returned HTTP ${response.status}`
      );
    }

    const payload = await response.json();

    const root =
      Array.isArray(payload)
        ? payload[0]
        : payload;

    if (
      !root?.success ||
      !String(root.report || "").trim()
    ) {
      throw new Error(
        "AI case report response did not contain a report."
      );
    }

    return {
      ticketId:
        String(
          root.ticketId ||
          normalizedTicketId
        ).trim(),

      generatedAt:
        String(root.generatedAt || "").trim(),

      report:
        String(root.report || "").trim()
    };
  } finally {
    clearTimeout(timeout);
  }
}


async function openCase(caseId) {
  const selectedCase =
    [...state.cases, ...state.unrepliedCases].find(
      (item) => item.id === caseId
    );

  if (!selectedCase) {
    showToast(
      "The selected case could not be found."
    );
    return;
  }

  const ticketId = String(
    selectedCase.zohoTicketId || ""
  ).trim();

  if (ticketId) {
    const url =
      `${window.location.pathname}` +
      `?openTicket=${encodeURIComponent(ticketId)}`;

    window.history.replaceState(
      {},
      document.title,
      url
    );
  }

  // Open the detail page immediately.
  renderCaseDetail(selectedCase);
  showView("detail");
  clearInterval(caseDetailRefreshTimer);

  caseDetailRefreshTimer =
    setInterval(
      refreshOpenCaseFromDatabase,
      120000
    );

  // Dummy records do not have a real Zoho ID.
  if (
    selectedCase.isDummy ||
    !selectedCase.zohoTicketId
  ) {
    return;
  }

  /*
  Load / refresh AI Guidance whenever
  Ops opens a real Zoho case.
 
  n8n decides whether to:
  - return cached guidance;
  - generate missing guidance; or
  - regenerate changed guidance.
*/
  loadAiCaseGuidance(
    selectedCase
  );

  // Reuse previously retrieved history.
  const cachedDetail =
    state.detailCache.get(ticketId);

  if (cachedDetail) {
    selectedCase.interactions =
      cachedDetail.interactions;

    selectedCase.totalThreads =
      cachedDetail.totalThreads;

    selectedCase.totalComments =
      cachedDetail.totalComments;

    selectedCase.detailLoaded = true;

    renderCaseDetail(selectedCase);
    return;
  }

  const requestSequence =
    ++state.detailRequestSequence;

  elements.timelineCount.textContent = "…";

  elements.timelineContainer.innerHTML = `
    <div class="empty-state">
      Loading full Zoho email history and comments…
    </div>
  `;

  try {
    const detail =
      await fetchZohoTicketDetail(ticketId);

    // Ignore this response if the user opened
    // another case while the request was running.
    if (
      requestSequence !==
      state.detailRequestSequence ||
      state.selectedCaseId !== caseId
    ) {
      return;
    }

    const currentCase = state.cases.find(
      (item) => item.id === caseId
    );

    if (!currentCase) {
      return;
    }

    const interactions =
      sortInteractions(detail.interactions);

    const cachedResult = {
      interactions,
      totalThreads: detail.totalThreads,
      totalComments: detail.totalComments
    };

    state.detailCache.set(
      ticketId,
      cachedResult
    );

    currentCase.interactions = interactions;
    currentCase.totalThreads =
      detail.totalThreads;
    currentCase.totalComments =
      detail.totalComments;
    currentCase.detailLoaded = true;

    if (detail.ticket) {
      currentCase.status =
        String(
          detail.ticket.status ??
          currentCase.status
        ).trim() || currentCase.status;

      if (currentCase.tickets[0]) {
        currentCase.tickets[0].status =
          currentCase.status;

        currentCase.tickets[0].subject =
          String(
            detail.ticket.subject ??
            currentCase.tickets[0].subject
          ).trim() ||
          currentCase.tickets[0].subject;
      }
    }

    renderCaseDetail(currentCase);
  } catch (error) {
    if (
      requestSequence !==
      state.detailRequestSequence ||
      state.selectedCaseId !== caseId
    ) {
      return;
    }

    console.error(
      "Unable to load Zoho ticket history:",
      error
    );

    const currentCase = state.cases.find(
      (item) => item.id === caseId
    );

    if (currentCase) {
      renderCaseDetail(currentCase);
    }

    showToast(
      error?.name === "AbortError"
        ? "Zoho history request timed out."
        : "Unable to load the full Zoho history."
    );
  }
}

function openLinkedTicketInNewTab(ticketId) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!normalizedTicketId) {
    showToast(
      "Unable to identify the linked Zoho case."
    );
    return;
  }

  const url =
    `${window.location.origin}${window.location.pathname}` +
    `?openTicket=${encodeURIComponent(
      normalizedTicketId
    )}`;

  const openedWindow =
    window.open(
      url,
      "_blank"
    );

  if (openedWindow) {
    openedWindow.opener = null;
  } else {
    window.location.href = url;
  }
}

function openZohoTicketInNewTab(ticketId) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!normalizedTicketId) {
    showToast(
      "Unable to identify the Zoho ticket."
    );
    return;
  }

  const url =
    `https://desk.zoho.com/support/ulink/ShowHomePage.do` +
    `#Cases/dv/${encodeURIComponent(
      normalizedTicketId
    )}`;

  const openedWindow =
    window.open(
      url,
      "_blank"
    );

  if (openedWindow) {
    openedWindow.opener = null;
  } else {
    window.location.href = url;
  }
}

function openZohoTicketInNewTab(ticketId) {
  const normalizedTicketId =
    String(ticketId ?? "").trim();

  if (!normalizedTicketId) {
    return;
  }

  const url =
    `https://desk.zoho.com/support/ulink/ShowHomePage.do` +
    `#Cases/dv/${encodeURIComponent(normalizedTicketId)}`;

  window.open(
    url,
    "_blank",
    "noopener,noreferrer"
  );
}

function handleGlobalSearch() {
  const query = elements.globalSearch.value.trim().toLowerCase();
  if (!query) return;

  const matchingCase = state.cases.find((item) => {
    const searchable = [
      item.id,
      item.zohoTicketId,
      item.patient,
      item.phone,
      item.email,
      item.client,
      item.caseDescription,
      ...(item.tickets ?? []).map((ticket) => ticket.id),
      ...(item.tickets ?? []).map((ticket) => ticket.subject)
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return searchable.includes(query);
  });

  if (matchingCase) {
    openCase(matchingCase.id);
    elements.globalSearch.value = "";
    return;
  }

  showToast("No Zoho Cases matched that search.");
}

// ==========================================
// FOCUS CASES
// ==========================================

const focusCasesCache = {
  data: null,
  loadedAt: 0,
  loading: false
};

const focusCasesRefreshMs = 30 * 60 * 1000;

const focusGroupExpanded = {
  parent: true,
  child: false,
  unlinked: false
};

function renderFocusCases(cases) {
  const tbody = document.getElementById(
    "focusCasesTableBody"
  );

  const count = document.getElementById(
    "focusCasesCount"
  );

  if (!tbody || !count) return;

  tbody.replaceChildren();

  count.textContent = `${cases.length} tickets`;

  if (!cases.length) {
    const row = tbody.insertRow();
    const cell = row.insertCell();

    cell.colSpan = 2;
    cell.style.padding = "20px";
    cell.textContent = "No active Focus Cases.";

    return;
  }

  const groups = [
    {
      label: "Parent Tickets",
      type: "parent"
    },
    {
      label: "Child Tickets",
      type: "child"
    },
    {
      label: "Unlinked Tickets",
      type: "unlinked"
    }
  ];

  for (const group of groups) {

    const tickets = cases.filter(item => {
      const type = String(
        item.associatedType || ""
      ).trim().toLowerCase();

      if (group.type === "unlinked") {
        return type !== "parent" &&
          type !== "child";
      }

      return type === group.type;
    });

    // Section divider

    const dividerRow = tbody.insertRow();

    dividerRow.className =
      "focus-group-divider";

    const dividerCell =
      dividerRow.insertCell();

    dividerCell.colSpan = 2;

    dividerCell.innerHTML = `
  <button
    type="button"
    class="focus-group-toggle"
    aria-expanded="${focusGroupExpanded[group.type]}"
  >
    <span>
      ${group.label} (${tickets.length})
    </span>

    <span class="focus-group-indicator">
      ${focusGroupExpanded[group.type]
        ? "View less ▲"
        : "View more ▼"}
    </span>
  </button>
`;

    const toggleButton = dividerCell.querySelector(
      ".focus-group-toggle"
    );

    toggleButton.addEventListener("click", () => {
      focusGroupExpanded[group.type] =
        !focusGroupExpanded[group.type];

      const expanded =
        focusGroupExpanded[group.type];

      tbody.querySelectorAll(
        `tr[data-focus-group="${group.type}"]`
      ).forEach(row => {
        row.hidden = !expanded;
      });

      toggleButton.setAttribute(
        "aria-expanded",
        String(expanded)
      );

      toggleButton.querySelector(
        ".focus-group-indicator"
      ).textContent = expanded
          ? "View less ▲"
          : "View more ▼";
    });

    // Tickets within this section

    for (const item of tickets) {

      const row = tbody.insertRow();

      row.dataset.focusGroup = group.type;

      row.hidden =
        !focusGroupExpanded[group.type];

      row.style.borderBottom =
        "1px solid rgba(128,128,128,0.20)";

      // COLUMN 1: CASES

      const caseCell = row.insertCell();

      caseCell.style.padding = "14px 12px";
      caseCell.style.verticalAlign = "top";
      caseCell.style.overflowWrap = "anywhere";

      const caseId = document.createElement("div");

      caseId.style.fontWeight = "600";
      caseId.style.marginBottom = "5px";

      caseId.textContent = item.caseId || "-";

      caseCell.appendChild(caseId);

      const ticketLink = document.createElement("a");

      const ticketId = String(item.ticketId || "");

      const ticketUrl = new URL(
        window.location.pathname,
        window.location.origin
      );

      ticketUrl.searchParams.set(
        "openTicket",
        ticketId
      );

      ticketLink.href = ticketUrl.toString();
      ticketLink.target = "_blank";
      ticketLink.rel = "noopener noreferrer";

      ticketLink.textContent =
        `#${item.ticketNumber || ticketId}`;

      ticketLink.style.color = "#2563eb";
      ticketLink.style.fontWeight = "600";
      ticketLink.style.textDecoration = "none";

      caseCell.appendChild(ticketLink);

      const subject = document.createElement("div");

      subject.style.marginTop = "6px";
      subject.style.lineHeight = "1.5";

      subject.textContent = item.subject || "-";

      caseCell.appendChild(subject);

      // COLUMN 2: LATEST UPDATE

      const updateCell = row.insertCell();

      updateCell.style.padding = "14px 12px";
      updateCell.style.verticalAlign = "top";
      updateCell.style.lineHeight = "1.6";
      updateCell.style.whiteSpace = "pre-wrap";
      updateCell.style.overflowWrap = "anywhere";

      updateCell.textContent =
        item.latestUpdate || "Pending update";

      if (
        updateCell.textContent === "Pending update"
      ) {
        updateCell.style.color = "#94a3b8";
      }
    }
  }
}

async function loadFocusCases(force = false) {
  const status = document.getElementById(
    "focusCasesStatus"
  );

  const button = document.getElementById(
    "focusCasesRefreshButton"
  );

  if (!status || !button) return;

  if (authElements.appShell.hidden) return;

  if (focusCasesCache.loading) return;

  // Reuse cached results when switching tabs.

  if (
    focusCasesCache.data !== null &&
    !force &&
    Date.now() - focusCasesCache.loadedAt <
    focusCasesRefreshMs
  ) {
    renderFocusCases(focusCasesCache.data);
    return;
  }

  focusCasesCache.loading = true;

  button.disabled = true;

  status.textContent =
    focusCasesCache.data !== null
      ? "Refreshing Focus Cases..."
      : "Loading Focus Cases...";

  try {
    const response = await fetch(
      buildApiUrl(appConfig.endpoints.focusCases),
      {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(60000)
      }
    );

    if (!response.ok) {
      throw new Error(
        `HTTP ${response.status}`
      );
    }

    const raw = await response.json();

    const result = Array.isArray(raw)
      ? raw[0]
      : raw;

    if (
      !result ||
      result.success !== true ||
      !Array.isArray(result.cases)
    ) {
      throw new Error(
        "Invalid Focus Cases response."
      );
    }

    if (authElements.appShell.hidden) return;

    focusCasesCache.data = result.cases;
    focusCasesCache.loadedAt = Date.now();

    renderFocusCases(result.cases);

    status.textContent =
      "Last refreshed: " +
      new Date().toLocaleString("en-SG", {
        timeZone: "Asia/Singapore"
      }) +
      " SGT";

  } catch (error) {
    console.error(
      "Unable to load Focus Cases:",
      error
    );

    status.textContent =
      focusCasesCache.data !== null
        ? "Refresh failed. Showing previous results."
        : "Unable to load Focus Cases. Click Refresh.";

  } finally {
    focusCasesCache.loading = false;
    button.disabled = false;
  }
}

function bindFocusCasesEvents() {
  const button = document.getElementById(
    "focusCasesRefreshButton"
  );

  button?.addEventListener("click", () => {
    loadFocusCases(true);
  });

  // Refresh only while the Focus Cases view is open.

  setInterval(() => {
    const view = document.getElementById(
      "view-focus-cases"
    );

    if (
      view?.classList.contains("active") &&
      !authElements.appShell.hidden
    ) {
      loadFocusCases();
    }
  }, 60000);
}

function bindEvents() {
  bindFocusCasesEvents();

  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      const viewName =
        item.dataset.view;

      showView(viewName);
      if (viewName === "focus-cases") {
        loadFocusCases();
      }

      if (viewName === "velox") {
        refreshVeloxData();
      }

      if (viewName === "cases") {
        refreshDashboardData().catch(
          (error) => {
            console.error(
              "Unable to refresh Zoho Cases:",
              error
            );
          }
        );
      }
    });
  });

  elements.menuButton.addEventListener("click", () => {
    elements.sidebar.classList.toggle("open");
  });

  elements.backButton.addEventListener(
    "click",
    () => {
      clearInterval(caseDetailRefreshTimer);
      caseDetailRefreshTimer = null;

      state.selectedCaseId = null;

      window.dispatchEvent(
        new CustomEvent(
          "cms-case-changed",
          {
            detail: null
          }
        )
      );

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      showView("cases");
    }
  );

  elements.veloxBackButton
    .addEventListener(
      "click",
      () => showView("velox")
    );


  // WhatsApp Chats: return from detail to list
  const whatsappBackButton =
    document.getElementById("whatsappBackButton");

  whatsappBackButton.addEventListener(
    "click",
    () => showView("whatsapp")
  );

  // ==========================================
  // WHATSAPP CHATS — TABLE INTERACTIONS
  // ==========================================

  const whatsappSearch =
    document.getElementById("whatsappSearch");

  const whatsappManualCaseSearch = document.getElementById(
    "whatsappManualCaseSearch"
  );

  whatsappManualCaseSearch?.addEventListener("input", (event) => {
    populateWhatsappCaseSelect(event.target.value);
  });


  const whatsappManualCaseSelect = document.getElementById(
    "whatsappManualCaseSelect"
  );

  const whatsappManualLinkButton = document.getElementById(
    "whatsappManualLinkButton"
  );

  whatsappManualCaseSelect?.addEventListener("change", () => {
    const selectedCases = Array.from(
      whatsappManualCaseSelect.selectedOptions
    ).filter(option => !option.disabled && option.value);

    if (whatsappManualLinkButton) {
      whatsappManualLinkButton.disabled =
        selectedCases.length === 0;
    }
  });

  whatsappManualLinkButton?.addEventListener("click", async () => {
    const chatId = state.selectedWhatsappId;
    const statusElement = document.getElementById(
      "whatsappManualLinkStatus"
    );

    const selectedCaseIds = Array.from(
      whatsappManualCaseSelect.selectedOptions
    )
      .filter(option => !option.disabled && option.value)
      .map(option => option.value);

    const ticketIds = [
      ...new Set(
        selectedCaseIds
          .map(caseId =>
            state.cases.find(item => item.id === caseId)
          )
          .map(caseItem => String(
            caseItem?.zohoTicketId || ""
          ).trim())
          .filter(Boolean)
      )
    ];

    if (!chatId || ticketIds.length !== selectedCaseIds.length) {
      if (statusElement) {
        statusElement.textContent =
          "Please select valid Zoho Cases.";
      }
      return;
    }

    whatsappManualLinkButton.disabled = true;

    if (statusElement) {
      statusElement.textContent = "Saving links...";
    }

    try {
      const response = await fetch(
        buildApiUrl(appConfig.endpoints.whatsappManualLink),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            action: "link",
            chat_id: chatId,
            linked_zoho_tickets_json: ticketIds
          })
        }
      );

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || result.error || "Link failed."
        );
      }

      if (statusElement) {
        statusElement.textContent =
          "Zoho Cases linked successfully.";
      }

      await loadWhatsappConversations();
      renderWhatsappDetail();

    } catch (error) {
      console.error("WhatsApp manual link failed:", error);

      if (statusElement) {
        statusElement.textContent = error.message;
      }

    } finally {
      whatsappManualLinkButton.disabled = false;
    }
  });


  const whatsappTableBody =
    document.getElementById("whatsappTableBody");

  const whatsappPrevPage =
    document.getElementById("whatsappPrevPage");

  const whatsappNextPage =
    document.getElementById("whatsappNextPage");

  const whatsappPageSize =
    document.getElementById("whatsappPageSize");

  // Search conversations
  whatsappSearch.addEventListener("input", () => {
    state.whatsappPage = 1;
    renderWhatsappTable();
  });

  // Open a conversation
  function openWhatsappRow(row) {
    if (!row) return;

    const chatId = row.dataset.whatsappId;

    const conversation =
      state.whatsappConversations.find(
        item => item.id === chatId
      );

    if (!conversation) return;

    state.selectedWhatsappId = chatId;

    renderWhatsappDetail();
    showView("whatsapp-detail");
  }

  whatsappTableBody.addEventListener("click", (event) => {
    openWhatsappRow(
      event.target.closest("tr[data-whatsapp-id]")
    );
  });

  whatsappTableBody.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    const row =
      event.target.closest("tr[data-whatsapp-id]");

    if (!row) return;

    event.preventDefault();
    openWhatsappRow(row);
  });

  // Previous page
  whatsappPrevPage.addEventListener("click", () => {
    if (state.whatsappPage <= 1) return;

    state.whatsappPage--;
    renderWhatsappTable();
  });

  // Next page
  whatsappNextPage.addEventListener("click", () => {
    state.whatsappPage++;
    renderWhatsappTable();
  });

  // Conversations per page
  whatsappPageSize.addEventListener("change", () => {
    state.whatsappPageSize =
      Number(whatsappPageSize.value) || 10;

    state.whatsappPage = 1;
    renderWhatsappTable();
  });


  elements.veloxSearch
    .addEventListener(
      "input",
      () => {
        state.veloxPage = 1;
        renderVeloxTable();
      }
    );

  elements.veloxPrevPage.addEventListener(
    "click",
    () => {
      if (state.veloxPage > 1) {
        state.veloxPage -= 1;
        renderVeloxTable();
      }
    }
  );

  elements.veloxNextPage.addEventListener(
    "click",
    () => {
      state.veloxPage += 1;
      renderVeloxTable();
    }
  );

  elements.veloxPageSize.addEventListener(
    "change",
    () => {
      state.veloxPageSize =
        Number(
          elements.veloxPageSize.value
        ) || 10;

      state.veloxPage = 1;

      renderVeloxTable();
    }
  );

  elements.caseSearch.addEventListener(
    "input",
    () => {
      state.casePage = 1;
      renderCaseTable();
    }
  );

  elements.casePrevPage.addEventListener(
    "click",
    () => {
      if (state.casePage > 1) {
        state.casePage -= 1;
        renderCaseTable();
      }
    }
  );

  elements.caseNextPage.addEventListener(
    "click",
    () => {
      state.casePage += 1;
      renderCaseTable();
    }
  );

  elements.casePageSize.addEventListener(
    "change",
    () => {
      state.casePageSize =
        Number(
          elements.casePageSize.value
        ) || 10;

      state.casePage = 1;

      renderCaseTable();
    }
  );

  elements.globalSearch.addEventListener("keydown", (event) => {
    if (event.key === "Enter") handleGlobalSearch();
  });

  document.addEventListener(
    "input",
    (event) => {

      /*
        VELOX -> ZOHO CASE SEARCH
      */
      if (
        event.target.id ===
        "veloxManualCaseSearch"
      ) {
        const query =
          event.target.value
            .trim()
            .toLowerCase();

        const select =
          document.getElementById(
            "veloxManualCaseSelect"
          );

        if (!select) {
          return;
        }

        const matches =
          state.cases
            .filter(
              (caseItem) =>
                !caseItem.isDummy &&
                caseItem.zohoTicketId
            )
            .filter((caseItem) => {
              if (!query) {
                return true;
              }

              const searchable = [
                caseItem.id,
                caseItem.patient,
                caseItem.phone,
                caseItem.email,
                caseItem.zohoTicketId,
                ...(caseItem.tickets ?? [])
                  .map(
                    (ticket) =>
                      ticket.id
                  )
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

              return searchable.includes(
                query
              );
            });

        select.innerHTML = `
        <option value="">
          ${matches.length
            ? `${matches.length} matching case${matches.length === 1 ? "" : "s"}`
            : "No matching cases"
          }
        </option>

        ${matches
            .map(
              (caseItem) => `
              <option
                value="${escapeHtml(
                caseItem.id
              )}"
              >
                ${escapeHtml(
                caseItem.id
              )}
                ·
                ${escapeHtml(
                caseItem.patient
              )}
                ·
                ${escapeHtml(
                caseItem
                  .tickets?.[0]
                  ?.id || ""
              )}
              </option>
            `
            )
            .join("")}
      `;
      }


      /*
        ZOHO CASE -> VELOX SEARCH
      */
      if (
        event.target.id ===
        "caseManualVeloxSearch"
      ) {
        const query =
          event.target.value
            .trim()
            .toLowerCase();

        const select =
          document.getElementById(
            "caseManualVeloxSelect"
          );

        if (!select) {
          return;
        }

        const matches =
          state.veloxTranscripts
            .filter(
              (transcript) =>
                transcript.id &&
                String(
                  transcript.linkStatus ||
                  ""
                ).toLowerCase() !==
                "linked"
            )
            .filter(
              (transcript) => {
                if (!query) {
                  return true;
                }

                const searchable = [
                  transcript.id,
                  transcript.fileName,
                  transcript.participant,
                  transcript.phone,
                  transcript.email,
                  transcript.callDate
                ]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase();

                return searchable.includes(
                  query
                );
              }
            );

        select.innerHTML = `
        <option value="">
          ${matches.length
            ? `${matches.length} matching transcript${matches.length === 1 ? "" : "s"}`
            : "No matching transcripts"
          }
        </option>

        ${matches
            .map(
              (transcript) => `
              <option
                value="${escapeHtml(
                transcript.id
              )}"
              >
                ${escapeHtml(
                transcript.fileName ||
                transcript.id
              )}
                ·
                ${escapeHtml(
                transcript.participant ||
                "No participant"
              )}
                ·
                ${escapeHtml(
                transcript.callDate ||
                "No date"
              )}
              </option>
            `
            )
            .join("")}
      `;

        return;
      }
    }
  );

  document.addEventListener(
    "click",
    async (event) => {


      const caseWhatsappLinkButton =
        event.target.closest(
          "#caseManualWhatsappLinkButton"
        );

      if (caseWhatsappLinkButton) {
        const select = document.getElementById(
          "caseManualWhatsappSelect"
        );

        const selectedChatIds = Array.from(
          select?.selectedOptions || []
        )
          .map(option => String(option.value || "").trim())
          .filter(Boolean);

        const ticketId = String(
          caseWhatsappLinkButton.dataset.zohoTicketId || ""
        ).trim();

        if (!selectedChatIds.length || !ticketId) {
          showToast(
            "Select at least one WhatsApp chat."
          );
          return;
        }

        caseWhatsappLinkButton.disabled = true;
        caseWhatsappLinkButton.textContent = "Linking...";

        let linkedCount = 0;

        try {
          for (const chatId of selectedChatIds) {
            const response = await fetch(
              buildApiUrl(
                appConfig.endpoints.whatsappManualLink
              ),
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Accept: "application/json"
                },
                body: JSON.stringify({
                  action: "link",
                  chat_id: chatId,
                  linked_zoho_tickets_json: [ticketId]
                })
              }
            );

            const result = await response.json();

            if (!response.ok || result.success === false) {
              throw new Error(
                result.message ||
                result.error ||
                "Unable to link WhatsApp chat."
              );
            }

            linkedCount++;
          }

          await loadWhatsappConversations();

          const selectedCase = state.cases.find(
            item => item.id === state.selectedCaseId
          );

          if (selectedCase) {
            renderCaseDetail(selectedCase);
          }

          showToast(
            `${linkedCount} WhatsApp chat(s) linked successfully.`
          );

        } catch (error) {
          console.error(
            "WhatsApp linking failed:",
            error
          );

          // Refresh even if some links succeeded before an error.
          await loadWhatsappConversations();

          const selectedCase = state.cases.find(
            item => item.id === state.selectedCaseId
          );

          if (selectedCase) {
            renderCaseDetail(selectedCase);
          }

          showToast(
            `${linkedCount} linked. ${error.message}`
          );

        } finally {
          caseWhatsappLinkButton.disabled = false;
          caseWhatsappLinkButton.textContent =
            "Link Selected WhatsApp Chats";
        }

        return;
      }

      const caseVeloxLinkButton =
        event.target.closest(
          "#caseManualVeloxLinkButton"
        );

      if (caseVeloxLinkButton) {
        const select =
          document.getElementById(
            "caseManualVeloxSelect"
          );

        const selectedVeloxIds =
          Array.from(
            select?.selectedOptions || []
          )
            .map(
              option =>
                String(
                  option.value || ""
                ).trim()
            )
            .filter(Boolean);

        const caseId =
          String(
            caseVeloxLinkButton
              .dataset.caseId || ""
          ).trim();

        if (!selectedVeloxIds.length) {
          showToast(
            "Select at least one Velox transcript."
          );

          return;
        }

        caseVeloxLinkButton.disabled = true;

        caseVeloxLinkButton.textContent =
          "Linking...";

        try {

          for (
            const veloxId
            of selectedVeloxIds
          ) {

            await submitManualVeloxLink(
              veloxId,
              caseId
            );
          }

          showToast(
            `${selectedVeloxIds.length} Velox transcript${selectedVeloxIds.length === 1
              ? ""
              : "s"
            } linked successfully.`
          );

          const selectedCase =
            state.cases.find(
              item =>
                item.id === caseId
            );

          if (selectedCase) {
            renderCaseDetail(
              selectedCase
            );
          }

        } catch (error) {

          console.error(
            "Manual Velox link failed:",
            error
          );

          showToast(
            "Unable to link one or more Velox transcripts."
          );

          caseVeloxLinkButton.disabled =
            false;

          caseVeloxLinkButton.textContent =
            "Link Selected Velox Calls";
        }

        return;
      }

      const manualLinkButton =
        event.target.closest(
          "#veloxManualLinkButton"
        );

      if (manualLinkButton) {
        const select =
          document.getElementById(
            "veloxManualCaseSelect"
          );

        const selectedCaseIds =
          Array.from(
            select?.selectedOptions || []
          )
            .map(
              option =>
                String(
                  option.value || ""
                ).trim()
            )
            .filter(Boolean);

        if (!selectedCaseIds.length) {
          showToast(
            "Select at least one Zoho Case."
          );

          return;
        }

        manualLinkButton.disabled = true;
        manualLinkButton.textContent =
          "Linking...";

        try {
          const veloxId =
            manualLinkButton.dataset.veloxId;

          await submitManualVeloxLink(
            veloxId,
            selectedCaseIds
          );

          showToast(
            `${selectedCaseIds.length} Zoho Case${selectedCaseIds.length === 1
              ? ""
              : "s"
            } linked successfully.`
          );

          const refreshedTranscript =
            state.veloxTranscripts.find(
              (item) =>
                item.id === veloxId
            );

          if (refreshedTranscript) {
            renderVeloxDetail(
              refreshedTranscript
            );
          }
        } catch (error) {
          console.error(
            "Manual Velox link failed:",
            error
          );

          showToast(
            "Unable to link this transcript."
          );

          manualLinkButton.disabled =
            false;

          manualLinkButton.textContent =
            "Link Selected Zoho Cases";
        }

        return;
      }

      const veloxUnlinkTicketButton =
        event.target.closest(
          ".velox-unlink-ticket-button"
        );

      if (veloxUnlinkTicketButton) {

        const veloxId =
          String(
            veloxUnlinkTicketButton
              .dataset.veloxId || ""
          ).trim();

        const zohoTicketId =
          String(
            veloxUnlinkTicketButton
              .dataset.zohoTicketId || ""
          ).trim();

        if (
          !veloxId ||
          !zohoTicketId
        ) {
          showToast(
            "Unable to identify the link."
          );

          return;
        }

        veloxUnlinkTicketButton.disabled =
          true;

        veloxUnlinkTicketButton.textContent =
          "Unlinking...";

        try {

          await submitManualVeloxTicketUnlink(
            veloxId,
            zohoTicketId
          );

          showToast(
            "Zoho case unlinked successfully."
          );

          const refreshedTranscript =
            state.veloxTranscripts.find(
              (item) =>
                item.id === veloxId
            );

          if (refreshedTranscript) {
            renderVeloxDetail(
              refreshedTranscript
            );
          }

        } catch (error) {

          console.error(
            "Manual Zoho ticket unlink failed:",
            error
          );

          showToast(
            "Unable to unlink this Zoho case."
          );

          veloxUnlinkTicketButton.disabled =
            false;

          veloxUnlinkTicketButton.textContent =
            "Unlink";
        }

        return;
      }

      const veloxUnlinkButton =
        event.target.closest(
          "#veloxManualUnlinkButton"
        );

      if (veloxUnlinkButton) {
        veloxUnlinkButton.disabled =
          true;

        veloxUnlinkButton.textContent =
          "Unlinking...";

        try {
          await submitManualVeloxUnlink(
            veloxUnlinkButton.dataset.veloxId
          );

          showToast(
            "Transcript unlinked successfully."
          );

          const refreshedTranscript =
            state.veloxTranscripts.find(
              (item) =>
                item.id ===
                veloxUnlinkButton.dataset.veloxId
            );

          if (refreshedTranscript) {
            renderVeloxDetail(
              refreshedTranscript
            );
          }
        } catch (error) {
          console.error(
            "Manual Velox unlink failed:",
            error
          );

          showToast(
            "Unable to unlink this transcript."
          );

          veloxUnlinkButton.disabled =
            false;

          veloxUnlinkButton.textContent =
            "Unlink from Zoho Case";
        }

        return;
      }


      const caseWhatsappUnlinkButton =
        event.target.closest(
          ".case-whatsapp-unlink-button"
        );

      if (caseWhatsappUnlinkButton) {
        const chatId =
          caseWhatsappUnlinkButton.dataset.chatId;

        const ticketId =
          caseWhatsappUnlinkButton.dataset.zohoTicketId;

        if (!chatId || !ticketId) {
          showToast("Unable to identify WhatsApp link.");
          return;
        }

        if (!confirm("Unlink this WhatsApp chat from this Zoho ticket?")) {
          return;
        }

        caseWhatsappUnlinkButton.disabled = true;
        caseWhatsappUnlinkButton.textContent = "Unlinking...";

        try {
          const response = await fetch(
            buildApiUrl(appConfig.endpoints.whatsappManualLink),
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
              },
              body: JSON.stringify({
                action: "unlink",
                chat_id: chatId,
                unlink_zoho_ticket: ticketId
              })
            }
          );

          const result = await response.json();

          if (!response.ok || result.success === false) {
            throw new Error(
              result.message || result.error || "Unlink failed."
            );
          }

          await loadWhatsappConversations();

          const selectedCase = state.cases.find(
            item => item.id === state.selectedCaseId
          );

          if (selectedCase) {
            renderCaseDetail(selectedCase);
          }

          showToast("WhatsApp chat unlinked successfully.");

        } catch (error) {
          console.error("WhatsApp case unlink failed:", error);
          showToast("Unable to unlink WhatsApp chat.");

          caseWhatsappUnlinkButton.disabled = false;
          caseWhatsappUnlinkButton.textContent = "Unlink";
        }

        return;
      }

      const caseVeloxUnlinkButton =
        event.target.closest(
          ".case-velox-unlink-button"
        );

      if (caseVeloxUnlinkButton) {

        const veloxId =
          String(
            caseVeloxUnlinkButton
              .dataset.veloxId || ""
          ).trim();

        const zohoTicketId =
          String(
            caseVeloxUnlinkButton
              .dataset.zohoTicketId || ""
          ).trim();

        if (
          !veloxId ||
          !zohoTicketId
        ) {
          showToast(
            "Unable to identify the Velox link."
          );

          return;
        }

        caseVeloxUnlinkButton.disabled =
          true;

        caseVeloxUnlinkButton.textContent =
          "Unlinking...";

        try {

          await submitManualVeloxTicketUnlink(
            veloxId,
            zohoTicketId
          );

          showToast(
            "Velox call unlinked successfully."
          );

          const selectedCase =
            state.cases.find(
              item =>
                item.id ===
                state.selectedCaseId
            );

          if (selectedCase) {
            renderCaseDetail(
              selectedCase
            );
          }

        } catch (error) {

          console.error(
            "Manual Velox case unlink failed:",
            error
          );

          showToast(
            "Unable to unlink this Velox call."
          );

          caseVeloxUnlinkButton.disabled =
            false;

          caseVeloxUnlinkButton.textContent =
            "Unlink";
        }

        return;
      }

      const readMoreButton =
        event.target.closest(
          ".timeline-read-more"
        );

      if (readMoreButton) {
        const preview =
          readMoreButton
            .previousElementSibling;

        if (
          preview &&
          preview.classList.contains(
            "timeline-preview"
          )
        ) {
          const isExpanded =
            preview.classList.toggle(
              "expanded"
            );

          readMoreButton.textContent =
            isExpanded
              ? "Show less"
              : "Read more";
        }

        return;
      }


      const draftReplyButton =
        event.target.closest(
          "[data-ai-draft-reply]"
        );

      if (draftReplyButton) {
        event.preventDefault();

        const selectedCase =
          state.cases.find(
            item => item.id === state.selectedCaseId
          );

        const ticketId =
          String(selectedCase?.zohoTicketId || "").trim();

        const guidance =
          state.aiCaseGuidance.get(ticketId);

        const stepIndex =
          Number(draftReplyButton.dataset.stepIndex);

        const step =
          guidance?.nextSteps?.[stepIndex];

        if (
          !ticketId ||
          !guidance?.suggestionKey ||
          !Number.isInteger(stepIndex) ||
          stepIndex < 0 ||
          !step?.action
        ) {
          showToast(
            "Unable to find the selected next step. Please refresh the case."
          );
          return;
        }

        const originalText =
          draftReplyButton.textContent;

        draftReplyButton.disabled = true;
        draftReplyButton.textContent = "Drafting...";

        try {
          const response = await fetch(
            buildApiUrl(
              appConfig.endpoints.aiDraftReply
            ),
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
              },
              body: JSON.stringify({
                ticketId,
                suggestionKey: guidance.suggestionKey,
                caseIdentifier:
                  guidance.caseIdentifier || "",
                caseTicketIds:
                  guidance.caseTicketIds || [ticketId],
                party: step.party || "",
                action: step.action,
                classification:
                  step.classification || ""
              })
            }
          );

          if (!response.ok) {
            throw new Error(
              `Draft generation failed: HTTP ${response.status}`
            );
          }

          const result = await response.json();

          if (
            result.success !== true ||
            !result.subject ||
            !result.body
          ) {
            throw new Error(
              "AI returned an incomplete email draft."
            );
          }

          // Store the generated draft temporarily.
          // We will display it in an editable area next.
          state.currentEmailDraft = {
            ...result,
            caseId: selectedCase.id,
            stepIndex
          };

          // Show the draft under the selected next step.
          const draftContainer =
            document.createElement("div");

          draftContainer.className = "ai-email-draft";

          draftContainer.innerHTML = `
  <div style="font-weight: 700; margin-bottom: 10px;">
    AI Email Draft
  </div>

  <label style="display: block; margin-bottom: 5px;">
    Subject
  </label>
  <input
    class="ai-draft-subject"
    type="text"
    style="width: 100%; margin-bottom: 12px; padding: 8px;"
  >

  <label style="display: block; margin-bottom: 5px;">
    Email Body
  </label>
  <textarea
    class="ai-draft-body"
    rows="12"
    style="width: 100%; padding: 8px; resize: vertical;"
  ></textarea>

  <button
    type="button"
    class="media-view-button ai-draft-copy"
    style="margin-top: 10px;"
  >
    Copy Email
  </button>
`;

          draftContainer.querySelector(".ai-draft-subject").value =
            result.subject;

          draftContainer.querySelector(".ai-draft-body").value =
            result.body;

          // Remove any previously generated draft for this step.
          const existingDraft =
            draftReplyButton.parentElement.querySelector(
              ".ai-email-draft"
            );

          if (existingDraft) {
            existingDraft.remove();
          }

          draftReplyButton.parentElement.appendChild(draftContainer);

          draftContainer.querySelector(".ai-draft-copy")
            .addEventListener("click", async () => {
              const subject =
                draftContainer.querySelector(".ai-draft-subject").value;

              const body =
                draftContainer.querySelector(".ai-draft-body").value;

              try {
                await navigator.clipboard.writeText(
                  `Subject: ${subject}\n\n${body}`
                );

                showToast("Email copied to clipboard.");
              } catch (error) {
                showToast("Unable to copy email.");
              }
            });

          showToast(
            "Email draft generated successfully."
          );

          console.log(
            "Generated AI email draft:",
            result
          );

        } catch (error) {
          console.error(
            "Draft Reply generation failed:",
            error
          );

          showToast(
            "Unable to generate email draft."
          );

        } finally {
          draftReplyButton.disabled = false;
          draftReplyButton.textContent = originalText;
        }

        return;
      }

      const aiGuidanceResolveButton =
        event.target.closest(
          "[data-ai-guidance-resolve]"
        );

      if (aiGuidanceResolveButton) {
        event.preventDefault();

        const caseIdentifier =
          String(
            aiGuidanceResolveButton
              .dataset.caseIdentifier || ""
          ).trim();

        const dismissedAction =
          String(
            aiGuidanceResolveButton
              .dataset.dismissedAction || ""
          ).trim();

        if (
          !caseIdentifier ||
          !dismissedAction
        ) {
          showToast(
            "Unable to dismiss this AI guidance action."
          );

          return;
        }

        aiGuidanceResolveButton.disabled =
          true;

        aiGuidanceResolveButton.textContent =
          "Saving...";

        try {
          const resolutionCase =
            state.cases.find(
              item => item.id === state.selectedCaseId
            );

          const resolutionTicketId =
            String(resolutionCase?.zohoTicketId || "").trim();

          const resolutionGuidance =
            state.aiCaseGuidance.get(resolutionTicketId);

          await resolveAiGuidanceAction(
            resolutionTicketId,
            resolutionGuidance?.suggestionKey,
            resolutionGuidance?.caseIdentifier || caseIdentifier,
            dismissedAction
          );

          const selectedCase =
            state.cases.find(
              item =>
                item.id ===
                state.selectedCaseId
            );

          if (selectedCase) {
            const ticketId =
              String(
                selectedCase.zohoTicketId || ""
              ).trim();

            const guidance =
              state.aiCaseGuidance.get(
                ticketId
              );

            if (
              guidance &&
              Array.isArray(
                guidance.nextSteps
              )
            ) {
              const normalizeAction =
                value =>
                  String(value || "")
                    .trim()
                    .toLowerCase()
                    .replace(/\s+/g, " ");

              const dismissed =
                normalizeAction(
                  dismissedAction
                );

              guidance.nextSteps =
                guidance.nextSteps.filter(
                  step =>
                    normalizeAction(
                      step?.action
                    ) !== dismissed
                );

              state.aiCaseGuidance.set(
                ticketId,
                guidance
              );

              renderAiCaseGuidance(
                selectedCase
              );
            }
          }

          showToast(
            "AI guidance action dismissed."
          );

        } catch (error) {
          console.error(
            "AI guidance dismissal failed:",
            error
          );

          showToast(
            "Unable to dismiss this AI guidance action."
          );

          aiGuidanceResolveButton.disabled =
            false;

          aiGuidanceResolveButton.textContent =
            "Resolved / Not required";
        }

        return;
      }

      const mediaButton =
        event.target.closest(
          ".media-view-button[data-media-attachment-id]"
        );

      if (mediaButton) {
        openCaseMedia({
          ticketId:
            mediaButton.dataset
              .mediaTicketId,

          parentType:
            mediaButton.dataset
              .mediaParentType,

          parentId:
            mediaButton.dataset
              .mediaParentId,

          id:
            mediaButton.dataset
              .mediaAttachmentId,

          name:
            mediaButton.dataset
              .mediaFileName
        });

        return;
      }

      const veloxTarget =
        event.target.closest(
          "[data-velox-id]"
        );

      const chronologySourceButton =
        event.target.closest(
          ".chronology-source-button"
        );

      if (chronologySourceButton) {
        await navigateToChronologySource({
          sourceId:
            chronologySourceButton.dataset
              .chronologySourceId,

          channel:
            chronologySourceButton.dataset
              .chronologyChannel,

          ticketId:
            chronologySourceButton.dataset
              .chronologyTicketId,

          ticketNumber:
            chronologySourceButton.dataset
              .chronologyTicketNumber
        });

        return;
      }

      if (veloxTarget) {
        openVeloxTranscript(
          veloxTarget.dataset.veloxId
        );

        return;
      }

      const linkedTicketTarget =
        event.target.closest(
          ".linked-ticket-open-button"
        );

      if (linkedTicketTarget) {
        openLinkedTicketInNewTab(
          linkedTicketTarget.dataset.linkedTicketId
        );

        return;
      }

      const zohoTicketTarget =
        event.target.closest(
          ".zoho-ticket-open-button"
        );

      if (zohoTicketTarget) {
        openZohoTicketInNewTab(
          zohoTicketTarget.dataset.zohoTicketId
        );

        return;
      }

      const markHandledButton =
        event.target.closest(
          "[data-mark-reply-handled]"
        );

      if (markHandledButton) {
        event.preventDefault();

        const ticketId =
          markHandledButton.dataset
            .ticketId;

        const eventId =
          markHandledButton.dataset
            .eventId;

        markHandledButton.disabled = true;
        markHandledButton.textContent =
          "Saving...";

        try {
          await markReplyHandled(
            ticketId,
            eventId
          );
        } catch (error) {
          console.error(
            "Mark reply handled failed:",
            error
          );

          showToast(
            "Unable to mark this message as handled."
          );

          markHandledButton.disabled = false;
          markHandledButton.textContent =
            "Mark handled";
        }

        return;
      }

      const caseTarget =
        event.target.closest(
          "[data-case-id]"
        );
      if (caseTarget) openCase(caseTarget.dataset.caseId);

      const tab =
        event.target.closest(".tab");

      if (tab) {
        const tabName =
          tab.dataset.tab;

        activateTab(tabName);

        if (
          tabName === "ai-summary" &&
          state.selectedCaseId
        ) {
          const selectedCase =
            state.cases.find(
              item =>
                item.id === state.selectedCaseId
            );

          if (selectedCase) {
            generateAiCaseReport(
              selectedCase
            );
          }
        }
      }

      const ticketGroup =
        event.target.closest(
          ".timeline-ticket-group"
        );

      if (
        ticketGroup &&
        ticketGroup.open &&
        ticketGroup.dataset.ticketGroupLoaded !== "true"
      ) {
        const ticketId =
          String(
            ticketGroup.dataset.ticketGroupId || ""
          ).trim();

        const channel =
          ticketGroup.dataset.ticketGroupChannel || "";

        if (!ticketId) {
          return;
        }

        const content =
          ticketGroup.querySelector(
            ".timeline-ticket-group-content"
          );

        if (content) {
          content.innerHTML = `
      <div class="empty-state">
        Loading ticket history…
      </div>
    `;
        }

        fetchZohoTicketDetail(ticketId)
          .then((detail) => {

            const interactions =
              Array.isArray(detail.interactions)
                ? detail.interactions
                : [];

            state.detailCache.set(
              ticketId,
              {
                interactions,
                totalThreads:
                  detail.totalThreads,
                totalComments:
                  detail.totalComments
              }
            );

            const filtered =
              channel === "email"
                ? interactions.filter(
                  (item) =>
                    item.channel === "email" ||
                    item.channel === "comment"
                )
                : interactions.filter(
                  (item) =>
                    item.channel === channel
                );

            if (content) {
              content.innerHTML =
                renderTimelineInteractions(
                  filtered
                );
            }

            ticketGroup.dataset.ticketGroupLoaded =
              "true";

            const count =
              ticketGroup.querySelector(
                ".timeline-group-count"
              );

            if (count) {
              count.textContent =
                filtered.length;
            }

            elements.timelineCount.textContent =
              document.querySelectorAll(
                ".timeline-entry"
              ).length;

          })
          .catch((error) => {

            console.error(
              "Unable to load ticket history:",
              error
            );

            if (content) {
              content.innerHTML = `
          <div class="empty-state">
            Unable to load ticket history.
          </div>
        `;
            }
          });
      }

      const segment = event.target.closest("#timelineFilters .segment");
      if (segment && state.selectedCaseId) {
        document.querySelectorAll("#timelineFilters .segment").forEach((item) => item.classList.remove("active"));
        segment.classList.add("active");
        state.activeTimelineChannel = segment.dataset.channel;
        const selectedCase = state.cases.find((item) => item.id === state.selectedCaseId);
        if (selectedCase) renderTimeline(selectedCase);
      }


      const saveKnowledgeBaseButton =
        event.target.closest("#saveKnowledgeBaseButton");

      const saveCaseKnowledgeBaseButton =
        event.target.closest("#saveCaseKnowledgeBaseButton");

      const saveClientKnowledgeBaseButton =
        event.target.closest("#saveClientKnowledgeBaseButton");

      if (
        saveKnowledgeBaseButton ||
        saveCaseKnowledgeBaseButton ||
        saveClientKnowledgeBaseButton
      ) {
        const reviewInput =
          document.getElementById("opsReviewInput");

        const review = reviewInput?.value.trim() || "";

        if (!review) {
          showToast("Please enter an Ops review first.");
          return;
        }

        const selectedCase = state.cases.find(
          item => item.id === state.selectedCaseId
        );

        if (!selectedCase?.zohoTicketId) {
          showToast("No valid case is selected.");
          return;
        }

        const ticketId = String(selectedCase.zohoTicketId).trim();
        const guidance = state.aiCaseGuidance.get(ticketId);

        const knowledgeType = saveClientKnowledgeBaseButton
          ? "client_specific"
          : saveCaseKnowledgeBaseButton
            ? "case_specific"
            : "general";

        const selectedClientIds = [
          ...document.querySelectorAll(
            '.ops-client-option input[name="opsClient"]:checked'
          )
        ].map(input => input.value);

        if (
          knowledgeType === "client_specific" &&
          selectedClientIds.length === 0
        ) {
          showToast("Please select at least one client.");
          return;
        }

        const selectedClientNames = CLIENT_KNOWLEDGE_LIST
          .filter(client => selectedClientIds.includes(client.id))
          .map(client => client.name);

        const clickedButton =
          saveKnowledgeBaseButton ||
          saveCaseKnowledgeBaseButton ||
          saveClientKnowledgeBaseButton;

        const originalText = clickedButton.textContent;

        const caseTicketIds = [
          ticketId,
          ...(selectedCase.relatedTickets || [])
            .map(item => String(item.ticketId || "").trim())
            .filter(Boolean)
        ];

        const payload = {
          feedbackText: review,
          knowledgeType,
          submittedBy: "Ops User",
          caseIdentifier:
            guidance?.caseIdentifier ||
            selectedCase.ulinkSgCaseId ||
            "",
          ticketId,
          suggestionKey:
            guidance?.suggestionKey ||
            `zoho_ticket:${ticketId}`,
          caseTicketIds: [...new Set(caseTicketIds)],
          clientIds:
            knowledgeType === "client_specific"
              ? selectedClientIds
              : []
        };

        const destination = {
          general: "General Knowledge Base",
          case_specific: "Case-Specific Knowledge Base",
          client_specific: "Client Knowledge Base"
        }[knowledgeType];

        const clientDetails =
          knowledgeType === "client_specific"
            ? `\n\nSelected clients: ${selectedClientNames.join(", ")}`
            : "";

        const confirmed = window.confirm(
          `Are you sure you want to save this Ops review to the ${destination}?${clientDetails}`
        );

        if (!confirmed) {
          return;
        }

        const buttons = [
          document.getElementById("saveKnowledgeBaseButton"),
          document.getElementById("saveCaseKnowledgeBaseButton"),
          document.getElementById("saveClientKnowledgeBaseButton")
        ].filter(Boolean);

        buttons.forEach(button => {
          button.disabled = true;
        });

        clickedButton.textContent = "Saving...";

        try {
          const response = await fetch(
            buildApiUrl(appConfig.endpoints.aiOpsReviewSave),
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
              },
              body: JSON.stringify(payload)
            }
          );

          if (!response.ok) {
            throw new Error(`Save failed: HTTP ${response.status}`);
          }

          const result = await response.json();

          if (result.success !== true) {
            throw new Error(
              result.message || "Unable to save review."
            );
          }

          reviewInput.value = "";

          if (knowledgeType === "client_specific") {
            document.querySelectorAll(
              '.ops-client-option input[name="opsClient"]'
            ).forEach(input => {
              input.checked = false;
            });
          }

          showToast(`Saved to ${destination}.`);

        } catch (error) {
          console.error("Ops Review save failed:", error);
          showToast("Unable to save Ops review. Please try again.");

        } finally {
          buttons.forEach(button => {
            button.disabled = false;
          });

          clickedButton.textContent = originalText;
        }

        return;
      }

      const aiRegenerateButton =
        event.target.closest(
          ".ai-case-report-regenerate, .ai-case-report-retry"
        );

      if (
        aiRegenerateButton &&
        state.selectedCaseId
      ) {
        const selectedCase =
          state.cases.find(
            item =>
              item.id === state.selectedCaseId
          );

        if (selectedCase) {
          generateAiCaseReport(
            selectedCase,
            true
          );
        }
      }

      const chronologyRetryButton =
        event.target.closest(
          ".master-chronology-retry"
        );

      if (
        chronologyRetryButton &&
        state.selectedCaseId
      ) {
        const selectedCase =
          state.cases.find(
            item =>
              item.id ===
              state.selectedCaseId
          );

        if (selectedCase) {
          generateAiMasterChronology(
            selectedCase,
            true
          );
        }

        return;
      }
    });

  document.addEventListener("keydown", (event) => {
    const veloxTarget =
      event.target.closest?.(
        "[data-velox-id]"
      );

    if (
      veloxTarget &&
      (
        event.key === "Enter" ||
        event.key === " "
      )
    ) {
      event.preventDefault();

      openVeloxTranscript(
        veloxTarget.dataset.veloxId
      );

      return;
    }
    if (event.key === "Escape") elements.sidebar.classList.remove("open");
    const target = event.target.closest?.("[data-case-id]");
    if (target && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openCase(target.dataset.caseId);
    }
  });
}

document
  .querySelectorAll(".relationship-tab")
  .forEach(button => {

    button.addEventListener(
      "click",
      () => {

        document
          .querySelectorAll(".relationship-tab")
          .forEach(btn =>
            btn.classList.remove("active")
          );

        button.classList.add("active");

        state.relationshipFilter =
          button.dataset.type;

        state.casePage = 1;

        renderCaseTable();

        if (state.relationshipFilter === "Child" || state.relationshipFilter === "linked") {
          loadChildCasesOnDemand();

        } else if (state.relationshipFilter === "unreplied") {
          loadUnrepliedCasesOnDemand();
        }
      }
    );

  });

function renderDashboard() {
  elements.navCaseCount.textContent =
    state.cases.filter(item =>
      String(item.associatedType || "")
        .trim()
        .toLowerCase() !== "child"
    ).length;
  elements.lastUpdatedText.textContent = state.generatedAt
    ? formatTicketDate(state.generatedAt)
    : formatCurrentTime();
  elements.ingestionUpdatedText.textContent = formatCurrentTime();

  renderDataSourceStatus();
  renderKpis();
  renderCaseTable();
  renderUnmatched();
  renderVeloxTable();
  renderIngestion();

  if (state.selectedCaseId) {
    const selectedCase =
      [...state.cases, ...state.unrepliedCases].find(
        (item) => item.id === state.selectedCaseId
      );

    if (selectedCase) {
      renderCaseDetail(selectedCase);
    } else {
      state.selectedCaseId = null;
      showView("cases");
    }
  }
}

function buildSnapshotSignature(snapshot) {
  return JSON.stringify({
    mode: snapshot.mode,

    cases: snapshot.cases.map((item) => ({
      id: item.id,
      status: item.status,
      updatedAt: item.updatedAt,
      updatedTime: item.updatedTime,
      matchState: item.matchState,
      matchConfidence: item.matchConfidence,
      caseDescription: item.caseDescription,

      tickets: item.tickets.map((ticket) => ({
        id: ticket.id,
        status: ticket.status,
        subject: ticket.subject
      })),

      ai: {
        status: item.ai?.status || "",
        generatedAt:
          item.ai?.generatedAt || "",
        confidence:
          Number(item.ai?.confidence || 0),
        summary: item.ai?.summary || "",
        latestUpdate:
          item.ai?.latestUpdate || "",
        nextStep: item.ai?.nextStep || ""
      }
    })),

    unmatched: snapshot.unmatched.map(
      (item) => ({
        id: item.id,
        received: item.received,
        confidence: item.confidence
      })
    )
  });
}

function isCasesOverviewActive() {
  return Boolean(
    document
      .getElementById("view-cases")
      ?.classList.contains("active")
  );
}

async function refreshDashboardData() {
  // Prevent overlapping requests when the
  // previous request is still running.
  if (state.refreshInProgress) {
    return;
  }

  state.refreshInProgress = true;

  try {
    const snapshot =
      await dataRepository.getDashboardSnapshot();

    /*
  IMPORTANT:
  Never replace already-loaded LIVE data
  with dummy data because of a temporary
  Zoho / n8n refresh failure.
*/
    const alreadyHasLiveData =
      state.dataMode === "live" &&
      state.cases.some(
        item => !item.isDummy
      );

    if (
      alreadyHasLiveData &&
      snapshot.mode !== "live"
    ) {
      console.warn(
        "Background refresh returned non-live data. Keeping current live dashboard."
      );

      return;
    }

    /*
      Also protect against an unexpected
      empty live response wiping the dashboard.
    */
    if (
      alreadyHasLiveData &&
      snapshot.mode === "live" &&
      Array.isArray(snapshot.cases) &&
      snapshot.cases.length === 0
    ) {
      console.warn(
        "Background refresh returned 0 live cases. Keeping current dashboard."
      );

      return;
    }

    const newSignature =
      buildSnapshotSignature(snapshot);

    const dataChanged =
      newSignature !==
      state.snapshotSignature;

    state.generatedAt =
      snapshot.generatedAt;

    // Data is unchanged. Update only the
    // refresh timestamp without rebuilding
    // the dashboard HTML.
    if (!dataChanged) {
      elements.lastUpdatedText.textContent =
        state.generatedAt
          ? formatTicketDate(
            state.generatedAt
          )
          : formatCurrentTime();

      elements.ingestionUpdatedText.textContent =
        formatCurrentTime();

      return;
    }

    const previousScrollPosition =
      window.scrollY;

    state.cases = mergeChildCases(snapshot.cases);

    // Restore any ticket details already retrieved
    // from the separate Zoho detail endpoint.
    for (const caseItem of state.cases) {
      const ticketId = String(
        caseItem.zohoTicketId ?? ""
      ).trim();

      const cachedDetail =
        state.detailCache.get(ticketId);

      if (!cachedDetail) {
        continue;
      }

      caseItem.interactions =
        cachedDetail.interactions;

      caseItem.totalThreads =
        cachedDetail.totalThreads;

      caseItem.totalComments =
        cachedDetail.totalComments;

      caseItem.detailLoaded = true;
    }

    state.unmatched = snapshot.unmatched;
    state.ingestion = snapshot.ingestion;
    state.dataMode = snapshot.mode;
    state.dataMessage = snapshot.message;
    state.snapshotSignature =
      newSignature;

    renderDashboard();

    // Preserve the user's current page position.
    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: previousScrollPosition,
        behavior: "auto"
      });
    });
  } catch (error) {
    console.error(
      "Silent dashboard refresh failed:",
      error
    );

    // Keep the current screen visible.
    // Do not replace it with dummy records
    // because one background refresh failed.
  } finally {
    state.refreshInProgress = false;

    if (state.zohoInitialLoading) {
      state.zohoInitialLoading = false;
      renderCaseTable();
    }
  }
}


async function loadWhatsappConversations() {
  state.whatsappLoading = true;
  state.whatsappError = null;

  try {
    const conversations =
      await fetchWhatsappConversations();

    state.whatsappConversations =
      conversations.sort((a, b) =>
        new Date(b.lastMessageAt || 0).getTime() -
        new Date(a.lastMessageAt || 0).getTime()
      );

    state.whatsappPage = 1;

  } catch (error) {
    console.error(
      "WhatsApp conversations could not be loaded:",
      error
    );

    state.whatsappError =
      error.message || "Connection failed";

    // Do not replace previously loaded data
    // if a later refresh fails.

  } finally {
    state.whatsappLoading = false;
    renderWhatsappTable();
  }
}


async function initializeDashboard() {
  try {
    bindEvents();

    // Show loading messages immediately.
    renderCaseTable();
    renderVeloxTable();

    state.whatsappLoading = true;
    renderWhatsappTable();


    // Start all dashboard data requests independently.
    const zohoLoad = refreshDashboardData();

    refreshVeloxData();
    loadWhatsappConversations();

    // Preload Child and Unreplied tickets automatically.
    loadChildCasesOnDemand();
    loadUnrepliedCasesOnDemand();

    // Wait for Zoho before restoring a previously opened case.
    await zohoLoad;

    const params =
      new URLSearchParams(
        window.location.search
      );

    const openTicketId =
      String(
        params.get("openTicket") || ""
      ).trim();


    if (openTicketId) {
      const findOpenedCase = () =>
        [...state.cases, ...state.unrepliedCases].find(
          item =>
            String(item.zohoTicketId || "").trim() ===
            openTicketId
        );

      let matchingCase = findOpenedCase();

      // Child tickets load separately from Parent tickets.
      if (!matchingCase) {
        await loadChildCasesOnDemand();
        matchingCase = findOpenedCase();
      }

      // Also support cases opened from Unreplied.
      if (!matchingCase) {
        await loadUnrepliedCasesOnDemand();
        matchingCase = findOpenedCase();
      }

      if (matchingCase) {
        await openCase(matchingCase.id);
      } else {
        console.warn(
          "Previously opened Zoho ticket could not be restored:",
          openTicketId
        );
      }
    }

    window.setInterval(() => {
      /*
        Do not rebuild the main dashboard
        while Ops is working inside another
        CMS view or an opened case.
      */
      if (
        document.hidden ||
        !isCasesOverviewActive()
      ) {
        return;
      }

      refreshDashboardData().catch(
        (error) => {
          console.error(
            "Automatic dashboard refresh failed:",
            error
          );
        }
      );
    }, appConfig.zohoRefreshIntervalMs);

    document.addEventListener(
      "visibilitychange",
      () => {
        if (
          document.hidden ||
          !isCasesOverviewActive()
        ) {
          return;
        }

        refreshDashboardData().catch(
          (error) => {
            console.error(
              "Dashboard refresh after tab activation failed:",
              error
            );
          }
        );
      }
    );
  } catch (error) {
    console.error("Dashboard initialization failed:", error);
    showToast("Unable to load the dashboard data.");
  }
}

document.addEventListener(
  "change",
  (event) => {
    const timelineTicketSelect =
      event.target.closest(
        "#timelineTicketSelect"
      );

    if (!timelineTicketSelect) {
      return;
    }

    switchTimelineTicket(
      timelineTicketSelect.value
    );
  }
);

async function initializeAuth() {
  try {
    const authenticated =
      await checkSession();

    if (authenticated) {
      showApp();
      return;
    }

    showLogin();
  } catch {
    showLogin();
  }
}

initializeAuth();

async function initializeAuth() {
  try {
    const authenticated =
      await checkSession();

    if (authenticated) {
      showApp();
      await initializeDashboard();
      return;

    }

    showLogin();
  } catch {
    showLogin();
  }
}