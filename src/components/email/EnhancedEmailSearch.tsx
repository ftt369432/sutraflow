import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  Clock, 
  TrendingUp, 
  Filter, 
  X, 
  User, 
  Calendar,
  FileText,
  Building,
  Star,
  Archive,
  Trash,
  Tag
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Card, CardContent } from '../ui/Card';

interface SearchSuggestion {
  id: string;
  text: string;
  type: 'recent' | 'frequent' | 'smart';
  count?: number;
  icon?: React.ReactNode;
}

interface QuickFilter {
  id: string;
  label: string;
  icon: React.ReactNode;
  query: string;
  color: string;
}

interface EnhancedEmailSearchProps {
  onSearch: (query: string) => void;
  onQuickFilter: (filter: QuickFilter) => void;
  placeholder?: string;
  className?: string;
  hideQuickFilters?: boolean;
}

export function EnhancedEmailSearch({ 
  onSearch, 
  onQuickFilter, 
  placeholder = "Search emails...",
  className = "",
  hideQuickFilters = false,
}: EnhancedEmailSearchProps) {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [frequentSearches, setFrequentSearches] = useState<SearchSuggestion[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);

  // Quick filter presets — clean, domain-neutral executive pills with crisp Light & Dark contrast
  const quickFilters: QuickFilter[] = [
    {
      id: 'priority',
      label: 'Priority',
      icon: <Star className="h-3 w-3 text-rose-500" />,
      query: 'filter:priority',
      color: ''
    },
    {
      id: 'calendar',
      label: 'Has Dates',
      icon: <Calendar className="h-3 w-3 text-emerald-500" />,
      query: 'filter:dates',
      color: ''
    },
    {
      id: 'unread',
      label: 'Unread',
      icon: <Tag className="h-3 w-3 text-blue-500" />,
      query: 'is:unread',
      color: ''
    },
    {
      id: 'attachments',
      label: 'Has Files',
      icon: <FileText className="h-3 w-3 text-violet-500" />,
      query: 'has:attachment',
      color: ''
    },
    {
      id: 'today',
      label: 'Today',
      icon: <Clock className="h-3 w-3 text-sky-500" />,
      query: 'newer_than:1d',
      color: ''
    }
  ];

  // Load search history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('email_search_history');
    if (saved) {
      try {
        const history = JSON.parse(saved);
        setRecentSearches(history.recent || []);
        setFrequentSearches(history.frequent || []);
      } catch (e) {
        console.warn('Failed to load search history:', e);
      }
    }
  }, []);

  // Save search to history
  const saveSearchToHistory = (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    // Update recent searches
    const newRecent = [searchQuery, ...recentSearches.filter(s => s !== searchQuery)].slice(0, 5);
    setRecentSearches(newRecent);

    // Update frequent searches
    const existingFrequent = frequentSearches.find(s => s.text === searchQuery);
    let newFrequent;
    
    if (existingFrequent) {
      newFrequent = frequentSearches.map(s => 
        s.text === searchQuery ? { ...s, count: (s.count || 1) + 1 } : s
      );
    } else {
      newFrequent = [...frequentSearches, {
        id: Date.now().toString(),
        text: searchQuery,
        type: 'frequent' as const,
        count: 1
      }];
    }

    // Sort by count and keep top 10
    newFrequent = newFrequent
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 10);
    
    setFrequentSearches(newFrequent);

    // Save to localStorage
    try {
      localStorage.setItem('email_search_history', JSON.stringify({
        recent: newRecent,
        frequent: newFrequent
      }));
    } catch (e) {
      console.warn('Failed to save search history:', e);
    }
  };

  const handleSearch = (searchQuery: string) => {
    setQuery(searchQuery);
    saveSearchToHistory(searchQuery);
    onSearch(searchQuery);
    setShowSuggestions(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch(query);
    }
    if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    onSearch('');
    inputRef.current?.focus();
  };

  // Generate smart suggestions based on patterns
  const smartSuggestions: SearchSuggestion[] = [
    {
      id: 'search_allen',
      text: 'Allen',
      type: 'smart',
      icon: <User className="h-3 w-3" />
    },
    {
      id: 'court_hearings',
      text: 'court hearings',
      type: 'smart',
      icon: <Building className="h-3 w-3" />
    },
    {
      id: 'medical_records',
      text: 'medical records',
      type: 'smart',
      icon: <FileText className="h-3 w-3" />
    },
    {
      id: 'urgent_emails',
      text: 'urgent',
      type: 'smart',
      icon: <TrendingUp className="h-3 w-3" />
    }
  ];

  const allSuggestions = [
    ...recentSearches.map(search => ({
      id: `recent_${search}`,
      text: search,
      type: 'recent' as const,
      icon: <Clock className="h-3 w-3" />
    })),
    ...frequentSearches.filter(s => (s.count || 0) > 1),
    ...smartSuggestions
  ];

  return (
    <div className={`relative ${className}`}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500" />
        <Input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setActiveFilterId(null);
            onSearch(val);
          }}
          onKeyDown={handleKeyPress}
          onFocus={() => setShowSuggestions(true)}
          placeholder={placeholder}
          className="pl-10 pr-10 bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500"
        />
        {query && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 h-auto text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Quick Filters (hidden when merged into unified EmailListToolbar bar) */}
      {!hideQuickFilters && (
      <div className="flex flex-wrap gap-2 mt-2.5">
        {quickFilters.map((filter) => {
          const isActive = activeFilterId === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              onClick={() => {
                const next = isActive ? null : filter.id;
                setActiveFilterId(next);
                onQuickFilter(filter);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/60 dark:hover:bg-slate-700/80 shadow-2xs'
              }`}
            >
              {filter.icon}
              <span>{filter.label}</span>
            </button>
          );
        })}
      </div>
      )}

      {/* Search Suggestions Dropdown */}
      {showSuggestions && allSuggestions.length > 0 && (
        <Card className="absolute top-full left-0 right-0 mt-1 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg">
          <CardContent className="p-0">
            <div className="max-h-64 overflow-y-auto">
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-3 w-3 text-slate-400" />
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Recent</span>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.slice(0, 3).map((search, index) => (
                      <button
                        key={`recent_${index}`}
                        onClick={() => handleSearch(search)}
                        className="w-full text-left px-2 py-1 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                      >
                        {search}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Frequent Searches */}
              {frequentSearches.filter(s => (s.count || 0) > 1).length > 0 && (
                <div className="p-3 border-b border-blue-dark-metallic-700">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-3 w-3 text-blue-400" />
                    <span className="text-xs font-medium text-blue-400">Frequent</span>
                  </div>
                  <div className="space-y-1">
                    {frequentSearches
                      .filter(s => (s.count || 0) > 1)
                      .slice(0, 3)
                      .map((search) => (
                        <button
                          key={search.id}
                          onClick={() => handleSearch(search.text)}
                          className="w-full text-left px-2 py-1 text-sm text-gray-300 hover:bg-blue-dark-metallic-700 rounded flex items-center justify-between"
                        >
                          <span>{search.text}</span>
                          <Badge className="bg-blue-600 text-xs">
                            {search.count}x
                          </Badge>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Smart Suggestions */}
              <div className="p-3">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-3 w-3 text-green-400" />
                  <span className="text-xs font-medium text-green-400">Suggested</span>
                </div>
                <div className="space-y-1">
                  {smartSuggestions.slice(0, 3).map((suggestion) => (
                    <button
                      key={suggestion.id}
                      onClick={() => handleSearch(suggestion.text)}
                      className="w-full text-left px-2 py-1 text-sm text-gray-300 hover:bg-blue-dark-metallic-700 rounded flex items-center gap-2"
                    >
                      {suggestion.icon}
                      <span>{suggestion.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Click outside to close suggestions */}
      {showSuggestions && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setShowSuggestions(false)}
        />
      )}
    </div>
  );
} 