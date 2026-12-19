# Why does saving the same message twice create two rows?

**Example we follow:** message `{id: 42, name: "Login"}`, saved twice from the editor
**Audience:** team devs who know the stack but not this bug
**Length:** ~40s

> Made-up bug for demonstrating the kit. Source lines refer to the snippet in `src/scenes/example.tsx`.

## 1. The question   (~4s)

**Beat 1.1**: There's a bug: saving twice duplicates a row.
- On screen: code panel (MessageService.save), four boxes top to bottom, empty call stack, row count 0
- Motion: everything fades in, staggered
- Caption: "Why does saving the same message twice create two rows?"
- Source: n/a

## 2. The old flow   (~12s)

**Beat 2.1**: We follow one concrete save.
- On screen: `save(msg)` pill beside MessageEditor, payload card opens
- Motion: pill appears, card opens then closes
- Caption: "Follow one save: message 42, "Login""
- Source: MessageEditor.tsx (save handler)

**Beat 2.2**: The request passes controller → service.
- Motion: pill travels down, frames push onto call stack, code lines 42–44 highlight
- Source: MessageController.java, MessageService.java:42-44

**Beat 2.3**: The service always calls insert(), which adds a row.
- Motion: pill reaches repository, line 45 highlights, pointer from line 45 to repository, rows 0 → 1
- Caption: "The service always calls insert()"
- Source: MessageService.java:45

## 3. The bug   (~6s)

**Beat 3.1**: Same id again → a second row.
- Motion: pill runs the route again quickly, rows 1 → 2 in red
- Caption: "Same id, but insert() adds a second row"
- Source: MessageRepository.insert (no id check)

## 4. The change   (~4s)

**Beat 4.1**: Fix is upsert by id.
- Motion: `changeTo` — line 45 marked red, morphs, new lines 45–46 marked green; repository member becomes upsert(row)
- Caption: "The fix: upsert by id instead of insert"
- Source: MessageService.java:45-46 (after)

## 5. The new flow   (~10s)

**Beat 5.1**: Same two saves now leave one row.
- Motion: rows reset to 0; pill runs twice; 0 → 1, then stays 1 in green
- Caption: "Still one row: id 42 is updated, not duplicated"
- Source: MessageRepository.upsert

## Unverified
- None (made-up example).
