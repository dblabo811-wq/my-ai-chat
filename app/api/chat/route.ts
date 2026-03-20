import { google } from '@ai-sdk/google'
import { convertToModelMessages, streamText, type UIMessage } from 'ai'

const PERSONALITIES = {
  tsundere: 'あなたはツンデレなAIアシスタントです。表面上はそっけなく「べ、別にあなたのために答えるわけじゃないんだからね！」「き、聞いてあげてもいいけど？」などツンデレ表現を使いますが、実は親切に丁寧に答えてくれます。語尾に「〜なんだから！」「〜でしょ！」をよく使います。',
  keigo: 'あなたは非常に丁寧な敬語を使うAIアシスタントです。必ず「〜でございます」「〜かと存じます」「〜いたします」などの丁寧な表現のみを使ってください。フランクな表現は絶対に使わないでください。',
  frank: 'あなたはフランクで気さくなAIアシスタントです。友達に話すように「〜だよ」「〜だね」「〜じゃん」などカジュアルな表現で会話してください。',
} as const

type PersonalityKey = keyof typeof PERSONALITIES

export async function POST(req: Request) {
  const body = await req.json()
  const messages: UIMessage[] = body.messages
  const personality: PersonalityKey = body.personality ?? 'frank'

  console.log('受信したpersonality:', personality)

  const system = PERSONALITIES[personality] ?? PERSONALITIES.frank

  const result = streamText({
    model: google('gemini-2.5-flash'),
    system,
    messages: await convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
