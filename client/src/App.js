import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { TimetableProvider } from './hooks/useTimetable';
import Layout from './components/layout/Layout';
import DashboardPage from './pages/DashboardPage';
import TimetablePage from './pages/TimetablePage';
import GraphPage from './pages/GraphPage';
import PDFPage from './pages/PDFPage';
import AddClassPage from './pages/AddClassPage';

export default function App() {
  return (
    <TimetableProvider>
      <Layout>
        <Routes>
          <Route path="/"           element={<DashboardPage />} />
          <Route path="/timetable"  element={<TimetablePage />} />
          <Route path="/graph"      element={<GraphPage />} />
          <Route path="/pdf"        element={<PDFPage />} />
          <Route path="/add"        element={<AddClassPage />} />
          <Route path="*"           element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </TimetableProvider>
  );
}
