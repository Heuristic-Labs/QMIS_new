# WhatsApp message templates (AskEva / Meta) - Queen Mira International School

## Already approved in the AskEva account (verified on the Manage Template page)

These four match what the ERP sends, so use them instead of templates 4-7 below.
Variable order was checked against the real template text.

| ERP event | AskEva template | Text | ERP sends |
|---|---|---|---|
| Fee receipt | `fee_payment_done` | Hello {{1}}, payment of {{2}} received for {{3}}. Receipt no. {{4}}. | name, amount, student, receipt no. |
| Fee due reminder | `fee_due_reminder` | Hello {{1}}, fee reminder: {{2}} amount {{3}} is due on {{4}}. Please pay via parent portal. | student, fee label, amount, due date |
| Payment link | `fee_payment_link` | Hello {{1}}, please pay {{2}} for school fees. Reference {{3}}. Pay securely using this link: {{4}}. | student, amount, reference, link |
| Result published | `result_published` | Hello {{1}}, {{2}} result for {{3}} is now available in the parent/student portal. | student, exam, subject |

Still to create (no template exists yet): enquiry, admission, enrollment (templates 1-3 below).
Other approved templates in the account that the ERP does not send yet: `gatepass_out` (8 variables),
`gatepass_in` (7 variables), `school_appointment` (QR document header, {{name}}), `login_otp` ({{1}} code),
`parent_id_card_reference` (image header, {{Name}}), `statusapr5` (marketing video).

Create these 7 templates in the AskEva dashboard (https://my.askeva.io/) and submit them for Meta approval.
The variable order below matches exactly what the ERP sends (`backend/app/services/integrations/whatsapp_events.py`),
so do not reorder `{{1}}`, `{{2}}`, ... when creating them.

## Settings for every template

| Field | Value |
|---|---|
| Category | **Utility** (transactional notices) |
| Language | English (`en`) |
| Header / Footer / Buttons | None (plain text body only) |
| Name rules | lowercase letters, numbers, underscores only |

## Meta approval rules

- A variable cannot be the first or last thing in the body. Every body below starts and ends with text.
- Two variables cannot sit next to each other without text between them.
- Each variable needs a sample value when you submit (provided below).
- Keep promotional wording out. Utility templates are rejected if they sound like marketing.

---

## 1. `qmis_enquiry_received` -> `WHATSAPP_TEMPLATE_ENQUIRY`

Variables: `{{1}}` student name, `{{2}}` class, `{{3}}` enquiry reference

```
Dear Parent,

Thank you for your interest in Queen Mira International School.

We have received your admission enquiry for {{1}} (Class {{2}}). Your reference number is {{3}}.

Our admissions team will contact you shortly. Please keep this reference number for future communication.

Queen Mira International School
```

Samples: `Aarav Kumar`, `LKG`, `ENQ-2026-0042`

---

## 2. `qmis_admission_recorded` -> `WHATSAPP_TEMPLATE_ADMISSION`

Variables: `{{1}}` student name, `{{2}}` class, `{{3}}` admission number

```
Dear Parent,

We are pleased to confirm that the admission of {{1}} to Class {{2}} has been recorded at Queen Mira International School.

Admission Number: {{3}}

Please keep this number for all future communication with the school.

Queen Mira International School
```

Samples: `Aarav Kumar`, `LKG`, `ADM-2026-0107`

---

## 3. `qmis_student_enrolled` -> `WHATSAPP_TEMPLATE_ENROLLMENT`

Variables: `{{1}}` student name, `{{2}}` class, `{{3}}` admission number

```
Dear Parent,

Welcome to Queen Mira International School. {{1}} has been successfully enrolled in Class {{2}}.

Admission Number: {{3}}

Parent portal access details will be shared as per the school process.

Queen Mira International School
```

Samples: `Aarav Kumar`, `LKG`, `ADM-2026-0107`

---

## 4. `qmis_fee_receipt` -> `WHATSAPP_TEMPLATE_FEE_RECEIPT`

Variables: `{{1}}` parent/student name, `{{2}}` amount paid, `{{3}}` student name, `{{4}}` receipt number

```
Dear {{1}},

Thank you. We have received your fee payment of {{2}} for {{3}}.

Receipt Number: {{4}}

This is an automated confirmation from Queen Mira International School. For any query, please contact the accounts office.
```

Samples: `Aarav Kumar`, `Rs. 12,500`, `Aarav Kumar`, `RCPT-2026-1180`

---

## 5. `qmis_fee_due_reminder` -> `WHATSAPP_TEMPLATE_FEE_DUE`

Variables: `{{1}}` student name, `{{2}}` fee description, `{{3}}` amount, `{{4}}` due date

```
Dear Parent,

This is a gentle reminder from Queen Mira International School regarding the fee of {{1}}.

Fee: {{2}}
Amount Due: {{3}}
Due Date: {{4}}

Kindly make the payment through the parent portal or at the school accounts office. Please ignore this message if you have already paid.

Thank you.
```

Samples: `Aarav Kumar`, `Term 1 Tuition Fee`, `Rs. 12,500`, `10 Jan 2027`

---

## 6. `qmis_fee_payment_link` -> `WHATSAPP_TEMPLATE_PAYMENT_LINK`

Variables: `{{1}}` student name, `{{2}}` amount, `{{3}}` reference, `{{4}}` payment link

```
Dear Parent,

Here is the secure payment link for the school fee of {{1}}.

Amount: {{2}}
Reference: {{3}}

Pay securely here: {{4}}

If you did not expect this message, please contact the school accounts office. Never share your card, UPI PIN or OTP with anyone.

Queen Mira International School
```

Samples: `Aarav Kumar`, `Rs. 12,500`, `PAY-2026-0381`, `https://pay.example.com/abc123`

Note: Meta may ask for the link to be a button instead of body text. If it is rejected, change
the last line to a "Visit website" URL button and keep `{{4}}` as the button's dynamic URL suffix
(this needs a small code change in `askeva.py`).

---

## 7. `qmis_result_published` -> `WHATSAPP_TEMPLATE_RESULT`

Variables: `{{1}}` student name, `{{2}}` exam name, `{{3}}` subject

```
Dear Parent,

The result for {{1}} has been published at Queen Mira International School.

Exam: {{2}}
Subject: {{3}}

Please log in to the parent portal to view the full result.

Queen Mira International School
```

Samples: `Aarav Kumar`, `Unit Test 1`, `Mathematics`

---

## After approval - fill these in `backend/.env` (and in the AWS ECS task)

```
WHATSAPP_TEMPLATE_LANGUAGE=en
WHATSAPP_TEMPLATE_ENQUIRY=qmis_enquiry_received
WHATSAPP_TEMPLATE_ADMISSION=qmis_admission_recorded
WHATSAPP_TEMPLATE_ENROLLMENT=qmis_student_enrolled
WHATSAPP_TEMPLATE_FEE_RECEIPT=qmis_fee_receipt
WHATSAPP_TEMPLATE_FEE_DUE=qmis_fee_due_reminder
WHATSAPP_TEMPLATE_PAYMENT_LINK=qmis_fee_payment_link
WHATSAPP_TEMPLATE_RESULT=qmis_result_published
```

The template names above must match the names you create in AskEva exactly.
