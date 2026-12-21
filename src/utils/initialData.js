import { makeId } from './id.js'

// Friends and expenses now live on the server, so a group only keeps its name and payments here
export default function initialData() {
    const group = { id: makeId(), name: 'My group', payments: [] }
    return { groups: [group], activeId: group.id }
}