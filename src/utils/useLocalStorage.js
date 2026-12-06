import { useEffect, useState } from 'react'

// Works like useState, but the value survives a page refresh.
// initialValue can be a function, it only runs when nothing is saved yet.
export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      if (saved !== null) return JSON.parse(saved)
    } catch {
      // ignore broken saved data
    }
    return typeof initialValue === 'function' ? initialValue() : initialValue
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage can be full or blocked
    }
  }, [key, value])

  return [value, setValue]
}