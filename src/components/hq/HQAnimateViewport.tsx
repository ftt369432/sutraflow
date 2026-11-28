import React, { useState, useEffect } from 'react';
import { FileText, Maximize2, Minimize2, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

export interface AnimateViewportProps {
    isVisible: boolean;
    children: React.ReactNode;
    onClose: () => void;
    title: string;
    tabs?: Array<{ id: string; title: string; type?: string }>;
    activeTabId?: string | null;
    onSelectTab?: (id: string) => void;
    onCloseTab?: (id: string) => void;
}

export const AnimateViewport: React.FC<AnimateViewportProps> = ({
    isVisible,
    children,
    onClose,
    title,
    tabs = [],
    activeTabId,
    onSelectTab,
    onCloseTab
}) => {
    const [viewportWidth, setViewportWidth] = useState<number>(() => {
        try {
            const saved = localStorage.getItem('genieflow_hq_viewport_width');
            return saved ? parseInt(saved, 10) : Math.round(window.innerWidth * 0.5);
        } catch {
            return Math.round(window.innerWidth * 0.5);
        }
    });

    const [isMaximized, setIsMaximized] = useState<boolean>(false);
    const [isResizing, setIsResizing] = useState<boolean>(false);

    const startResizing = React.useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizing(true);
    }, []);

    useEffect(() => {
        if (!isResizing) return;
        const handleMouseMove = (e: MouseEvent) => {
            const newWidth = Math.max(340, Math.min(window.innerWidth - 300, window.innerWidth - e.clientX));
            setViewportWidth(newWidth);
            setIsMaximized(false);
            try {
                localStorage.setItem('genieflow_hq_viewport_width', newWidth.toString());
            } catch { }
        };
        const handleMouseUp = () => {
            setIsResizing(false);
        };
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isResizing]);

    const setPresetWidth = (fraction: number) => {
        const target = Math.round(window.innerWidth * fraction);
        setViewportWidth(target);
        setIsMaximized(fraction === 1);
        try {
            localStorage.setItem('genieflow_hq_viewport_width', target.toString());
        } catch { }
    };

    const toggleMaximize = () => {
        if (isMaximized) {
            setIsMaximized(false);
            const half = Math.round(window.innerWidth * 0.5);
            setViewportWidth(half);
        } else {
            setIsMaximized(true);
        }
    };

    const effectiveWidth = isMaximized ? '100%' : `${viewportWidth}px`;

    if (!isVisible) return null;

    return (
        <div
            style={{ width: isMaximized ? '100%' : `${viewportWidth}px` }}
            className={cn(
                isMaximized
                    ? "absolute inset-0 z-40"
                    : "relative shrink-0 h-full max-w-[72%] z-20",
                "bg-white dark:bg-[#0c0c14] border-l border-slate-200 dark:border-white/10 shadow-[2px_0_40px_rgba(0,0,0,0.08)]",
                isResizing ? "transition-none select-none" : "transition-[width] duration-200 ease-in-out"
            )}
        >
            {isVisible && !isMaximized && (
                <div
                    onMouseDown={startResizing}
                    className={cn(
                        "absolute top-0 -left-1.5 w-3 h-full cursor-col-resize hover:bg-blue-500/40 z-50 group select-none flex items-center justify-center transition-colors",
                        isResizing && "bg-blue-600/70"
                    )}
                    title="Drag to resize right pane"
                >
                    <div className="w-[3px] h-10 bg-slate-300 dark:bg-slate-600 group-hover:bg-blue-500 rounded-full transition-colors" />
                </div>
            )}

            <div className="flex flex-col h-full bg-white dark:bg-[#0c0c14] overflow-hidden">
                <div className="h-14 px-4 sm:px-6 flex items-center justify-between border-b border-slate-100 dark:border-white/5 shrink-0 bg-white/80 dark:bg-[#0c0c14]/80 backdrop-blur">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 bg-blue-50 dark:bg-blue-900/30 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        </div>
                        <h3 className="font-bold text-sm tracking-tight text-slate-800 dark:text-slate-100 truncate">{title}</h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                        <div className="hidden sm:flex items-center bg-slate-100 dark:bg-white/5 rounded-lg p-0.5 mr-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                            <button
                                onClick={() => setPresetWidth(0.38)}
                                className={cn("px-2 py-0.5 rounded-md hover:text-slate-900 dark:hover:text-white transition cursor-pointer", !isMaximized && viewportWidth < window.innerWidth * 0.45 && "bg-white dark:bg-white/10 text-blue-600 dark:text-blue-400 shadow-2xs")}
                                title="Compact view (38%)"
                            >
                                38%
                            </button>
                            <button
                                onClick={() => setPresetWidth(0.5)}
                                className={cn("px-2 py-0.5 rounded-md hover:text-slate-900 dark:hover:text-white transition cursor-pointer", !isMaximized && viewportWidth >= window.innerWidth * 0.45 && viewportWidth <= window.innerWidth * 0.6 && "bg-white dark:bg-white/10 text-blue-600 dark:text-blue-400 shadow-2xs")}
                                title="Split view (50%)"
                            >
                                50%
                            </button>
                            <button
                                onClick={() => setPresetWidth(0.7)}
                                className={cn("px-2 py-0.5 rounded-md hover:text-slate-900 dark:hover:text-white transition cursor-pointer", !isMaximized && viewportWidth > window.innerWidth * 0.6 && "bg-white dark:bg-white/10 text-blue-600 dark:text-blue-400 shadow-2xs")}
                                title="Wide view (70%)"
                            >
                                70%
                            </button>
                        </div>

                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={toggleMaximize}
                            className="rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 h-8 w-8 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                            title={isMaximized ? "Restore size" : "Maximize view"}
                        >
                            {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                        </Button>

                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 h-8 w-8">
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {tabs.length > 1 && (
                    <div className="flex items-center gap-1 px-3 pt-1.5 border-b border-slate-200 dark:border-white/5 bg-slate-100/70 dark:bg-[#08080d] overflow-x-auto custom-scrollbar select-none shrink-0">
                        {tabs.map((tab) => {
                            const isActive = tab.id === activeTabId;
                            return (
                                <div
                                    key={tab.id}
                                    onClick={() => onSelectTab?.(tab.id)}
                                    className={cn(
                                        "group flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold cursor-pointer transition-all border-t-2 shrink-0 max-w-[200px]",
                                        isActive
                                            ? "bg-white dark:bg-[#12121c] text-blue-600 dark:text-blue-400 border-blue-600 shadow-xs"
                                            : "bg-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 border-transparent hover:bg-slate-200/50 dark:hover:bg-white/[0.03]"
                                    )}
                                    title={tab.title}
                                >
                                    <FileText className={cn("h-3 w-3 shrink-0", isActive ? "text-blue-600 dark:text-blue-400" : "text-slate-400")} />
                                    <span className="truncate">{tab.title}</span>
                                    {onCloseTab && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onCloseTab(tab.id);
                                            }}
                                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 opacity-60 group-hover:opacity-100 transition-opacity ml-1"
                                            title="Close Artifact Tab"
                                        >
                                            <X className="h-2.5 w-2.5" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {children}
            </div>
        </div>
    );
};

