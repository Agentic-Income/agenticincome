# Property spec

## Streams
| Property | Type | Notes |
|---|---|---|
| Name | Title | |
| Archetype | Select | Agent-as-a-Service · Digital product line · Disclosed affiliate publication · Open source → paid edition · Agent payment rails · Other |
| Stage | Select | Idea · Validating · Building · Live · Paused · Killed |
| Hours per week (floor) | Number | The honest minimum to keep it alive |
| First dollar target date | Date | |
| Kill rule | Text | One sentence, one metric, one threshold |
| Kill review date | Date | |
| Proof grade | Select | none yet · self-reported · platform data · verified |
| Days to kill review | Formula | `dateBetween(prop("Kill review date"), now(), "days")` |
| Kill review due | Formula | `prop("Days to kill review") <= 7 and prop("Stage") != "Killed"` |

## Experiments
| Property | Type | Notes |
|---|---|---|
| One metric | Text | Exactly one |
| Threshold | Text | Pass condition, written before Start |
| Status | Select | Proposed · Running · Passed · Failed · Abandoned |
| Result | Text | Empty unless Receipt link is filled |
| Receipt link | URL | Dashboard export, screenshot URL or file — no receipt, no result |

## Payers
| Property | Type | Notes |
|---|---|---|
| Stated terms (verbatim) | Text | Copied from the official page, never paraphrased |
| Verified on | Date | |
| Re-verify by | Formula | `dateAdd(prop("Verified on"), 60, "days")` |
| Re-verify overdue | Formula | `now() > prop("Re-verify by")` |
| Non-affiliate alternative | Text | Required |
| Disclosure placed | Checkbox | Disclosure is adjacent to the link, before the click |

## Fee Calculator
| Property | Type | Notes |
|---|---|---|
| Percent fee | Number (percent) | |
| Fixed fee USD | Number | |
| Affiliate share | Number (percent) | |
| Example price USD | Number | |
| Net per sale | Formula | `round((prop("Example price USD") * (1 - prop("Percent fee") - prop("Affiliate share")) - prop("Fixed fee USD")) * 100) / 100` |
| Source URL / Fee verified on | URL / Date | Re-check before any pricing decision |

## Leads
| Property | Type | Notes |
|---|---|---|
| Class | Select | Buyer question · Support · Partnership · Spam · Unclear |
| Draft reply | Text | Written by you or your agent |
| Approved by me | Checkbox | Nothing is sent until checked by a person |
| Sent on | Date | |
