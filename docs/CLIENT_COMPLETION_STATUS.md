# Queen Mira ERP — completion update

| Status | Meaning |
|---|---|
| Complete | The screen saves to the server. The record is still there after refresh. |
| Partial | The screen is connected, and one step is still open. |
| Pending API | The screen is in place. The server action it needs does not exist yet, so it does not pretend to save. |

---

## 1. School lifecycle — complete

| Step | Who uses it | Status |
|---|---|---|
| Enquiry, admission, fee gate, enroll | Front Office, Account Head | Complete |
| Place student in class and section | Coordinator, Principal, Director, Admin | Complete |
| Coordinator grade bands | Principal, Director, Admin | Complete |
| Teacher allocation | Principal | Complete |
| Class timetable | Principal, Admin, Teacher, Coordinator | Complete |
| Exam schedule and Director approval | Teacher, Coordinator, Principal, Director | Complete |
| Marks, approvals, report cards | Teacher through Director | Complete |
| Class attendance | Teacher, Coordinator, Admin | Complete |
| Parent fee checkout | Parent, through Razorpay | Complete, when the campus Razorpay key is set |
| Hostel assignment and hostel fee record | Hostel Warden | Complete |
| Staff leave | Staff, department head, HR | Complete |
| Promotion | Coordinator, Principal, Director, Admin | Complete |
| Audit log screen | Roles allowed to read audit | Complete |
| Chat and star-of-the-month | Signed-in roles | Complete |

---

## 2. Canteen, Housekeeping, Maintenance, Auditors

| Role | Screen | Status | What is saved |
|---|---|---|---|
| Canteen | Menu | Complete | Menu row, status Active |
| Canteen | Inventory | Complete | Stock row. An empty name is refused |
| Canteen | Requests | Partial | Request is stored as Pending. Joint Director approval is a separate step and was not tested |
| Canteen | Orders | Pending API | Needs an order API: customer, menu items, payment, stock reservation, receipt |
| Canteen | Announcements | Complete | Uses the shared announcements API |
| Housekeeping | Lost and found | Complete | Saved item, for example LF-2026-0001 |
| Housekeeping | Inventory, requirements, purchase, duty, schedules | Complete | Saved on the housekeeping collections |
| Maintenance | Spares, requests, purchase, requirements | Complete | Each register saves its own row |
| Maintenance | Campus work orders | Pending API | Needs a work-order record: type, block, reporter, technician, issue, priority, status, date, cost |
| Maintenance | Generator log | Pending API | Needs a log: date, running hours, fuel, power-cut reason, operator |
| Process Auditor | Schedule, execute draft, history, escalation | Complete | Each screen writes its own process collection. Process and Quality cannot see each other's records |
| Process Auditor | Action-taken report | Complete | Report is stored Submitted. Accept, decline, and resubmit are saved as a decision |
| Process Auditor | Full checklist submit | Partial | An incomplete checklist is blocked and is not saved. A fully answered submit was not tested |
| Quality Auditor | Schedule, execute draft, history, escalation | Complete | Same screens, on the quality collections |
| Quality Auditor | Action-taken report | Complete | Same decision path as Process Auditor |
| Quality Auditor | Full checklist submit | Partial | Same block on an incomplete checklist. A fully answered submit was not tested |

Accept sets the report to Approved. Decline sets Rejected and needs a remark. Resubmit sets Returned and needs a remark. The decision stays on the server. A later list save cannot undo it.

---

## 3. Still open

| Item | Status | What the client should expect |
|---|---|---|
| Canteen order | Pending API | The order button does not create an order |
| Campus work order | Pending API | The page does not save a work order |
| Generator log | Pending API | The page does not save a generator log |
| Canteen or maintenance request approval | Partial | The request is stored Pending. The approver's decision is separate |
| Student "my attendance" page | Pending | Class attendance is on the server. The student's own page is still in the browser |
| Hostel outing approval | Pending | Hostel assignment is on the server. Outing approval is still in the browser |
| Transport and hostel fee payment pages | Pending | These are separate from parent fee checkout |
| Parent checkout without a Razorpay key | Partial | The screen shows the error and does not mark the fee paid |
| Evidence file on an audit checklist | Partial | File upload exists as its own service. It was not clicked through on the audit checklist |
| Fully answered audit submit | Partial | Save Draft is complete. Submitting all 18 answers was not tested |

---

## 4. Counts

| | Number |
|---|---|
| Complete | School lifecycle above, plus canteen menu, inventory and announcements, housekeeping registers, maintenance registers, and both auditors' schedule, draft, history, report and escalation |
| Partial | Canteen and maintenance request approval, full audit submit, Razorpay key, audit evidence on the checklist |
| Pending API | Canteen orders, campus work orders, generator logs |
| Pending screen connection | Student attendance view, hostel outings, transport and hostel payment pages |
