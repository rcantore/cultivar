"use client";

import React, { useState, useRef, useEffect } from 'react';
import { Button } from '../../ui/button';
import { cn } from '@/lib/utils';
import { Search, X, Clock, User, BookOpen, FileText, Loader2 } from 'lucide-react';

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  type: 'student' | 'teacher' | 'course' | 'assignment' | 'other';
  description?: string;
  avatar?: string;
  metadata?: Record<string, any>;
}

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (query: string) => void;
  onResultSelect?: (result: SearchResult) => void;
  results?: SearchResult[];
  loading?: boolean;
  showRecentSearches?: boolean;
  recentSearches?: string[];
  onRecentSearchSelect?: (search: string) => void;
  onClearRecent?: () => void;
  debounceMs?: number;
  minSearchLength?: number;
  maxResults?: number;
  disabled?: boolean;
  className?: string;
}

const typeIcons = {
  student: User,
  teacher: User,
  course: BookOpen,
  assignment: FileText,
  other: Search
};

const typeLabels = {
  student: 'Estudiante',
  teacher: 'Profesor',
  course: 'Materia',
  assignment: 'Tarea',
  other: 'Otro'
};

const typeColors = {
  student: 'text-blue-600 bg-blue-50',
  teacher: 'text-purple-600 bg-purple-50',
  course: 'text-cultivar-600 bg-cultivar-50',
  assignment: 'text-orange-600 bg-orange-50',
  other: 'text-gray-600 bg-gray-50'
};

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Buscar estudiantes, tareas, materias...",
  value = '',
  onChange,
  onSearch,
  onResultSelect,
  results = [],
  loading = false,
  showRecentSearches = true,
  recentSearches = [],
  onRecentSearchSelect,
  onClearRecent,
  debounceMs = 300,
  minSearchLength = 2,
  maxResults = 8,
  disabled = false,
  className
}) => {
  const [inputValue, setInputValue] = useState(value);
  const [showResults, setShowResults] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  const displayResults = results.slice(0, maxResults);
  const hasResults = displayResults.length > 0;
  const shouldShowRecent = showRecentSearches && recentSearches.length > 0 && inputValue.length < minSearchLength;

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      if (inputValue.length >= minSearchLength && onSearch) {
        onSearch(inputValue);
      }
    }, debounceMs);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [inputValue, minSearchLength, debounceMs, onSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setFocusedIndex(-1);

    if (onChange) {
      onChange(newValue);
    }

    setShowResults(true);
  };

  const handleInputFocus = () => {
    setShowResults(true);
  };

  const handleInputBlur = () => {
    // Delay hiding results to allow for clicks
    setTimeout(() => setShowResults(false), 200);
  };

  const handleClear = () => {
    setInputValue('');
    setShowResults(false);
    setFocusedIndex(-1);

    if (onChange) {
      onChange('');
    }

    inputRef.current?.focus();
  };

  const handleResultSelect = (result: SearchResult) => {
    setInputValue(result.title);
    setShowResults(false);
    setFocusedIndex(-1);

    if (onResultSelect) {
      onResultSelect(result);
    }

    if (onChange) {
      onChange(result.title);
    }
  };

  const handleRecentSelect = (search: string) => {
    setInputValue(search);
    setShowResults(false);

    if (onRecentSearchSelect) {
      onRecentSearchSelect(search);
    }

    if (onChange) {
      onChange(search);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showResults) return;

    const items = shouldShowRecent ? recentSearches : displayResults;
    const maxIndex = items.length - 1;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, maxIndex));
        break;

      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, -1));
        break;

      case 'Enter':
        e.preventDefault();
        if (focusedIndex >= 0) {
          if (shouldShowRecent) {
            handleRecentSelect(recentSearches[focusedIndex]);
          } else {
            handleResultSelect(displayResults[focusedIndex]);
          }
        } else if (inputValue.length >= minSearchLength && onSearch) {
          onSearch(inputValue);
          setShowResults(false);
        }
        break;

      case 'Escape':
        setShowResults(false);
        setFocusedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  return (
    <div className={cn('relative', className)}>
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          {loading ? (
            <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
          ) : (
            <Search className="h-4 w-4 text-gray-400" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            'block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md',
            'focus:ring-2 focus:ring-cultivar-500 focus:border-cultivar-500',
            'placeholder-gray-500 text-sm',
            disabled && 'bg-gray-100 cursor-not-allowed'
          )}
        />

        {inputValue && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600"
            disabled={disabled}
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {showResults && (
        <div
          ref={resultsRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-50 max-h-80 overflow-y-auto"
        >
          {/* Recent Searches */}
          {shouldShowRecent && (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1 mb-2">
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Búsquedas recientes
                </span>
                {onClearRecent && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClearRecent}
                    className="h-5 px-1 text-xs text-gray-400 hover:text-gray-600"
                  >
                    Limpiar
                  </Button>
                )}
              </div>

              {recentSearches.map((search, index) => (
                <button
                  key={search}
                  onClick={() => handleRecentSelect(search)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 rounded-md transition-colors',
                    index === focusedIndex && 'bg-gray-50'
                  )}
                >
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span className="text-sm text-gray-700">{search}</span>
                </button>
              ))}
            </div>
          )}

          {/* Search Results */}
          {inputValue.length >= minSearchLength && (
            <div className="p-2">
              {loading ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-5 w-5 text-gray-400 animate-spin" />
                  <span className="ml-2 text-sm text-gray-500">Buscando...</span>
                </div>
              ) : hasResults ? (
                <>
                  <div className="px-2 py-1 mb-2">
                    <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                      Resultados
                    </span>
                  </div>

                  {displayResults.map((result, index) => {
                    const Icon = typeIcons[result.type];
                    const isFocused = index === focusedIndex;

                    return (
                      <button
                        key={result.id}
                        onClick={() => handleResultSelect(result)}
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 rounded-md transition-colors',
                          isFocused && 'bg-gray-50'
                        )}
                      >
                        <div className="flex-shrink-0">
                          {result.avatar ? (
                            <img
                              src={result.avatar}
                              alt=""
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className={cn(
                              'w-8 h-8 rounded-full flex items-center justify-center',
                              typeColors[result.type]
                            )}>
                              <Icon className="w-4 h-4" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-gray-900 truncate">
                              {result.title}
                            </span>
                            <span className={cn(
                              'px-2 py-0.5 rounded-full text-xs font-medium',
                              typeColors[result.type]
                            )}>
                              {typeLabels[result.type]}
                            </span>
                          </div>

                          {result.subtitle && (
                            <div className="text-sm text-gray-600 truncate">
                              {result.subtitle}
                            </div>
                          )}

                          {result.description && (
                            <div className="text-xs text-gray-500 truncate">
                              {result.description}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </>
              ) : (
                <div className="px-3 py-4 text-center text-gray-500">
                  <Search className="h-8 w-8 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm">No se encontraron resultados</p>
                  <p className="text-xs text-gray-400">
                    Intenta con términos diferentes
                  </p>
                </div>
              )}
            </div>
          )}

          {/* No content state */}
          {!shouldShowRecent && inputValue.length < minSearchLength && (
            <div className="px-3 py-4 text-center text-gray-500">
              <Search className="h-8 w-8 mx-auto text-gray-300 mb-2" />
              <p className="text-sm">Escribe al menos {minSearchLength} caracteres para buscar</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;