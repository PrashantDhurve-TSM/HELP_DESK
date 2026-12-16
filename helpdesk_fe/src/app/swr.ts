// SWR cache keys are not namespaced per user, so when the signed-in user
// changes the stale entries of the previous user must be dropped or data
// would cross over between accounts in the same browser.
import { unload } from 'swr'
import { store } from './store'

export function bindSwrCacheToUser(): void {
  let currentUserId: string | null = null

  const resync = () => {
    const nextUserId = store.getState().auth.user?.id ?? null
    if (nextUserId !== currentUserId) {
      // User switched (or first binding): drop every cached entry so mounted
      // components refetch under the new identity.
      if (currentUserId !== null || nextUserId === null) {
        unload()
      }
      currentUserId = nextUserId
    }
  }

  store.subscribe(resync)
  resync()
}
