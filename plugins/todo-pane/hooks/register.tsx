import type { Register } from 'claude-code'

const PANE = 'todo'
const BOX = /^(\s*[-*] )\[( |x|X)\] (.*)$/
const DONE = / @done\([^)]*\)$/

// Render reads these synchronously; the timer does the slow I/O so render never blocks.
let file = ''
let text = ''

async function refresh($: any) {
  file ||= `${await $.env.get('HOME')}/todo.md`
  const next = await $.fs.read(file).catch(() => '')
  if (next !== text) {
    text = next
    $.ui.invalidate('ui.render')
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

// Flip the checkbox on line i (DEDO style: checking stamps @done, reopening drops it),
// but only if that line still says what was clicked.
async function toggle($: any, i: number, was: string) {
  const lines = (await $.fs.read(file)).split('\n')
  if (lines[i] !== was) return refresh($)
  const m = was.match(BOX)
  if (!m) return refresh($)
  const title = (m[3] ?? '').replace(DONE, '')
  if (m[2] === ' ') {
    const d = new Date(await $.clock.now())
    const at = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    lines[i] = `${m[1]}[x] ${title} @done(${at})`
  } else {
    lines[i] = `${m[1]}[ ] ${title}`
  }
  await $.fs.write(file, lines.join('\n'))
  return refresh($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'todo', description: 'Show ~/todo.md in a pane' })
    void refresh($)
    void $.ui.open({ id: PANE, title: 'TODO', backgroundColor: 'transparent' })
    // ponytail: 2s poll picks up edits made outside Claude (DEDO, git sync); a file watch if this ever matters
    $.clock.every(2000, () => void refresh($))
    return next(e)
  })

  on('command.run', { command: 'todo' }, async $ => {
    await $.ui.open({ id: PANE, title: 'TODO', backgroundColor: 'transparent' })
    return { text: 'TODO pane opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Markdown, Text } = $.ui.resolve(e)
    if (!text) return <Text dimColor>No TODO file at {file || '~/todo.md'}</Text>

    // Line for line: headings and prose as Markdown, blank lines kept, checkboxes as
    // clickable rows showing the raw `- [ ]` / `- [x]`.
    const out = text.split('\n').map((line, i) => {
      const m = line.match(BOX)
      if (!m) return line.trim() ? <Markdown key={`m${i}`} text={line} /> : <Text key={`b${i}`}> </Text>
      const done = m[2] !== ' '
      const stamp = (m[3] ?? '').match(DONE)?.[0] ?? ''
      // Hanging indent: `- [ ] ` is its own column, so wrapped lines start under the title.
      // ponytail: only the `[ ]` toggles now; a Button can't hold a Box, so the wrapping text can't be one
      return (
        <Box key={`l${i}:${m[3]}`} flexDirection="row">
          <Text dimColor={done}>{m[1]}</Text>
          <Button key={`t${i}:${m[3]}`} plain dimColor={done} label={`[${done ? 'x' : ' '}]`} onPress={() => toggle($, i, line)} />
          <Text> </Text>
          <Box flexShrink={1}>
            <Text dimColor={done} wrap="wrap">
              <Text strikethrough={done}>{(m[3] ?? '').replace(DONE, '')}</Text>
              <Text dimColor>{stamp}</Text>
            </Text>
          </Box>
        </Box>
      )
    })
    return <Box flexDirection="column">{out}</Box>
  })
}
