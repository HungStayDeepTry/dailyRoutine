import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  connectAuthEmulator,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import type { Notebook } from './data'
import { clearSyncedCache } from './store'

// Public Firebase web SDK identifiers. Authorization is enforced by firestore.rules.
const emulate = import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATORS === '1'
const app = initializeApp(
  emulate
    ? {
        projectId: 'demo-daily-english',
        authDomain: 'demo-daily-english.firebaseapp.com',
        apiKey: 'demo-daily-english',
      }
    : {
        projectId: 'daily-english-routine-5d87f',
        authDomain: 'daily-english-routine-5d87f.firebaseapp.com',
        apiKey: 'AIzaSyCKlf2Xpe-4sxb234i4WA3fDc67eFSNFuo',
        appId: '1:72628244318:web:03fafef3a7f34d606c49cf',
      },
)
const auth = getAuth(app)
if (emulate) connectAuthEmulator(auth, 'http://127.0.0.1:9099')
auth.languageCode = 'vi'
let switching = false

function changeProfile() {
  if (switching) return
  switching = true
  clearSyncedCache()
  window.location.reload()
}

export async function restoreUser() {
  await auth.authStateReady()
  const user = auth.currentUser
  // Use one notebook per document, including when a second tab signs in or out.
  onAuthStateChanged(auth, (next) => {
    if (next?.uid !== user?.uid) changeProfile()
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload()
  })
  if (!user) return null
  return { id: user.uid, name: user.displayName || '', email: user.email || '' }
}

export async function loginGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
    changeProfile()
  } catch (error) {
    switch ((error as { code?: string }).code) {
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return
      case 'auth/popup-blocked':
      case 'auth/operation-not-supported-in-this-environment':
        throw new Error('Hãy mở trang trong Chrome hoặc Safari và cho phép cửa sổ bật lên để đăng nhập.')
      case 'auth/unauthorized-domain':
        throw new Error(
          'Tên miền này chưa được cấp quyền. Hãy đăng nhập trên trang Daily English chính thức.',
        )
      case 'auth/network-request-failed':
        throw new Error('Chưa kết nối được với Google. Kiểm tra mạng rồi thử lại.')
      default:
        throw new Error(
          'Chưa đăng nhập được. Hãy thử lại trong trình duyệt cho phép cookie và cửa sổ bật lên.',
        )
    }
  }
}

export async function logoutGoogle() {
  try {
    await signOut(auth)
    changeProfile()
  } catch {
    throw new Error('Chưa đăng xuất được. Hãy thử lại trước khi rời thiết bị.')
  }
}

function checkIdentity(uid: string) {
  if (switching || auth.currentUser?.uid !== uid) throw new Error('Tài khoản đã thay đổi.')
}

let emulatorConnected = false
async function bookRef(uid: string) {
  const sdk = await import('firebase/firestore/lite')
  checkIdentity(uid)
  const db = sdk.getFirestore(app)
  if (emulate && !emulatorConnected) {
    sdk.connectFirestoreEmulator(db, '127.0.0.1', 8188)
    emulatorConnected = true
  }
  return { sdk, db, ref: sdk.doc(db, 'notebooks', uid) }
}

export async function readBook(uid: string) {
  const { sdk, ref } = await bookRef(uid)
  const snap = await sdk.getDoc(ref)
  checkIdentity(uid)
  if (!snap.exists()) return { state: {}, version: 0 }
  const { state, version } = snap.data()
  if (typeof state !== 'string' || !Number.isSafeInteger(version) || version < 1)
    throw new Error('Dữ liệu đồng bộ không hợp lệ.')
  return { state: JSON.parse(state) as unknown, version: version as number }
}

export async function writeBook(uid: string, book: Notebook, expectedVersion: number) {
  const state = JSON.stringify(book)
  if (new TextEncoder().encode(state).length > 950_000) return 413
  const { sdk, db, ref } = await bookRef(uid)
  // Let the store merge individual lessons against a fresh copy after a concurrent write.
  return sdk.runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    checkIdentity(uid)
    if ((snap.exists() ? snap.data().version : 0) !== expectedVersion) return 409
    tx.set(ref, { state, version: expectedVersion + 1 })
    return 200
  })
}
