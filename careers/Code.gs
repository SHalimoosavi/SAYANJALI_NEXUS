/**
 * SAYANJALI NEXUS Careers — Google Apps Script email endpoint.
 * Deploy as a Web app: execute as the owner; access: anyone.
 * Candidate information is sent by email only. No spreadsheet or log writes.
 */
var CAREERS_INBOX = "careers.sayanjali@gmail.com";
var MAX_CV_BYTES = 5 * 1024 * 1024;
var ALLOWED_POSITIONS = {
  "SYJ-BD-001": "Remote Freelance Business Development / Lead Generation Associate",
  "GENERAL": "General application"
};
var ALLOWED_FILES = {
  "application/pdf": [".pdf"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"]
};

function doPost(e) {
  try {
    var payload = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var candidate = validatePayload_(payload);
    if (candidate.honeypot) return json_({ ok: false, error: "Application could not be accepted." });
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var cache = CacheService.getScriptCache();
      var key = "career:" + digest_(candidate.email.toLowerCase());
      if (cache.get(key)) return json_({ ok: false, error: "A recent application from this email address was already received. Please wait before trying again." });
      var attachment = Utilities.newBlob(candidate.cvBytes, candidate.cvMime, candidate.cvName);
      var subject = "Careers application — " + candidate.position + " — " + candidate.fullName;
      var plain = buildPlainBody_(candidate);
      var html = buildHtmlBody_(candidate);
      GmailApp.sendEmail(CAREERS_INBOX, subject, plain, {
        htmlBody: html,
        attachments: [attachment],
        replyTo: candidate.email,
        name: "SAYANJALI NEXUS Careers"
      });
      cache.put(key, "sent", 600);
      var acknowledgementSent = true;
      try {
        GmailApp.sendEmail(candidate.email, "We received your application — SAYANJALI NEXUS", 
          "Thank you for applying to SAYANJALI NEXUS. Your application has been received for " + candidate.position + ". Our team will review it and contact you if there is a suitable next step. This message is an acknowledgement, not a job offer.",
          { name: "SAYANJALI NEXUS Careers" });
      } catch (ackError) {
        acknowledgementSent = false;
      }
      return json_({ ok: true, message: "Application received.", acknowledgementSent: acknowledgementSent });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return json_({ ok: false, error: safeError_(error) });
  }
}

function validatePayload_(p) {
  var required = ["fullName", "email", "phone", "location", "position", "experience", "availability", "message", "cvName", "cvMime", "cvBase64"];
  for (var i = 0; i < required.length; i++) {
    if (typeof p[required[i]] !== "string" || !p[required[i]].trim()) throw new Error("Please complete all required fields and attach a CV.");
  }
  if (p.honeypot && String(p.honeypot).trim()) return { honeypot: true };
  var fullName = clean_(p.fullName, 120), email = clean_(p.email, 254).toLowerCase();
  var phone = clean_(p.phone, 40), location = clean_(p.location, 120);
  var experience = clean_(p.experience, 1500), availability = clean_(p.availability, 120);
  var message = clean_(p.message, 3000), positionId = clean_(p.position, 80);
  if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid name and email address.");
  if (phone.length < 7 || location.length < 2 || experience.length < 2 || availability.length < 2 || message.length < 2) throw new Error("Please check the required application fields.");
  if (!ALLOWED_POSITIONS[positionId]) throw new Error("Please select a valid position.");
  var portfolio = clean_(p.portfolio || "", 500);
  if (portfolio && !/^https:\/\//i.test(portfolio)) throw new Error("Portfolio links must start with https://.");
  var fileName = clean_(p.cvName, 180), mime = clean_(p.cvMime, 100).toLowerCase();
  var ext = fileName.toLowerCase().slice(fileName.lastIndexOf("."));
  if (!ALLOWED_FILES[mime] || ALLOWED_FILES[mime].indexOf(ext) === -1) throw new Error("CV must be a PDF, DOC or DOCX file.");
  if (typeof p.cvBase64 !== "string" || p.cvBase64.length > Math.ceil(MAX_CV_BYTES * 4 / 3) + 16) throw new Error("CV exceeds the 5 MB limit.");
  var bytes;
  try { bytes = Utilities.base64Decode(p.cvBase64); } catch (decodeError) { throw new Error("The CV file could not be decoded. Please upload it again."); }
  if (!bytes || bytes.length === 0 || bytes.length > MAX_CV_BYTES) throw new Error("CV must be no larger than 5 MB.");
  if (!validFileSignature_(bytes, mime)) throw new Error("The uploaded file contents do not match the selected CV format.");
  if (p.consent !== true && p.consent !== "true") throw new Error("Please confirm the application privacy consent.");
  return { fullName: fullName, email: email, phone: phone, location: location, position: ALLOWED_POSITIONS[positionId], positionId: positionId, experience: experience, portfolio: portfolio, availability: availability, message: message, cvName: fileName, cvMime: mime, cvBytes: bytes };
}

function validFileSignature_(b, mime) {
  if (mime === "application/pdf") return b.length >= 5 && b[0] === 37 && b[1] === 80 && b[2] === 68 && b[3] === 70 && b[4] === 45;
  if (mime === "application/msword") return b.length >= 4 && b[0] === 208 && b[1] === 207 && b[2] === 17 && b[3] === 224;
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return b.length >= 4 && b[0] === 80 && b[1] === 75 && b[2] === 3 && b[3] === 4;
  return false;
}
function buildPlainBody_(c) {
  return ["New Careers application", "", "Name: " + c.fullName, "Email: " + c.email, "Phone / WhatsApp: " + c.phone, "City / Country: " + c.location, "Position: " + c.position, "Relevant experience: " + c.experience, "Portfolio / LinkedIn / GitHub: " + (c.portfolio || "Not provided"), "Availability: " + c.availability, "", "Message:", c.message, "", "CV attached: " + c.cvName].join("\n");
}
function buildHtmlBody_(c) {
  function h(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  var rows = [["Name", c.fullName], ["Email", c.email], ["Phone / WhatsApp", c.phone], ["City / Country", c.location], ["Position", c.position], ["Relevant experience", c.experience], ["Portfolio / LinkedIn / GitHub", c.portfolio || "Not provided"], ["Availability", c.availability], ["Message", c.message], ["CV", c.cvName]];
  return "<h2>New Careers application</h2><table cellpadding=\"6\" cellspacing=\"0\" border=\"1\">" + rows.map(function (r) { return "<tr><th align=\"left\">" + h(r[0]) + "</th><td>" + h(r[1]).replace(/\n/g, "<br>") + "</td></tr>"; }).join("") + "</table>";
}
function clean_(value, max) { var s = String(value || "").trim(); if (s.length > max) throw new Error("One or more fields exceed the allowed length."); return s; }
function digest_(value) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value, Utilities.Charset.UTF_8)).replace(/=+$/, ""); }
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function safeError_(error) { var message = String(error && error.message || "The application could not be processed."); return message.slice(0, 220); }
