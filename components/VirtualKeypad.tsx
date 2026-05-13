"use client";
import React, { useCallback } from "react";
import { FaDeleteLeft } from "react-icons/fa6";

interface VirtualKeypadProps {
  value: string;
  onChange: (val: string) => void;
}

const KEYS = [
  ["7", "8", "9", "⌫"],
  ["4", "5", "6", "−"],
  ["1", "2", "3", "."],
  ["0", "00", "C", "↵"],
] as const;

export default function VirtualKeypad({ value, onChange }: VirtualKeypadProps) {
  const handleKey = useCallback(
    (key: string) => {
      switch (key) {
        case "⌫":
          onChange(value.slice(0, -1));
          break;
        case "C":
          onChange("");
          break;
        case "−":
          // Toggle negative sign
          if (value.startsWith("-")) {
            onChange(value.slice(1));
          } else if (value === "" || value === "0") {
            onChange("-");
          } else {
            onChange("-" + value);
          }
          break;
        case ".":
          // Only allow one decimal
          if (!value.includes(".")) {
            onChange(value === "" ? "0." : value + ".");
          }
          break;
        case "00":
          if (value !== "" && value !== "0" && value !== "-") {
            onChange(value + "00");
          }
          break;
        case "↵":
          // "Done" / confirm — no-op, just visual feedback
          break;
        default:
          // Digit 0-9
          if (value === "0") {
            onChange(key); // replace leading zero
          } else {
            onChange(value + key);
          }
          break;
      }
    },
    [value, onChange]
  );

  const getKeyStyle = (key: string) => {
    const base =
      "flex items-center justify-center rounded-xl font-bold text-lg select-none transition-all duration-150 active:scale-95 cursor-pointer ";
    switch (key) {
      case "⌫":
        return (
          base +
          "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 active:bg-red-200"
        );
      case "C":
        return (
          base +
          "bg-orange-50 text-orange-600 border border-orange-200 hover:bg-orange-100 active:bg-orange-200"
        );
      case "−":
        return (
          base +
          "bg-blue-50 text-blue-600 border border-blue-200 hover:bg-blue-100 active:bg-blue-200"
        );
      case ".":
        return (
          base +
          "bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100 active:bg-gray-200"
        );
      case "↵":
        return (
          base +
          "bg-green-500 text-white border border-green-600 hover:bg-green-600 active:bg-green-700 shadow-sm"
        );
      default:
        return (
          base +
          "bg-white text-gray-800 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 shadow-sm"
        );
    }
  };

  return (
    <div className="mt-4 w-full max-w-xs">
      {/* Display */}
      <div className="mb-3 bg-white border-2 border-[#2b579a] rounded-xl px-4 py-3 text-right">
        <span className="text-2xl font-black text-gray-800 font-mono tracking-wider">
          {value || <span className="text-gray-300">0</span>}
        </span>
      </div>

      {/* Keypad Grid */}
      <div className="grid grid-cols-4 gap-2">
        {KEYS.flat().map((key, i) => (
          <button
            key={`${key}-${i}`}
            type="button"
            onClick={() => handleKey(key)}
            className={`h-12 ${getKeyStyle(key)}`}
          >
            {key === "⌫" ? <FaDeleteLeft size={20} /> : key}
          </button>
        ))}
      </div>

      <p className="text-[10px] text-gray-400 mt-2 text-center">
        Use the keypad above to enter your numerical answer
      </p>
    </div>
  );
}
