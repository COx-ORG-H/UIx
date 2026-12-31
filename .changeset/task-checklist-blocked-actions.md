---
"@tensor_1/tokens": minor
"@tensor_1/react": minor
---

`TaskChecklist` can show an action that is not possible yet (TENSOR HAR-6425). An action now takes `disabled`, `loading`, `describedBy` and `variant`; a task's `detail` takes nodes as well as text, so a row can say why it is blocked and link to what is missing; `progress` is optional. Existing uses render as before.
