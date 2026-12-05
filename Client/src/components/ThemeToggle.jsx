import React from 'react'
import { useTheme } from '../context/Themecontext'
import { Button } from './ui/button'
import { Sun, Moon, Monitor } from 'lucide-react'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  const toggleTheme = () => {
    if (theme === 'light') {
      setTheme('dark')
    } else if (theme === 'dark') {
      setTheme('light')
    }
  }

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      title={`Current theme: ${theme} (click to toggle)`}
      aria-label="Toggle theme"
      className="group cursor-pointer transition-transform duration-200 hover:scale-105"
    >
      {theme === 'light' && <Moon className="h-4 w-4 text-zinc-700 transition-transform duration-300 group-hover:rotate-12" />}
      {theme === 'dark' && <Sun className="h-4 w-4 text-zinc-400 transition-transform duration-300 group-hover:rotate-12" />}
    </Button>
  )
}

export default ThemeToggle

