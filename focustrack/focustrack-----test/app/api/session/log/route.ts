import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: Request) {
  try {
    // 1. Parse the incoming alert data
    const body = await request.json()
    const { session_id, event_type, details } = body

    // 2. Validation: Ensure we know WHICH session this belongs to
    if (!session_id || !event_type) {
      return NextResponse.json(
        { error: 'Missing session_id or event_type' }, 
        { status: 400 }
      )
    }

    // 3. Database Action: Insert the distraction evidence
    const { data, error } = await supabase
      .from('session_logs')
      .insert({
        session_id: Number(session_id), // Ensure it's a number
        event_type: String(event_type), // e.g., 'LOOK_AWAY'
        details: details ? String(details) : null,
        // timestamp is automatic (default now())
      } as any) // 'as any' prevents strict type errors during setup
      .select()

    // 4. Handle Errors
    if (error) {
      console.error('Log Error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 5. Success
    return NextResponse.json({ success: true, log: data })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}