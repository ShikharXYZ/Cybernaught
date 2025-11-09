import React from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AppProvider } from './context/AppContext';
import GraphView from './components/GraphView/GraphView';
import Sidebar from './components/Sidebar/Sidebar';
import UserPanel from './components/UserPanel/UserPanel';
import ErrorBoundary from './components/ErrorBoundary';
import './App.css';

function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <div className="app">
          <Sidebar />
          <div className="main-content">
            <GraphView />
          </div>
          <UserPanel />
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
          />
        </div>
      </AppProvider>
    </ErrorBoundary>
  );
}

export default App;

