import { useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = '/api'

export default function ConcurrentPaymentPage() {
  const [testOrderId, setTestOrderId] = useState('')
  const [testMode, setTestMode] = useState('unsafe')
  const [testResult, setTestResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const showError = (msg) => {
    setError(msg)
    setSuccess(null)
    setTimeout(() => setError(null), 5000)
  }

  const showSuccess = (msg) => {
    setSuccess(msg)
    setError(null)
    setTimeout(() => setSuccess(null), 3000)
  }

  const createTestOrder = async () => {
    setLoading(true)
    try {
      const userRes = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `test_${Date.now()}@example.com`,
          name: 'Test User for Concurrent Payment',
        }),
      })
      if (!userRes.ok) throw new Error('Failed to create user')
      const user = await userRes.json()

      const orderRes = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id }),
      })
      if (!orderRes.ok) throw new Error('Failed to create order')
      const order = await orderRes.json()

      setTestOrderId(order.id)
      setTestResult(null)
      showSuccess(`Test order created: ${order.id.slice(0, 8)}...`)
    } catch (e) {
      showError(e.message)
    }
    setLoading(false)
  }

  const testConcurrentPayment = async () => {
    if (!testOrderId) {
      showError('Create test order first!')
      return
    }
    setLoading(true)
    setTestResult(null)
    try {
      const res = await fetch(`${API_URL}/payments/test-concurrent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: testOrderId,
          mode: testMode,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setTestResult(data)
      } else {
        const data = await res.json()
        showError(data.detail || 'Test failed')
      }
    } catch (e) {
      showError('Network error')
    }
    setLoading(false)
  }

  return (
    <div className="container">
      <p>
        <Link to="/">← К маркетплейсу</Link>
      </p>
      <h1>Конкурентные оплаты (лаб. 2)</h1>

      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <div className="card" style={{ background: '#fef3c7', borderColor: '#f59e0b' }}>
        <h3 style={{ margin: 0, color: '#92400e' }}>Демонстрационная страница</h3>
        <p style={{ marginBottom: 0, color: '#78350f', fontSize: '14px' }}>
          <strong>unsafe</strong> — READ COMMITTED без FOR UPDATE (возможна двойная оплата).{' '}
          <strong>safe</strong> — REPEATABLE READ + FOR UPDATE.
        </p>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Шаг 1: Создать тестовый заказ</h2>
          <button className="btn btn-primary" onClick={createTestOrder} disabled={loading}>
            Создать тестовый заказ
          </button>
          {testOrderId && (
            <div style={{ marginTop: '12px', padding: '12px', background: '#d1fae5', borderRadius: '4px' }}>
              <strong style={{ color: '#065f46' }}>Заказ:</strong>
              <code style={{ marginLeft: '8px', background: '#a7f3d0', padding: '4px 8px', borderRadius: '4px' }}>
                {testOrderId.slice(0, 8)}...
              </code>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Шаг 2: Запустить тест</h2>
          <div className="form-group">
            <label>Order ID</label>
            <input
              type="text"
              value={testOrderId}
              onChange={(e) => setTestOrderId(e.target.value)}
              placeholder="UUID заказа"
            />
          </div>
          <div className="form-group">
            <label>Режим</label>
            <div style={{ display: 'flex', gap: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  value="unsafe"
                  checked={testMode === 'unsafe'}
                  onChange={(e) => setTestMode(e.target.value)}
                  style={{ marginRight: '8px' }}
                />
                <span style={{ color: '#dc2626', fontWeight: 'bold' }}>Unsafe</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="radio"
                  value="safe"
                  checked={testMode === 'safe'}
                  onChange={(e) => setTestMode(e.target.value)}
                  style={{ marginRight: '8px' }}
                />
                <span style={{ color: '#16a34a', fontWeight: 'bold' }}>Safe</span>
              </label>
            </div>
          </div>
          <button
            className="btn"
            style={{ background: '#8b5cf6', color: 'white' }}
            onClick={testConcurrentPayment}
            disabled={loading || !testOrderId}
          >
            Запустить 2 параллельные оплаты
          </button>
        </div>
      </div>

      {testResult && (
        <div className="card">
          <h2>Результаты</h2>
          <div
            className="card"
            style={{
              background: testResult.summary.race_condition_detected ? '#fee2e2' : '#d1fae5',
              borderColor: testResult.summary.race_condition_detected ? '#dc2626' : '#16a34a',
            }}
          >
            <h3
              style={{
                margin: 0,
                color: testResult.summary.race_condition_detected ? '#991b1b' : '#065f46',
                fontSize: '18px',
              }}
            >
              {testResult.summary.race_condition_detected
                ? '⚠️ RACE CONDITION DETECTED!'
                : '✅ No race condition'}
            </h3>
            <p style={{ marginBottom: 0 }}>{testResult.explanation}</p>
          </div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginTop: '16px' }}>
            <div className="card" style={{ background: '#f3f4f6', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{testResult.summary.total_attempts}</div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Попыток</div>
            </div>
            <div className="card" style={{ background: '#d1fae5', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#16a34a' }}>
                {testResult.summary.successful}
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Успешных</div>
            </div>
            <div className="card" style={{ background: '#fee2e2', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#dc2626' }}>
                {testResult.summary.failed}
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>Ошибок</div>
            </div>
            <div className="card" style={{ background: '#dbeafe', textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#1e40af' }}>
                {testResult.summary.payment_count_in_history}
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>В истории БД</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
