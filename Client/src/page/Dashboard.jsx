import React from 'react'
import ThemeToggle from '../components/ThemeToggle'

function Dashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground p-6">
      <header className="flex items-center justify-between border-b pb-4 mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="flex items-center gap-3">
          
          <ThemeToggle />
        </div>
      </header>

      <main className="space-y-4">
        <div className="p-4 rounded-lg border bg-card text-card-foreground shadow-sm">
          <h2 className="text-lg font-semibold mb-2">Welcome to your Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            Use the theme button in the top right to switch between light, dark, and system modes.
          </p>
        </div>
      </main>
    </div>
  )
}

export default Dashboard
