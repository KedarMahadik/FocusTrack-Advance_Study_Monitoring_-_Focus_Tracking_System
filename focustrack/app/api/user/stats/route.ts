import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: Request) {
  try {
    // 1. Get the User ID from the URL (e.g., ?user_id=123)
    const { searchParams } = new URL(request.url)
    const user_id = searchParams.get('user_id')

    if (!user_id) {
      return NextResponse.json({ error: 'Missing user_id' }, { status: 400 })
    }

    // 2. Fetch ALL completed sessions for this user
    // We select only 'duration' and 'score' to keep the data small and fast
    const { data: sessions, error } = await (supabase as any)
      .from('sessions')
      .select('duration, score')
      .eq('user_id', user_id)
      .eq('status', 'completed')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 3. Calculate the Stats (The Math Part)
    const totalSessions = sessions.length
    
    // Sum up all duration seconds
    const totalSeconds = sessions.reduce((acc: number, curr: any) => acc + (curr.duration || 0), 0)
    
    // Calculate Average Score (prevent division by zero)
    const totalScore = sessions.reduce((acc: number, curr: any) => acc + (curr.score || 0), 0)
    const averageScore = totalSessions > 0 ? Math.round(totalScore / totalSessions) : 0

    // 4. Return the calculated stats
    return NextResponse.json({
      total_sessions: totalSessions,
      total_hours: Math.round(totalSeconds / 3600), // Convert seconds to hours
      average_score: averageScore
    })

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}