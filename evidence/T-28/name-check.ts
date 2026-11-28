import { makeFakeChurch } from '../../scripts/fake-church'
async function main() {
  for (const n of ['..', 'a/../b', 'x\y', '']) {
    await makeFakeChurch(process.env.TEMP + '/cm-t28n', { people: 1, name: n }).then(p => console.log('CREATED', JSON.stringify(n), p), e => console.log('refused', JSON.stringify(n), e.message))
  }
}
main()
