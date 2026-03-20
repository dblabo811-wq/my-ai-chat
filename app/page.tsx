'use client'

import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useState, useEffect } from 'react'

const PERSONALITIES = {
  tsundere: '💢 ツンデレちゃん',
  keigo: '🎩 丁寧な敬語',
  frank: '😊 フランク',
} as const

type PersonalityKey = keyof typeof PERSONALITIES

const getStorageKey = (p: PersonalityKey) => `ai-chat-history-${p}`

export default function Page() {
  const [input, setInput] = useState('')
  const [personality, setPersonality] = useState<PersonalityKey>('tsundere')
  const [currentPersonality, setCurrentPersonality] = useState<PersonalityKey>('tsundere')

  const { messages, sendMessage, setMessages, status } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
    }),
  })

  // 考え中かどうか
  const isLoading = status === 'streaming' || status === 'submitted'

  // キャラクター切り替え時に履歴を切り替え
  useEffect(() => {
    const saved = localStorage.getItem(getStorageKey(personality))
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setMessages(parsed)
      } catch {
        localStorage.removeItem(getStorageKey(personality))
        setMessages([])
      }
    } else {
      setMessages([])
    }
    setCurrentPersonality(personality)
  }, [personality])

  // メッセージが変わるたびに保存
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(
        getStorageKey(currentPersonality),
        JSON.stringify(messages)
      )
    }
  }, [messages])

  // 送信処理
  const handleSend = () => {
    if (!input.trim() || isLoading) return
    sendMessage(
      { parts: [{ type: 'text', text: input }] },
      { body: { personality: currentPersonality } }
    )
    setInput('')
  }

  // このキャラの履歴を削除
  const handleClear = () => {
    if (confirm(`${PERSONALITIES[personality]}の履歴を削除しますか？`)) {
      localStorage.removeItem(getStorageKey(personality))
      setMessages([])
    }
  }

  // 全キャラの履歴を削除
  const handleClearAll = () => {
    if (confirm('全キャラクターの履歴を削除しますか？')) {
      Object.keys(PERSONALITIES).forEach(key => {
        localStorage.removeItem(getStorageKey(key as PersonalityKey))
      })
      setMessages([])
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
      <h1>🤖 My AI Chat (Gemini)</h1>

      {/* 性格切り替えボタン */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {(Object.keys(PERSONALITIES) as PersonalityKey[]).map(key => (
          <button
            key={key}
            onClick={() => {
              if (!isLoading) setPersonality(key)
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: '2px solid',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              fontWeight: personality === key ? 'bold' : 'normal',
              backgroundColor: personality === key ? '#0070f3' : 'white',
              color: personality === key ? 'white' : '#0070f3',
              borderColor: '#0070f3',
              opacity: isLoading ? 0.6 : 1,
            }}
          >
            {PERSONALITIES[key]}
          </button>
        ))}
      </div>

      {/* 現在の性格 ＋ 削除ボタン */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '8px',
      }}>
        <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
          現在の性格：<strong>{PERSONALITIES[personality]}</strong>

          <span style={{ color: '#999', fontSize: '12px' }}>
            （{messages.length > 0 ? `${messages.length}件の履歴あり` : '履歴なし'}）
          </span>
        </p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleClear}
            style={{
              padding: '4px 12px',
              backgroundColor: 'white',
              color: '#ff4444',
              border: '1px solid #ff4444',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            🗑️ このキャラの履歴を削除
          </button>
          <button
            onClick={handleClearAll}
            style={{
              padding: '4px 12px',
              backgroundColor: 'white',
              color: '#999',
              border: '1px solid #999',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            🗑️ 全履歴を削除
          </button>
        </div>
      </div>

      {/* メッセージ表示エリア */}
      <div style={{
        minHeight: '300px',
        border: '1px solid #ccc',
        padding: '10px',
        marginBottom: '10px',
        borderRadius: '8px',
        maxHeight: '400px',
        overflowY: 'auto',
      }}>
        {messages.length === 0 && !isLoading && (
          <p style={{ color: '#999' }}>
            {PERSONALITIES[personality]}との会話を始めましょう！
          </p>
        )}
        {messages.map((message, index) => (
          <div
            key={index}
            style={{
              marginBottom: '12px',
              textAlign: message.role === 'user' ? 'right' : 'left',
            }}
          >
            {/* 名前表示 */}
            <div style={{
              fontSize: '11px',
              color: '#999',
              marginBottom: '2px',
              textAlign: message.role === 'user' ? 'right' : 'left',
            }}>
              {message.role === 'user' ? '👤 あなた' : PERSONALITIES[personality]}
            </div>
            <span style={{
              display: 'inline-block',
              padding: '8px 12px',
              borderRadius: '12px',
              backgroundColor: message.role === 'user' ? '#0070f3' : '#f0f0f0',
              color: message.role === 'user' ? 'white' : 'black',
              maxWidth: '80%',
              whiteSpace: 'pre-wrap',
            }}>
              {message.parts.map((part, i) => {
                if (part.type === 'text') {
                  return <span key={i}>{part.text}</span>
                }
              })}
            </span>
          </div>
        ))}

        {/* 考え中の表示 */}
        {isLoading && (
          <div style={{ textAlign: 'left', marginBottom: '12px' }}>
            <div style={{
              fontSize: '11px',
              color: '#999',
              marginBottom: '2px',
            }}>
              {PERSONALITIES[currentPersonality]}
            </div>
            <span style={{
              display: 'inline-block',
              padding: '8px 12px',
              borderRadius: '12px',
              backgroundColor: '#f0f0f0',
              color: '#666',
            }}>
              ⏳ 考え中...
            </span>
          </div>
        )}
      </div>

      {/* 入力エリア */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') handleSend()
          }}
          placeholder={
            isLoading
              ? '返答を待っています...'
              : `${PERSONALITIES[personality]}にメッセージを送る...`
          }
          disabled={isLoading}
          style={{
            flex: 1,
            padding: '8px',
            borderRadius: '8px',
            border: '1px solid #ccc',
            backgroundColor: isLoading ? '#f5f5f5' : 'white',
            cursor: isLoading ? 'not-allowed' : 'text',
          }}
        />
        <button
          onClick={handleSend}
          disabled={isLoading}
          style={{
            padding: '8px 16px',
            backgroundColor: isLoading ? '#ccc' : '#0070f3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
          }}
        >
          {isLoading ? '⏳' : '送信'}
        </button>
      </div>
    </div>
  )
}
