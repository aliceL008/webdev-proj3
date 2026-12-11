import { NextResponse } from 'next/server';

const PRIORITY_WEIGHT = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
const DEFAULT_MAX_DAILY_MINUTES = 360;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

function parseMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

function formatMinutes(totalMins) {
  const clamped = Math.max(0, Math.min(23 * 60 + 45, totalMins));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function overlapsMeeting(dayISO, startMins, durationMins, meetings = []) {
  const endMins = startMins + durationMins;
  return (Array.isArray(meetings) ? meetings : []).some((mtg) => {
    if (!mtg || mtg.date !== dayISO) return false;
    const mStart = parseMinutes(mtg.startTime);
    const mEnd = parseMinutes(mtg.endTime) ?? (mStart !== null ? mStart + 30 : null);
    if (mStart === null || mEnd === null) return false;
    return startMins < mEnd && endMins > mStart;
  });
}

function buildHeuristicSchedule(
  tasks = [],
  anchorDate = '',
  meetings = [],
  maxDailyMinutes = DEFAULT_MAX_DAILY_MINUTES
) {
  const safeAnchor = anchorDate || new Date().toISOString().slice(0, 10);
  const candidateSlots = ['09:00', '10:30', '13:00', '14:30', '16:00'];
  const dailyBookedMinutes = new Map();

  const openTasks = (Array.isArray(tasks) ? tasks : [])
    .filter((t) => t && t.status !== 'Done')
    .sort((a, b) => {
      const pDiff = (PRIORITY_WEIGHT[b.priority] || 2) - (PRIORITY_WEIGHT[a.priority] || 2);
      if (pDiff !== 0) return pDiff;
      return String(a.deadline || '9999-12-31').localeCompare(String(b.deadline || '9999-12-31'));
    });

  return openTasks.map((task, index) => {
    const durationMinutes = Math.max(15, Number(task.durationMinutes) || 45);
    let chosenDate = safeAnchor;
    let chosenTime = candidateSlots[index % candidateSlots.length];
    let foundSlot = false;

    for (let dayOffset = 0; dayOffset < 14 && !foundSlot; dayOffset += 1) {
      const baseDate = new Date(`${safeAnchor}T12:00:00`);
      baseDate.setDate(baseDate.getDate() + dayOffset);
      const dayISO = baseDate.toISOString().slice(0, 10);
      const currentLoad = dailyBookedMinutes.get(dayISO) || 0;
      if (currentLoad + durationMinutes > maxDailyMinutes) continue;

      for (let sIdx = 0; sIdx < candidateSlots.length; sIdx += 1) {
        const slotStr = candidateSlots[(index + sIdx) % candidateSlots.length];
        const slotMins = parseMinutes(slotStr);
        if (slotMins === null) continue;
        if (!overlapsMeeting(dayISO, slotMins, durationMinutes, meetings)) {
          chosenDate = dayISO;
          chosenTime = formatMinutes(slotMins);
          dailyBookedMinutes.set(dayISO, currentLoad + durationMinutes);
          foundSlot = true;
          break;
        }
      }
    }

    const isPastDeadline = Boolean(task.deadline && task.deadline < safeAnchor);
    const suggestedDate = isPastDeadline ? chosenDate : task.deadline || chosenDate;
    const suggestedDeadline = isPastDeadline || !task.deadline ? suggestedDate : task.deadline;

    return {
      id: `rec-${task.id}`,
      taskId: task.id,
      taskTitle: task.title,
      priority: task.priority || 'Medium',
      durationMinutes,
      wasOverdue: isPastDeadline,
      suggestedDate,
      suggestedTime: chosenTime,
      suggestedDeadline,
      reason: isPastDeadline
        ? `Overdue task prioritized (${task.priority || 'Medium'}) and placed in an open ${durationMinutes}m focus block.`
        : `${task.priority || 'Medium'} priority (${durationMinutes}m) · scheduled ahead of ${task.deadline || suggestedDate} deadline.`
    };
  });
}

export async function GET() {
  return NextResponse.json(
    {
      service: 'cadence-ai-schedule',
      status: 'ok',
      defaultMaxDailyMinutes: DEFAULT_MAX_DAILY_MINUTES,
      aiEnrichmentEnabled: Boolean(process.env.GEMINI_API_KEY),
      provider: process.env.GEMINI_API_KEY ? 'gemini' : 'cadence-smart-scheduler'
    },
    { status: 200 }
  );
}

export async function POST(request) {
  try {
    const body = await request.json();
    const tasks = Array.isArray(body?.tasks) ? body.tasks : [];
    const meetings = Array.isArray(body?.meetings) ? body.meetings : [];
    const anchorDate = typeof body?.anchorDate === 'string' ? body.anchorDate : '';
    const goal =
      typeof body?.goal === 'string'
        ? body.goal
        : 'Balance urgent deadlines with deep work blocks while avoiding meetings';
    const maxDailyMinutes = Math.max(
      60,
      Number(body?.maxDailyMinutes) || DEFAULT_MAX_DAILY_MINUTES
    );

    const recommendations = buildHeuristicSchedule(
      tasks,
      anchorDate,
      meetings,
      maxDailyMinutes
    );

    if (process.env.GEMINI_API_KEY && recommendations.length > 0) {
      try {
        const aiRes = await fetch(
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
                  text: 'You are a concise scheduling assistant. Return JSON with a reasons array containing taskId and reason strings.'
                }
              ]
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: JSON.stringify({ goal, recommendations }) }]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2
            }
          })
          }
        );

        if (aiRes.ok) {
          const aiJson = await aiRes.json();
          const rawContent = aiJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = JSON.parse(rawContent);
          if (Array.isArray(parsed?.reasons)) {
            const reasonMap = new Map(parsed.reasons.map((r) => [r.taskId, r.reason]));
            recommendations.forEach((rec) => {
              if (reasonMap.has(rec.taskId) && reasonMap.get(rec.taskId)) {
                rec.reason = String(reasonMap.get(rec.taskId));
              }
            });
          }
        } else {
          console.warn('Gemini scheduling enrichment failed:', aiRes.status);
        }
      } catch (llmErr) {
        console.warn('Gemini enrichment fallback to deterministic scheduler:', llmErr);
      }
    }

    return NextResponse.json(
      {
        recommendations,
        provider: process.env.GEMINI_API_KEY ? 'gemini+scheduler' : 'cadence-smart-scheduler'
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('POST /api/ai/schedule error:', err);
    return NextResponse.json(
      { error: 'Failed to generate AI schedule recommendations.' },
      { status: 500 }
    );
  }
}
