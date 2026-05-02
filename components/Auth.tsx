"use client"

import { useState } from "react"
import { supabase } from "@/lib/supabase"

export default function Auth() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const signUp = async () => {
    if (!email || !password) {
      alert("Please enter email and password")
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
      },
    })

    if (error) {
      alert(error.message)
    } else {
      alert("Check your email to confirm signup")
    }

    setLoading(false)
  }

  const login = async () => {
    if (!email || !password) {
      alert("Please enter email and password")
      return
    }

    setLoading(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      alert(error.message)
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-sm space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-foreground">SmartSpend</h2>
          <p className="text-sm text-muted-foreground">Login or create your account</p>
        </div>

        <input
          id="email"
          name="email"
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />

        <input
          id="password"
          name="password"
          type="password"
          placeholder="Password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full px-4 py-3 bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        />

        <button
          onClick={login}
          disabled={loading}
          className="w-full bg-primary text-primary-foreground p-3 rounded-xl font-semibold disabled:opacity-60"
          type="button"
        >
          {loading ? "Please wait..." : "Login"}
        </button>

        <button
          onClick={signUp}
          disabled={loading}
          className="w-full bg-secondary text-secondary-foreground border border-border p-3 rounded-xl font-semibold disabled:opacity-60"
          type="button"
        >
          Sign up
        </button>
      </div>
    </div>
  )
}
