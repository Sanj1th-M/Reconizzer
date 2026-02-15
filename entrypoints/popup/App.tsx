/**
 * Popup Entry Point - Main React App
 */

import React from 'react';
import { Dashboard } from '../../components/Dashboard';
import './style.css';

export default function App() {
    return (
        <div className="dark h-full">
            <Dashboard />
        </div>
    );
}
