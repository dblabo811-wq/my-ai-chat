'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useState } from 'react'

export default function Page() {
  const [input, setInput] = useState('')
  const { messages, sendMessage } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  })

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
      <h1>🤖 My AI Chat (Gemini)</h1>

      <div style={{ minHeight: '300px', border: '1px solid #ccc', padding: '10px', marginBottom: '10px' }}>
        {messages.length === 0 && (
          <p style={{ color: '#999' }}>メッセージを入力してください</p>
        )}
        {messages.map((message, index) => (
          <div key={index} style={{ marginBottom: '10px' }}>
            <strong>{message.role === 'user' ? '👤 あなた' : '🤖 AI'}：</strong>
            {message.parts.map((part, i) => {
              if (part.type === 'text') {
                return <p key={i} style={{ margin: '4px 0' }}>{part.text}</p>
              }
            })}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && input.trim()) {
              sendMessage({ parts: [{ type: 'text', text: input }] })
              setInput('')
            }
          }}
          placeholder="メッセージを入力... (Enterで送信)"
          style={{ flex: 1, padding: '8px' }}
        />
        <button
          onClick={() => {
            if (input.trim()) {
              sendMessage({ parts: [{ type: 'text', text: input }] })
              setInput('')
            }
          }}
          style={{ padding: '8px 16px' }}
        >
          送信
        </button>
      </div>
    </div>
  )
}
