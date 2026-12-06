import { BrowserRouter, Route, Routes } from "react-router-dom"
import { AuthProvider } from "@/context/AuthContext"
import { ProtectedRoute, PublicRoute } from "@/components/RouteGuards"
import { Layout } from "@/components/Layout"
import { Home } from "@/pages/Home"
import { Features } from "@/pages/Features"
import { Pricing } from "@/pages/Pricing"
import { Login } from "@/pages/Login"
import { Register } from "@/pages/Register"
import "./App.css"
import { LinkBoard } from "@/pages/LinkBoard"
import { MyUrls } from "@/pages/MyUrls"
import { Analytics } from "@/pages/Analytics"
import { NotesEditor } from "@/pages/NotesEditor"
import { NotesList } from "./pages/NotesList"
import { NotFound } from "./pages/NotFound"

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public & Shared Shell Routes */}
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/features" element={<Features />} />
            <Route path="/pricing" element={<Pricing />} />

            {/* Protected Routes inside Layout */}
            <Route element={<ProtectedRoute />}>
              <Route path="/link-board" element={<LinkBoard />} />
              <Route path="/links" element={<MyUrls />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/notes-list" element={<NotesList />} />
              <Route path="/notes" element={<NotesEditor />} />
            </Route>
            {/* 404 - Not Found */}
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Guest-only Auth Routes */}
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App