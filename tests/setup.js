import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// jsdom has no scrollTo on elements
Element.prototype.scrollTo = () => { }

afterEach(() => {
    cleanup()
    localStorage.clear()
})