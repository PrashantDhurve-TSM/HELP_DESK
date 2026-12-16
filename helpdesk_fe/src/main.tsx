import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router-dom'
import { store } from './app/store'
import { router } from './app/router'
import { bindSwrCacheToUser } from './app/swr'
import { ToasterProvider } from './components/ui/kit'
import './index.css'

// Rebind the shared SWR cache whenever the signed-in user changes so data
// never carries over between accounts in the same browser.
bindSwrCacheToUser()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <ToasterProvider>
        <RouterProvider router={router} />
      </ToasterProvider>
    </Provider>
  </StrictMode>,
)
