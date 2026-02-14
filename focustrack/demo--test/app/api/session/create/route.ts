import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers'; // Import standard Next.js cookie helper
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // 1. Get the cookie store (standard way in Next.js App Router)
  const cookieStore = await cookies();

  // 2. Create the Supabase client with the cookies
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value, ...options });
          } catch (error) {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
        remove(name: string, options: CookieOptions) {
          try {
            cookieStore.set({ name, value: '', ...options });
          } catch (error) {
            // The `delete` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );

  try {
    const body = await request.json();
    const { user_id } = body;

    // 3. SECURITY CHECK: Verify the user is actually logged in on the server side
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error("Auth Error:", authError);
      return NextResponse.json({ error: 'Unauthorized: You must be logged in.' }, { status: 401 });
    }

    // 4. Force the use of the authenticated user's ID (Prevents spoofing)
    // We ignore the 'user_id' sent from the frontend and use the real one from the token.
    const realUserId = user.id;

    // 5. Insert the session
    const { data, error } = await supabase
      .from('sessions')
      .insert([
        { 
          user_id: realUserId, 
          status: 'active',
          score: 100,
          duration: 0 
        }
      ])
      .select()
      .single();

    if (error) {
        console.error("Supabase Insert Error:", error);
        throw error;
    }

    return NextResponse.json({ session: data });

  } catch (error: any) {
    return NextResponse.json(
        { error: error.message || 'Failed to create session' }, 
        { status: 500 }
    );
  }
}