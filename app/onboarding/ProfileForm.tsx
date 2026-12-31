'use client'

import { useActionState } from 'react'
import { saveProfile, type ProfileState } from './actions'
import { INDIAN_STATES } from '@/lib/states'

type P = { name?: string | null; phone?: string | null; state?: string | null; village?: string | null; pincode?: string | null; gstin?: string | null; marketing: boolean }

export default function ProfileForm({ next, initial: saved }: { next: string; initial: P }) {
  const [state, action, pending] = useActionState(saveProfile, {} as ProfileState)
  const initial: P = state.values ?? saved
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Invoice</legend>
        <p className="text-sm text-slate-600">Printed on your tax invoice. State decides the GST type.</p>
        <div><label htmlFor="name" className="text-sm font-medium">Full name</label>
          <input id="name" name="name" required className="input" defaultValue={initial.name ?? ''} autoComplete="name" /></div>
        <div><label htmlFor="state" className="text-sm font-medium">State</label>
          <select key={initial.state ?? ''} id="state" name="state" required className="input" defaultValue={initial.state ?? ''}>
            <option value="" disabled>Select your state</option>
            {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
          </select></div>
        <div><label htmlFor="village" className="text-sm font-medium">Village name</label>
          <input id="village" name="village" required className="input" defaultValue={initial.village ?? ''} autoComplete="address-level3" /></div>
        <div><label htmlFor="pincode" className="text-sm font-medium">Pincode</label>
          <input id="pincode" name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" maxLength={6} className="input" defaultValue={initial.pincode ?? ''} autoComplete="postal-code" /></div>
        <div><label htmlFor="gstin" className="text-sm font-medium">GSTIN (optional, for a business invoice)</label>
          <input id="gstin" name="gstin" className="input uppercase" defaultValue={initial.gstin ?? ''} maxLength={15} /></div>
      </fieldset>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold">Watermark</legend>
        <p className="text-sm text-slate-600">Shown on the videos you watch, along with your name.</p>
        <div><label htmlFor="phone" className="text-sm font-medium">Phone number</label>
          <input id="phone" name="phone" type="tel" required className="input" defaultValue={initial.phone ?? ''} autoComplete="tel" /></div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="marketing" className="mt-1" defaultChecked={initial.marketing} />
        <span>Email me reminders and offers about this course (optional)</span>
      </label>
      <button className="btn w-full" disabled={pending}>{pending ? 'Saving…' : 'Save and continue'}</button>
      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
    </form>
  )
}
