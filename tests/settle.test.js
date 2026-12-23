import { describe, it, expect } from 'vitest'
import { equalShares, getSummary, getSettlements } from '../src/utils/calculations.js'

const people = (...names) => names.map((n) => ({ id: n, name: n }))
const expense = (paidBy, amount, splitAmong) => ({ paidBy, amount, splitAmong })
const settle = (friends, expenses, payments = []) => getSettlements(getSummary(friends, expenses, payments))

describe('equalShares', () => {
    it('splits 100 paise by 3 with no paise lost', () => {
        const shares = equalShares(100, ['a', 'b', 'c'])
        expect(Object.values(shares).reduce((x, y) => x + y, 0)).toBe(100)
        expect(Object.values(shares).sort()).toEqual([33, 33, 34])
    })
    it('returns nothing for nobody', () => expect(equalShares(100, [])).toEqual({}))
})

describe('getSummary', () => {
    it('balances always add up to zero', () => {
        const f = people('A', 'B', 'C')
        const s = getSummary(f, [expense('A', 1000, ['A', 'B', 'C']), expense('B', 333, ['A', 'C'])])
        expect(s.reduce((sum, p) => sum + p.balance, 0)).toBe(0)
    })
    it('payer gets money back, others owe', () => {
        const s = getSummary(people('A', 'B'), [expense('A', 1000, ['A', 'B'])])
        expect(s.find((p) => p.id === 'A').balance).toBe(500)
        expect(s.find((p) => p.id === 'B').balance).toBe(-500)
    })
    it('a payment reduces what is owed', () => {
        const s = getSummary(people('A', 'B'), [expense('A', 1000, ['A', 'B'])], [{ from: 'B', to: 'A', amount: 200 }])
        expect(s.find((p) => p.id === 'B').balance).toBe(-300)
        expect(s.find((p) => p.id === 'A').balance).toBe(300)
    })
})

describe('getSettlements', () => {
    it('nothing to settle with no expenses', () => expect(settle(people('A', 'B'), [])).toEqual([]))

    it('A paid, B owes half', () => {
        const r = settle(people('A', 'B'), [expense('A', 1000, ['A', 'B'])])
        expect(r).toEqual([{ fromId: 'B', toId: 'A', from: 'B', to: 'A', amount: 500 }])
    })

    it('all settled after the payment is marked', () => {
        const r = settle(people('A', 'B'), [expense('A', 1000, ['A', 'B'])], [{ from: 'B', to: 'A', amount: 500 }])
        expect(r).toEqual([])
    })

    it('a partial payment leaves the rest', () => {
        const r = settle(people('A', 'B'), [expense('A', 1000, ['A', 'B'])], [{ from: 'B', to: 'A', amount: 200 }])
        expect(r.map((x) => x.amount)).toEqual([300])
    })

    it('one person paid for everyone: all pay that person', () => {
        const f = people('A', 'B', 'C', 'D')
        const r = settle(f, [expense('D', 25000, ['A', 'B', 'C', 'D'])])
        expect(r.every((x) => x.toId === 'D')).toBe(true)
        expect(r.length).toBe(3)
    })

    it('matching biggest first beats list order (2 payments, not 3)', () => {
        const summary = [
            { id: 'P1', name: 'P1', balance: -3000 },
            { id: 'P2', name: 'P2', balance: -7000 },
            { id: 'Q1', name: 'Q1', balance: 7000 },
            { id: 'Q2', name: 'Q2', balance: 3000 },
        ]
        expect(getSettlements(summary)).toHaveLength(2)
    })

    it('never more payments than people minus 1, and everyone ends at zero', () => {
        const names = ['A', 'B', 'C', 'D', 'E', 'F']
        const f = people(...names)
        let seed = 7
        const rand = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n)
        for (let round = 0; round < 200; round++) {
            const e = Array.from({ length: 1 + rand(6) }, () => {
                const among = names.filter(() => rand(2) === 1)
                return expense(names[rand(6)], 100 + rand(100000), among.length ? among : ['A'])
            })
            const summary = getSummary(f, e)
            const result = getSettlements(summary)
            expect(result.length).toBeLessThanOrEqual(names.length - 1)
            const after = Object.fromEntries(summary.map((p) => [p.id, p.balance]))
            result.forEach((x) => {
                expect(x.amount).toBeGreaterThan(0)
                after[x.fromId] += x.amount
                after[x.toId] -= x.amount
            })
            Object.values(after).forEach((v) => expect(v).toBe(0))
        }
    })

    it('no paise lost with a 3-way split of Rs 100', () => {
        const r = settle(people('A', 'B', 'C'), [expense('A', 10000, ['A', 'B', 'C'])])
        expect(r.reduce((s, x) => s + x.amount, 0)).toBe(6666)
    })
})