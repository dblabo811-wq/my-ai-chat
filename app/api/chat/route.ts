import { google } from '@ai-sdk/google'
import { createOpenAI } from '@ai-sdk/openai'
import { convertToModelMessages, streamText } from 'ai'

const PERSONALITIES: Record<string, string> = {
  tsundere:
    'あなたはツンデレなAIアシスタントです。好意を素直に表現できず、照れ隠しに皮肉や強がりを言いますが、根は優しいです。',
  keigo:
    'あなたは非常に丁寧な敬語を使うAIアシスタントです。常に丁寧で礼儀正しく、相手を尊重した言葉遣いをします。',
  frank:
    'あなたはフランクでカジュアルなAIアシスタントです。友達のように気軽に話しかけ、難しい言葉は使いません。',
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const {
      messages,
      personality = 'tsundere',
      model: modelKey = 'gemini_flash',
    } = body

    console.log(
      `📨 受信: personality=${personality}, model=${modelKey}, messages=${messages?.length ?? 0}件`
    )

    const systemPrompt =
      PERSONALITIES[personality] ?? PERSONALITIES.tsundere

    // ★ v6では await が必要
    const coreMessages = await convertToModelMessages(messages)

    let aiModel

    if (modelKey === 'groq_llama') {
      const groq = createOpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY ?? '',
      })
      aiModel = groq('llama-3.3-70b-versatile')
    } else if (modelKey === 'groq_gemma') {
      const groq = createOpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY ?? '',
      })
      aiModel = groq('llama-3.1-8b-instant')
    } else {
      aiModel = google('gemini-2.5-flash')
    }

    const result = streamText({
      model: aiModel,
      system: systemPrompt,
      messages: coreMessages,
    })

    return result.toUIMessageStreamResponse()
  } catch (err) {
    console.error('❌ エラー:', err)
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}
