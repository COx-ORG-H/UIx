---
"@tensor_1/tokens": patch
"@tensor_1/react": patch
---

Bars stay together on a wide card. `PairedBarChart` and `ChartPanels` with a bar panel spread their buckets across the whole card, so a week on a full-width card drew 35 px of bars in a 200 px day and read as missing data. A bucket is now at most 72 px wide, the bars fill about half of it or more, and the rest of the card stays empty on the right. Narrow cards still use their full width, and every panel of one `ChartPanels` keeps the same width, so buckets stay aligned.
