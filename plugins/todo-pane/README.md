# todo-pane

A Claude Code mod that shows `~/todo.md` in a pane beside the chat. The pane opens when a session starts (or run `/todo`) and redraws every two seconds, so edits from Claude, an editor or DEDO show up right away. Click a `- [ ]` line to check it off: it becomes `- [x] ... @done(YYYY-MM-DD HH:MM)`, and clicking again reopens it. The pane follows your light or dark theme.

Install: `/plugin install todo-pane --marketplace x/skills`
