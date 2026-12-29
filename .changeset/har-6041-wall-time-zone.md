---
"@tensor_1/react": patch
"@tensor_1/tokens": patch
---

DateTimePicker and timeZoneName use the chosen local time for daylight-saving labels. Skipped and repeated times and date-only values on transition days show the zone identifier without changing the value.
