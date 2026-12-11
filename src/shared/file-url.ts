// The church-file:// address of a file the screens may show (docs/plans/plan-8.md decision 1). `rel` uses `/` between folders.
export const fileUrl = (root: 'vault' | 'media' | 'cache', rel: string): string =>
  `church-file://${root}/${rel.split('/').map(encodeURIComponent).join('/')}`
