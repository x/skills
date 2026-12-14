import type { Register } from 'claude-code'

const PANE = 'todo'

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'todo', description: 'Show ~/todo.md in a pane' })
    void $.ui.open({ id: PANE, title: 'TODO' })
    // ponytail: 2s poll picks up edits made outside Claude; a file watch if this ever matters
    $.clock.every(2000, () => $.ui.invalidate('ui.render'))
    return next(e)
  })

  on('command.run', { command: 'todo' }, async $ => {
    await $.ui.open({ id: PANE, title: 'TODO' })
    return { text: 'TODO pane opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Markdown, Text } = $.ui.resolve(e)
    const file = `${await $.env.get('HOME')}/todo.md`
    const text = await $.fs.read(file).catch(() => '')
    return text ? <Markdown text={text} /> : <Text dimColor>No TODO file at {file}</Text>
  })
}
