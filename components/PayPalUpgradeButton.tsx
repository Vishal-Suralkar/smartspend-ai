"use client"

import { useEffect, useRef, useState } from "react"
import { Crown, ShieldCheck } from "lucide-react"

declare global {
  interface Window {
    paypal?: any
  }
}

export default function PayPalUpgradeButton() {
  const paypalRef = useRef<HTMLDivElement | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [paymentComplete, setPaymentComplete] = useState(false)

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID

    if (!clientId) {
      console.error("Missing NEXT_PUBLIC_PAYPAL_CLIENT_ID")
      return
    }

    const oldScript = document.querySelector("script[data-paypal-script='true']")
    if (oldScript) {
      oldScript.remove()
    }

    delete window.paypal

    const script = document.createElement("script")
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientId}&currency=USD&intent=capture&components=buttons`
    script.async = true
    script.dataset.paypalScript = "true"

    script.onload = () => setLoaded(true)

    script.onerror = () => {
      console.error("Failed to load PayPal SDK")
      alert("Could not load PayPal. Check your PayPal Client ID.")
    }

    document.body.appendChild(script)

    return () => {
      script.remove()
    }
  }, [])

  useEffect(() => {
    if (!loaded || !paypalRef.current || !window.paypal?.Buttons) return

    paypalRef.current.innerHTML = ""

    const buttons = window.paypal.Buttons({
      style: {
        layout: "vertical",
        color: "gold",
        shape: "rect",
        label: "paypal",
      },

      createOrder: (_data: any, actions: any) => {
        return actions.order.create({
          intent: "CAPTURE",
          purchase_units: [
            {
              description: "SmartSpend Pro Lifetime Early Access",
              amount: {
                currency_code: "USD",
                value: "4.99",
              },
            },
          ],
        })
      },

      onApprove: async (_data: any, actions: any) => {
        const details = await actions.order.capture()
        console.log("PAYPAL PAYMENT SUCCESS:", details)
        setPaymentComplete(true)
        alert("Payment successful! SmartSpend Pro will be unlocked next.")
      },

      onCancel: () => {
        alert("Payment cancelled")
      },

      onError: (err: any) => {
        console.error("PAYPAL BUTTON ERROR:", err)
        alert("PayPal payment failed. Use a Sandbox Personal buyer account.")
      },
    })

    if (buttons.isEligible && !buttons.isEligible()) {
      console.error("PayPal button is not eligible for this account/browser.")
      alert("PayPal is not eligible for this account/browser. Check sandbox setup.")
      return
    }

    buttons.render(paypalRef.current)
  }, [loaded])

  if (paymentComplete) {
    return (
      <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5 text-emerald-600" />
          </div>
          <div>
            <h3 className="font-bold text-emerald-800">Payment Successful</h3>
            <p className="text-sm text-emerald-700 mt-1">
              Your payment worked. Next we will connect this to Supabase so Pro unlocks automatically.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card rounded-2xl p-5 border border-border shadow-sm space-y-4">
      <div className="flex items-start gap-3">
        <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <Crown className="size-5 text-primary" />
        </div>
        <div>
          <h3 className="font-bold text-foreground">Upgrade to SmartSpend Pro</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Lifetime early access for $4.99
          </p>
        </div>
      </div>

      <div ref={paypalRef} />

      {!loaded && <p className="text-sm text-muted-foreground">Loading PayPal...</p>}

      <p className="text-xs text-muted-foreground">
        Testing mode: use a PayPal Sandbox Personal buyer account.
      </p>
    </div>
  )
}
