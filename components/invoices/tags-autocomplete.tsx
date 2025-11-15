"use client";

import { useState, useEffect, useRef } from "react";
import { getExistingTags } from "@/app/(dashboard)/invoices/new/actions";

interface TagsAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function TagsAutocomplete({
  value,
  onChange,
  placeholder = "Comma-separated tags",
}: TagsAutocompleteProps) {
  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [inputValue, setInputValue] = useState(value);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Fetch existing tags on mount
  useEffect(() => {
    getExistingTags().then((tags) => {
      setExistingTags(tags);
    });
  }, []);

  // Update inputValue when value prop changes
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Get current tag being typed (the last one after the last comma)
  const getCurrentTag = (input: string): string => {
    const parts = input.split(",");
    return parts[parts.length - 1].trim();
  };

  // Get all tags except the current one being typed
  const getCompletedTags = (input: string): string[] => {
    const parts = input.split(",");
    if (parts.length <= 1) return [];
    return parts.slice(0, -1).map((tag) => tag.trim()).filter(Boolean);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    onChange(newValue);

    const currentTag = getCurrentTag(newValue);
    
    if (currentTag.length > 0) {
      // Filter suggestions based on current tag
      const filtered = existingTags.filter((tag) =>
        tag.toLowerCase().startsWith(currentTag.toLowerCase()) &&
        !getCompletedTags(newValue).includes(tag)
      );
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setSelectedIndex(-1);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSuggestion = (tag: string) => {
    const completedTags = getCompletedTags(inputValue);
    const newTags = [...completedTags, tag].join(", ");
    setInputValue(newTags);
    onChange(newTags);
    setShowSuggestions(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < suggestions.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      handleSelectSuggestion(suggestions[selectedIndex]);
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setSelectedIndex(-1);
    }
  };

  const handleBlur = (e: React.FocusEvent) => {
    // Delay hiding suggestions to allow clicking on them
    setTimeout(() => {
      if (!suggestionsRef.current?.contains(document.activeElement)) {
        setShowSuggestions(false);
      }
    }, 200);
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id="tags"
        type="text"
        value={inputValue}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        onFocus={() => {
          const currentTag = getCurrentTag(inputValue);
          if (currentTag.length > 0) {
            const filtered = existingTags.filter((tag) =>
              tag.toLowerCase().startsWith(currentTag.toLowerCase()) &&
              !getCompletedTags(inputValue).includes(tag)
            );
            setSuggestions(filtered);
            setShowSuggestions(filtered.length > 0);
          }
        }}
        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
        placeholder={placeholder}
      />
      {showSuggestions && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto"
          role="listbox"
          aria-label="Tag suggestions"
        >
          {suggestions.map((tag, index) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleSelectSuggestion(tag)}
              role="option"
              aria-selected={index === selectedIndex}
              className={`w-full text-left px-4 py-2 text-sm text-gray-900 hover:bg-indigo-50 hover:text-gray-900 focus:bg-indigo-50 focus:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                index === selectedIndex ? "bg-indigo-50 text-gray-900" : "bg-white text-gray-900"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}
      <p className="mt-1 text-xs text-gray-500">
        Separate multiple tags with commas. Start typing to see suggestions.
      </p>
    </div>
  );
}

