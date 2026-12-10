import { BrowserRouter } from 'react-router-dom'
import AppRoutes from '../../routes/AppRoutes.jsx'
import SesionProvider from '../auth/context/SesionContext.jsx'
import ToastProvider from '../admin/components/ToastProvider.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <SesionProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </SesionProvider>
    </BrowserRouter>
  )
}