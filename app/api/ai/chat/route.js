import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const MAX_MESSAGE_LENGTH = 2000;

export async function POST(request) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: 'The Cadence AI assistant is not configured yet.' },
      { status: 503 }
    );
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseKey) {
      const accessToken = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '');
      if (!accessToken) {
        return NextResponse.json({ error: 'Sign in to use Cadence AI.' }, { status: 401 });
      }
      const authClient = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
      const { data, error } = await authClient.auth.getUser(accessToken);
      if (error || !data?.user) {
        return NextResponse.json({ error: 'Sign in to use Cadence AI.' }, { status: 401 });
      }
    }

    const body = await request.json();
    const messages = Array.isArray(body?.messages)
      ? body.messages
          .filter((message) => ['user', 'assistant'].includes(message?.role))
          .map((message) => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: String(message.text || '').slice(0, MAX_MESSAGE_LENGTH) }]
          }))
          .filter((message) => message.parts[0].text.trim())
          .slice(-12)
      : [];

    if (!messages.length || messages[messages.length - 1].role !== 'user') {
      return NextResponse.json({ error: 'Send a message to start the chat.' }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: 'You are Cadence AI, a helpful assistant for a team task and planning workspace. Answer clearly and concisely. Do not claim to have changed tasks, sent messages, or accessed workspace data.'
              }
            ]
          },
          contents: messages,
          generationConfig: { temperature: 0.5, maxOutputTokens: 700 }
        })
      }
    );

    if (!response.ok) {
      console.warn('Gemini chat request failed:', response.status);
      return NextResponse.json({ error: 'Cadence AI could not reply right now.' }, { status: 502 });
    }

    const result = await response.json();
    const reply = result?.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim();

    if (!reply) {
      return NextResponse.json({ error: 'Cadence AI returned an empty reply.' }, { status: 502 });
    }

    return NextResponse.json({ reply });
  } catch (error) {
    console.error('POST /api/ai/chat error:', error);
    return NextResponse.json({ error: 'Could not process the chat request.' }, { status: 500 });
  }
}
