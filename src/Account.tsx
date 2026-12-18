import { useState } from 'react'
import { Cloud, CloudOff, Import, LogOut, RefreshCw, X } from 'lucide-react'
import { flushAccount, importGuest, synchronize, useBook } from './store'

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76C14.73 18.24 13.48 18.63 12 18.63a6.6 6.6 0 0 1-6.16-4.55H2.15v2.85A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.08a6.58 6.58 0 0 1 0-4.16V7.07H2.15a11.02 11.02 0 0 0 0 9.86l3.69-2.85Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.37c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.56 10.56 0 0 0 12 1 11 11 0 0 0 2.15 7.07l3.69 2.85A6.6 6.6 0 0 1 12 5.37Z"
      />
    </svg>
  )
}

function confirmReload() {
  return window.confirm(
    'Đổi tài khoản sẽ tải lại trang và kết thúc phiên học hiện tại. Các thay đổi chưa lưu sẽ mất. Tiếp tục?',
  )
}

export function GoogleLogin({ warnOnSwitch }: { warnOnSwitch: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function login() {
    if (warnOnSwitch && !confirmReload()) return
    setError('')
    setBusy(true)
    try {
      await (await import('./google')).loginGoogle()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa đăng nhập được. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        type="button"
        className="google-login"
        onClick={login}
        disabled={busy}
        aria-label={busy ? 'Đang đăng nhập' : 'Đăng nhập bằng Google'}
        title="Đăng nhập bằng Google để đồng bộ tiến độ và lịch sử trò chuyện"
      >
        <GoogleMark />
        <span>
          {busy ? (
            'Đang mở…'
          ) : (
            <>
              Đăng nhập<span> bằng Google</span>
            </>
          )}
        </span>
      </button>
      {error && (
        <div role="alert" className="warning login-warning">
          <span className="grow">{error}</span>
          <button
            type="button"
            className="icon"
            aria-label="Đóng thông báo"
            onClick={() => setError('')}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </>
  )
}

const syncLabels = {
  idle: 'Chờ đồng bộ',
  syncing: 'Đang đồng bộ…',
  synced: 'Đã đồng bộ',
  error: 'Đồng bộ tạm dừng',
}

export function AccountPanel({ warnOnSwitch }: { warnOnSwitch: boolean }) {
  const { account, syncState, hasGuestData, notice } = useBook()
  const [pending, setPending] = useState<'import' | 'logout' | null>(null)
  const [error, setError] = useState('')
  const [imported, setImported] = useState(false)
  if (!account) {
    return (
      <section className="soft account-panel" aria-label="Tài khoản">
        <b>Chế độ khách</b>
        <p>
          Đăng nhập để đồng bộ tiến độ, sổ tay và lịch sử trò chuyện giữa các thiết bị. Dữ liệu khách vẫn
          lưu riêng trên máy.
        </p>
        <GoogleLogin warnOnSwitch={warnOnSwitch} />
      </section>
    )
  }
  async function logout() {
    if (warnOnSwitch && !confirmReload()) return
    setError('')
    setPending('logout')
    try {
      const result = await flushAccount()
      if (result !== 'synced') {
        const warning = result === 'unsaved'
          ? 'Một số thay đổi chưa đồng bộ và chưa lưu được trên máy. Nếu đăng xuất, anh sẽ mất những thay đổi này. Vẫn đăng xuất?'
          : 'Một số thay đổi chưa đồng bộ và chỉ có trên máy này. Đăng nhập lại bằng cùng tài khoản để đồng bộ tiếp. Vẫn đăng xuất?'
        if (!window.confirm(warning)) return
      }
      await (await import('./google')).logoutGoogle()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Chưa đăng xuất được. Vui lòng thử lại.')
    } finally {
      setPending(null)
    }
  }
  async function copyGuest() {
    if (
      !account ||
      !window.confirm(
        'Sao chép dữ liệu khách từ trình duyệt này vào ' +
          account.email +
          '?\n\nBao gồm hồ sơ, tiến độ, sổ tay, bản nháp, ghi chú và lịch sử trò chuyện dạng chữ. Chỉ nhập các mục còn thiếu. Bản khách vẫn ở trên máy.',
      )
    )
      return
    setError('')
    setPending('import')
    try {
      if (await importGuest()) setImported(true)
    } catch {
      setError('Chưa nhập được dữ liệu khách. Vui lòng thử lại.')
    } finally {
      setPending(null)
    }
  }
  const SyncIcon = syncState === 'error' ? CloudOff : Cloud
  return (
    <section className="soft account-panel" aria-label="Tài khoản Google">
      <div className="row">
        <GoogleMark />
        <div className="grow">
          <b>{account.name || account.email}</b>
          {account.name && <small>{account.email}</small>}
        </div>
        <button type="button" className="text-link" disabled={!!pending} onClick={logout}>
          <LogOut size={15} />
          {pending === 'logout' ? 'Đang thoát…' : 'Đăng xuất'}
        </button>
      </div>
      <div className="row sync-row">
        <span role="status">
          <SyncIcon size={16} />
          {syncLabels[syncState]}
        </span>
        {syncState === 'error' && (
          <button type="button" className="text-link" onClick={synchronize} disabled={!!pending}>
            <RefreshCw size={14} /> Thử lại
          </button>
        )}
      </div>
      {syncState === 'error' && notice ? (
        <small role="alert">{notice}</small>
      ) : (
        <small>Tiến độ, sổ tay và bản chữ hội thoại được đồng bộ theo tài khoản.</small>
      )}
      {hasGuestData && !imported && (
        <button
          type="button"
          className="text-link guest-import"
          disabled={!!pending || syncState === 'syncing'}
          onClick={copyGuest}
        >
          <Import size={16} />
          {pending === 'import' ? 'Đang nhập dữ liệu…' : 'Nhập dữ liệu khách từ máy này'}
        </button>
      )}
      {imported && <p role="status">Đã nhập các mục còn thiếu từ chế độ khách.</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
