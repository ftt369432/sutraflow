import React from 'react';
import { useParams } from 'react-router-dom';
import { DoubleScreenLayout } from '../components/layout/DoubleScreenLayout';

export const DetachedWindowWrapper = () => {
    const { panel } = useParams<{ panel: string }>();

    // Validate panel type
    const validPanels = [
        'dashboard',
        'sutraflow',
        'terminal',
        'tasks',
        'browser',
        'files',
        'ai-drive',
        'missions',
        'orchestrator',
        'chat',
        'canvas',
        'email',
        'html'
    ];
    const panelType = validPanels.includes(panel || '') ? panel : 'dashboard';

    return <DoubleScreenLayout panelType={panelType || 'dashboard'} />;
};

export default DetachedWindowWrapper;
