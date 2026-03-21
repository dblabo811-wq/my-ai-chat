'use client'
import { useMemo, useEffect, useRef, useState } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import type { UIMessage } from 'ai'

const PERSONALITIES = {
  tsundere: { label: '😤 ツンデレ' },
  keigo: { label: '🙏 敬語' },
  frank: { label: '😎 フランク' },
} as const
type PersonalityKey = keyof typeof PERSONALITIES

const MODELS = {
  gemini_flash: { label: '⚡ Gemini 2.5 Flash' },
  groq_llama: { label: '🦙 Llama 3.3 70B' },
  groq_gemma: { label: '🔷 Llama 3.1 8B' },
} as const
type ModelKey = keyof typeof MODELS

function getHistoryKey(p: PersonalityKey, m: ModelKey): string {
  return `ai-chat-history-${p}-${m}`
}

function loadMessages(p: PersonalityKey, m: ModelKey): UIMessage[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(getHistoryKey(p, m))
    if (!raw) return []
    return JSON.parse(raw) as UIMessage[]
  } catch {
    return []
  }
}

function saveMessages(p: PersonalityKey, m: ModelKey, msgs: UIMessage[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(getHistoryKey(p, m), JSON.stringify(msgs))
  } catch { }
}

function clearHistory(p: PersonalityKey, m: ModelKey) {
  if (typeof window === 'undefined') return
  localStorage.removeItem(getHistoryKey(p, m))
}

function ChatWindow({
  personality,
  model,
}: {
  personality: PersonalityKey
  model: ModelKey
}) {
  const savedMessages = useMemo(
    () => loadMessages(personality, model),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
        body: { personality, model },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const { messages, sendMessage, status } = useChat({
    transport,
    messages: savedMessages,
  })

  const isLoading = status !== 'ready'

  useEffect(() => {
    if (messages.length > 0) {
      saveMessages(personality, model, messages)
    }
  }, [messages, personality, model])

  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const [inputValue, setInputValue] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = inputValue.trim()
    if (!text || isLoading) return
    setInputValue('')
    await sendMessage({ text })
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 mt-8 text-sm">
            メッセージを送信してください
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap ${m.role === 'user'
                  ? 'bg-blue-500 text-white rounded-br-none'
                  : 'bg-gray-100 text-gray-800 rounded-bl-none'
                }`}
            >
              {m.parts.map((part, i) =>
                part.type === 'text' ? <span key={i}>{part.text}</span> : null
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-2xl px-4 py-2 text-gray-400 text-sm animate-pulse">
              考え中...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="メッセージを入力..."
          disabled={isLoading}
          className="flex-1 border rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-300 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isLoading || !inputValue.trim()}
          className="bg-blue-500 text-white rounded-full px-5 py-2 text-sm font-medium hover:bg-blue-600 disabled:opacity-40"
        >
          送信
        </button>
      </form>
    </div>
  )
}

export default function Page() {
  const [personality, setPersonality] = useState<PersonalityKey>('tsundere')
  const [model, setModel] = useState<ModelKey>('gemini_flash')
  const [clearCount, setClearCount] = useState(0)

  function handleClearHistory() {
    clearHistory(personality, model)
    setClearCount((n) => n + 1)
  }

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto bg-white shadow-xl">
      <header className="border-b px-4 py-3 space-y-2 shrink-0">
        <h1 className="text-lg font-bold text-gray-700">🤖 AIチャット v2</h1>

        <div className="flex gap-2 flex-wrap">
          {(Object.keys(PERSONALITIES) as PersonalityKey[]).map((p) => (
            <button
              key={p}
              onClick={() => setPersonality(p)}
              className={`px-3 py-1 rounded-full text-sm border transition ${personality === p
                  ? 'bg-rose-500 text-white border-rose-500'
                  : 'text-gray-600 border-gray-300 hover:border-rose-300'
                }`}
            >
              {PERSONALITIES[p].label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 flex-wrap">
          {(Object.keys(MODELS) as ModelKey[]).map((m) => (
            <button
              key={m}
              onClick={() => setModel(m)}
              className={`px-3 py-1 rounded-full text-sm border transition ${model === m
                  ? 'bg-blue-500 text-white border-blue-500'
                  : 'text-gray-600 border-gray-300 hover:border-blue-300'
                }`}
            >
              {MODELS[m].label}
            </button>
          ))}
        </div>

        <button
          onClick={handleClearHistory}
          className="text-xs text-red-400 hover:text-red-600"
        >
          🗑 現在の履歴を削除
        </button>
      </header>

      <ChatWindow
        key={`${personality}-${model}-${clearCount}`}
        personality={personality}
        model={model}
      />
    </div>
  )
}
