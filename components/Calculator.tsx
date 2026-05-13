"use client";
import React, { useState, useRef, useCallback } from "react";

function factorial(n: number): number {
  if (n > 170) return Infinity;
  if (n === 1 || n === 0) return 1;
  if (n < 0) return NaN;
  if (n % 1 !== 0) return gamma(n + 1);
  return n * factorial(n - 1);
}

function gamma(n: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (n < 0.5) return Math.PI / Math.sin(n * Math.PI) / gamma(1 - n);
  n--;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (n + i);
  const t = n + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, n + 0.5) * Math.exp(-t) * x;
}

function safeEval(expr: string): number | string {
  try {
    // eslint-disable-next-line no-new-func
    return Function('"use strict"; return (' + expr.replace(/\^/g, "**") + ")")() as number;
  } catch {
    return "Error";
  }
}

interface CalculatorProps {
  onClose: () => void;
}

export default function Calculator({ onClose }: CalculatorProps) {
  const [expression, setExpression] = useState("");
  const [display, setDisplay] = useState("0");
  const [memory, setMemory] = useState(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [angleMode, setAngleMode] = useState<"deg" | "rad">("deg");
  const [minimized, setMinimized] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [pos, setPos] = useState({
    x: typeof window !== "undefined" ? Math.max(10, window.innerWidth - 490) : 10,
    y: 64,
  });

  const dragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const startDrag = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "BUTTON" || target.tagName === "INPUT" || target.tagName === "A") return;
      dragging.current = true;
      dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
      const move = (ev: MouseEvent) => {
        if (!dragging.current) return;
        setPos({ x: ev.clientX - dragOffset.current.x, y: ev.clientY - dragOffset.current.y });
      };
      const up = () => {
        dragging.current = false;
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
      };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
    },
    [pos]
  );

  const toRad = (v: number) => (angleMode === "deg" ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === "deg" ? (v * 180) / Math.PI : v);

  const append = (val: string | number) => {
    setDisplay((prev) => {
      const s = String(val);
      if (prev === "0" && s !== "." && !isNaN(Number(s))) return s;
      return prev + s;
    });
  };

  const unary = (fn: (v: number) => number) => {
    const v = parseFloat(display);
    const result = fn(v);
    setExpression(display + " =");
    setDisplay(String(result));
  };

  const handle = (action: string) => {
    switch (action) {
      case "C":
        setDisplay("0");
        setExpression("");
        break;
      case "back":
        setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : "0"));
        break;
      case "sign":
        setDisplay((prev) => (prev.startsWith("-") ? prev.slice(1) : "-" + prev));
        break;
      case "dot":
        setDisplay((prev) => (prev.includes(".") ? prev : prev + "."));
        break;
      case "=": {
        const r = safeEval(display);
        setExpression(display + " =");
        setDisplay(String(r));
        break;
      }
      case "+":
      case "-":
      case "*":
      case "/":
      case "%":
      case "^":
        append(action);
        break;
      case "(":
        append("(");
        break;
      case ")":
        append(")");
        break;
      case "e+":
        append("e+");
        break;
      case "MC":
        setMemory(0);
        setHasMemory(false);
        break;
      case "MR":
        setDisplay(String(memory));
        break;
      case "MS":
        setMemory(parseFloat(display));
        setHasMemory(true);
        break;
      case "M+":
        setMemory((m) => {
          setHasMemory(true);
          return m + parseFloat(display);
        });
        break;
      case "M-":
        setMemory((m) => {
          setHasMemory(true);
          return m - parseFloat(display);
        });
        break;
      case "pi":
        setDisplay(String(Math.PI));
        break;
      case "e":
        setDisplay(String(Math.E));
        break;
      case "sqrt":
        unary((v) => Math.sqrt(v));
        break;
      case "cbrt":
        unary((v) => Math.cbrt(v));
        break;
      case "x2":
        unary((v) => v * v);
        break;
      case "x3":
        unary((v) => v * v * v);
        break;
      case "1/x":
        unary((v) => 1 / v);
        break;
      case "|x|":
        unary((v) => Math.abs(v));
        break;
      case "n!":
        unary((v) => factorial(v));
        break;
      case "ln":
        unary((v) => Math.log(v));
        break;
      case "log":
        unary((v) => Math.log10(v));
        break;
      case "log2x":
        unary((v) => Math.log2(v));
        break;
      case "ex":
        unary((v) => Math.exp(v));
        break;
      case "10x":
        unary((v) => Math.pow(10, v));
        break;
      case "sin":
        unary((v) => Math.sin(toRad(v)));
        break;
      case "cos":
        unary((v) => Math.cos(toRad(v)));
        break;
      case "tan":
        unary((v) => Math.tan(toRad(v)));
        break;
      case "asin":
        unary((v) => fromRad(Math.asin(v)));
        break;
      case "acos":
        unary((v) => fromRad(Math.acos(v)));
        break;
      case "atan":
        unary((v) => fromRad(Math.atan(v)));
        break;
      case "sinh":
        unary((v) => (Math.pow(Math.E, v) - Math.pow(Math.E, -v)) / 2);
        break;
      case "cosh":
        unary((v) => (Math.pow(Math.E, v) + Math.pow(Math.E, -v)) / 2);
        break;
      case "tanh":
        unary((v) => {
          const e2 = Math.exp(2 * v);
          return (e2 - 1) / (e2 + 1);
        });
        break;
      case "asinh":
        unary((v) => Math.log(v + Math.sqrt(v * v + 1)));
        break;
      case "acosh":
        unary((v) => Math.log(v + Math.sqrt(v + 1) * Math.sqrt(v - 1)));
        break;
      case "atanh":
        unary((v) => 0.5 * (Math.log(1 + v) - Math.log(1 - v)));
        break;
      case "logyx":
        unary((v) => Math.log10(v));
        break;
      case "xy":
        append("^");
        break;
      case "yroot":
        unary((v) => Math.cbrt(v));
        break;
      default:
        append(action);
    }
  };

  const btnBase: React.CSSProperties = {
    background: "#f1f1f1",
    borderColor: "#aaa",
    borderStyle: "solid",
    borderWidth: "1px 1px 3px",
    borderRadius: 4,
    color: "#444",
    cursor: "pointer",
    float: "left",
    fontSize: 12,
    fontWeight: "bold",
    height: 25,
    lineHeight: "20px",
    marginRight: 5,
    textAlign: "center",
    verticalAlign: "middle",
    width: 35,
    fontFamily: "Arial",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    userSelect: "none",
    flexShrink: 0,
  };
  const btnMin: React.CSSProperties = { ...btnBase, fontSize: 10.5 };
  const btnRed: React.CSSProperties = { ...btnBase, background: "#e74c3c", color: "#fff", borderColor: "#c0392b" };
  const btnRedW2: React.CSSProperties = { ...btnRed, width: 76, fontSize: 25 };
  const btnMem: React.CSSProperties = { ...btnBase };
  const btnNum: React.CSSProperties = { ...btnBase };

  const sup: React.CSSProperties = { fontSize: "0.7em", position: "relative", top: "-0.5em" };
  const sub: React.CSSProperties = { fontSize: "0.7em", position: "relative", top: "0.5em" };

  const Btn = ({
    label,
    action,
    style = btnBase,
    children,
  }: {
    label: string;
    action?: string;
    style?: React.CSSProperties;
    children?: React.ReactNode;
  }) => (
    <button
      type="button"
      style={style}
      onClick={() => handle(action || label)}
      onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#eaeaea"; }}
      onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.background = (style.background as string) || "#f1f1f1"; }}
      onMouseDown={(e) => { (e.currentTarget as HTMLButtonElement).style.borderBottomWidth = "1px"; }}
      onMouseUp={(e) => { (e.currentTarget as HTMLButtonElement).style.borderBottomWidth = "3px"; }}
    >
      {children || label}
    </button>
  );

  const containerStyle: React.CSSProperties = {
    position: "fixed",
    left: pos.x,
    top: pos.y,
    zIndex: 9999,
    background: "#dadada",
    border: "1px solid #aaa",
    borderRadius: 5,
    boxShadow: "0 0 15px 0 rgba(0,0,0,0.1) inset",
    width: 463,
    borderBottom: minimized ? "1px solid #aaa" : "7px solid #999",
    fontFamily: "Arial",
    boxSizing: "border-box",
  };

  const headerStyle: React.CSSProperties = {
    padding: "10px",
    backgroundColor: "#4286f3",
    color: "#fff",
    cursor: "move",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    userSelect: "none",
    position: "relative",
    borderRadius: minimized ? "4px 4px 4px 4px" : "4px 4px 0 0",
  };

  const inputStyle: React.CSSProperties = {
    background: "#fff",
    borderColor: "#aaa",
    borderStyle: "solid",
    borderWidth: "1px 1px 3px",
    borderRadius: 3,
    fontSize: 20,
    height: 30,
    lineHeight: "30px",
    textAlign: "right",
    textIndent: 10,
    verticalAlign: "middle",
    width: 434,
    float: "left",
    marginBottom: 7,
    paddingRight: 5,
    display: "block",
    boxSizing: "border-box",
    outline: "none",
    fontFamily: "Arial",
  };

  const input1Style: React.CSSProperties = { ...inputStyle, fontSize: 11, height: 24, lineHeight: "24px", color: "#777" };

  return (
    <div id="keyPad" style={containerStyle}>
      <div id="helptopDiv" style={headerStyle} onMouseDown={startDrag}>
        <span style={{ fontWeight: "bold", fontSize: 14 }}>Scientific Calculator</span>
        <div style={{ display: "flex", alignItems: "center", gap: 4, position: "absolute", right: 8, top: 7 }}>
          <button
            type="button"
            onClick={() => setShowHelp((h) => !h)}
            style={{ background: "#20b2aa", border: "1px solid #148", color: "#fff", padding: "2px 8px", fontSize: 11, fontWeight: "bold", cursor: "pointer", borderRadius: 3, fontFamily: "Arial", lineHeight: "16px", height: 22 }}
          >
            Help
          </button>
          <button
            type="button"
            title="Minimize"
            onClick={() => setMinimized((m) => !m)}
            style={{ background: "#c8c8c8", border: "1px solid #888", color: "#444", width: 18, height: 14, fontSize: 11, cursor: "pointer", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", lineHeight: "1", paddingBottom: 4 }}
          >
            —
          </button>
          <button
            type="button"
            title="Close"
            onClick={onClose}
            style={{ background: "#c8c8c8", border: "1px solid #888", color: "#444", width: 18, height: 18, fontSize: 12, cursor: "pointer", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold", lineHeight: "1" }}
          >
            ✕
          </button>
        </div>
      </div>

      {!minimized && (
        <div id="mainContentArea" style={{ padding: 10, position: "relative" }}>
          {showHelp ? (
            <div style={{ height: 263, overflowY: "auto", padding: 10, fontSize: 12 }}>
              <h3 style={{ textAlign: "center" }}><strong>Calculator Instructions</strong></h3>
              <p>Allows you to perform basic and complex mathematical operations such as modulus, square root, cube root, trigonometric, exponential, logarithmic, hyperbolic functions, etc.</p>
              <h3 style={{ textDecoration: "underline", color: "green" }}>Do&apos;s:</h3>
              <ul>
                <li>Be sure to press [C] when beginning a new calculation.</li>
                <li>Use the predefined operations such as π (Pi), log, Exp to save time.</li>
                <li>Use memory function for cumulative totals: <strong>[M+]</strong>, <strong>[MR]</strong>, <strong>[M-]</strong></li>
                <li>Be sure to select the angle unit (Deg or Rad) before any trig calculation.</li>
              </ul>
              <h3 style={{ textDecoration: "underline", color: "red" }}>Don&apos;ts:</h3>
              <ul>
                <li>Perform multiple operations together.</li>
                <li>Change angle unit while performing a calculation.</li>
              </ul>
              <h3 style={{ textDecoration: "underline" }}>Limitations:</h3>
              <ul>
                <li>Keyboard operation is disabled.</li>
                <li>The output for Factorial is precise up to 14 digits.</li>
                <li>Mod operation on decimal numbers with 15 digits may not be precise.</li>
              </ul>
            </div>
          ) : (
            <>
              <input readOnly value={expression || ""} style={input1Style} />
              <div style={{ display: "inline", position: "relative" }}>
                <input readOnly value={display} style={inputStyle} />
                {hasMemory && (
                  <span style={{ position: "absolute", top: 8, left: 6, fontSize: 12, fontWeight: "bold", color: "#555" }}>M</span>
                )}
              </div>
              <div style={{ clear: "both" }} />

              <div className="left_sec" style={{ float: "left", position: "relative" }}>
                {/* Row 0 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 5 }}>
                  <Btn label="mod" action="%" />
                  <div style={{ float: "left", height: 25, width: 80, display: "inline-block", fontSize: 9, marginTop: 4 }}>
                    <label style={{ cursor: "pointer", marginRight: 4 }}>
                      <input type="radio" name="angle" value="deg" checked={angleMode === "deg"} onChange={() => setAngleMode("deg")} /> Deg
                    </label>
                    <label style={{ cursor: "pointer" }}>
                      <input type="radio" name="angle" value="rad" checked={angleMode === "rad"} onChange={() => setAngleMode("rad")} /> Rad
                    </label>
                  </div>
                  <button type="button" style={{ ...btnBase, visibility: "hidden" }}>π</button>
                  <button type="button" style={{ ...btnBase, visibility: "hidden" }}>e</button>
                  <button type="button" style={{ ...btnBase, visibility: "hidden" }}>e</button>
                  <Btn label="MC" style={btnMem} />
                  <Btn label="MR" style={btnMem} />
                  <Btn label="MS" style={btnMem} />
                  <Btn label="M+" style={btnMem} />
                  <Btn label="M-" style={btnMem} />
                </div>

                {/* Row 1 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 5 }}>
                  <Btn label="sinh" action="sinh" style={btnMin} />
                  <Btn label="cosh" action="cosh" style={btnMin} />
                  <Btn label="tanh" action="tanh" style={btnMin} />
                  <Btn label="Exp" action="e+" style={btnBase} />
                  <Btn label="(" action="(" style={btnBase} />
                  <Btn label=")" action=")" style={btnBase} />
                  <Btn label="←" action="back" style={btnRedW2} />
                  <Btn label="C" action="C" style={btnRed} />
                  <Btn label="+/-" action="sign" style={btnRed} />
                  <Btn label="√" action="sqrt" style={btnBase}><span style={{ position: "relative", top: 1 }}>√</span></Btn>
                </div>

                {/* Row 2 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 5, marginTop: 5 }}>
                  <Btn label="sinh⁻¹" action="asinh" style={btnMin}><span>sinh</span><span style={sup}>-1</span></Btn>
                  <Btn label="cosh⁻¹" action="acosh" style={btnMin}><span>cosh</span><span style={sup}>-1</span></Btn>
                  <Btn label="tanh⁻¹" action="atanh" style={btnMin}><span>tanh</span><span style={sup}>-1</span></Btn>
                  <Btn label="log₂x" action="log2x" style={btnBase}><span>log</span><span style={sub}>2</span><span>x</span></Btn>
                  <Btn label="ln" action="ln" style={btnBase} />
                  <Btn label="log" action="log" style={btnBase} />
                  <Btn label="7" style={btnNum} />
                  <Btn label="8" style={btnNum} />
                  <Btn label="9" style={btnNum} />
                  <Btn label="/" style={btnBase} />
                  <Btn label="%" style={btnBase} />
                </div>

                {/* Row 3 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 5 }}>
                  <Btn label="π" action="pi" style={btnBase}>π</Btn>
                  <Btn label="e" action="e" style={btnBase} />
                  <Btn label="n!" action="n!" style={btnBase} />
                  <Btn label="logyx" action="logyx" style={btnBase}><span>log</span><span style={sub}>y</span><span>x</span></Btn>
                  <Btn label="eˣ" action="ex" style={btnBase}><span>e</span><span style={sup}>x</span></Btn>
                  <Btn label="10ˣ" action="10x" style={btnBase}><span>10</span><span style={sup}>x</span></Btn>
                  <Btn label="4" style={btnNum} />
                  <Btn label="5" style={btnNum} />
                  <Btn label="6" style={btnNum} />
                  <Btn label="×" action="*" style={btnBase}><span style={{ position: "relative", top: 3, fontSize: 20, lineHeight: "1px" }}>*</span></Btn>
                  <Btn label="1/x" action="1/x" style={btnBase}><span>1/x</span></Btn>
                </div>

                {/* Row 4 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 5 }}>
                  <Btn label="sin" action="sin" style={btnMin} />
                  <Btn label="cos" action="cos" style={btnMin} />
                  <Btn label="tan" action="tan" style={btnMin} />
                  <Btn label="xʸ" action="xy" style={btnBase}><span>x</span><span style={sup}>y</span></Btn>
                  <Btn label="x³" action="x3" style={btnBase}><span>x</span><span style={sup}>3</span></Btn>
                  <Btn label="x²" action="x2" style={btnBase}><span>x</span><span style={sup}>2</span></Btn>
                  <Btn label="1" style={btnNum} />
                  <Btn label="2" style={btnNum} />
                  <Btn label="3" style={btnNum} />
                  <Btn label="−" action="-" style={btnBase}><span style={{ position: "relative", top: -1, fontSize: 20, lineHeight: "1px" }}>-</span></Btn>
                </div>

                {/* Row 5 */}
                <div style={{ display: "block", overflow: "hidden", marginBottom: 0 }}>
                  <Btn label="sin⁻¹" action="asin" style={btnMin}><span>sin</span><span style={sup}>-1</span></Btn>
                  <Btn label="cos⁻¹" action="acos" style={btnMin}><span>cos</span><span style={sup}>-1</span></Btn>
                  <Btn label="tan⁻¹" action="atan" style={btnMin}><span>tan</span><span style={sup}>-1</span></Btn>
                  <Btn label="√x" action="sqrt" style={btnBase}><span><sup style={{ top: "-0.4em", fontSize: "0.7em" }}>y</sup>√x</span></Btn>
                  <Btn label="∛" action="cbrt" style={btnBase}><span style={{ fontSize: 14 }}>∛</span></Btn>
                  <Btn label="|x|" action="|x|" style={btnBase}>|x|</Btn>
                  <Btn label="0" action="0" style={{ ...btnNum, width: 76 }} />
                  <Btn label="." action="dot" style={{ ...btnNum, width: 35 }} />
                  <Btn label="+" action="+" style={btnBase} />
                </div>

                {/* = button */}
                <button
                  type="button"
                  id="keyPad_btnEnter"
                  onClick={() => handle("=")}
                  style={{
                    background: "#2ecc71",
                    borderColor: "#27ae60",
                    borderStyle: "solid",
                    borderWidth: "1px 1px 3px",
                    borderRadius: 4,
                    bottom: 5,
                    color: "#fff",
                    fontSize: 20,
                    lineHeight: "40px",
                    right: 6,
                    width: 35,
                    height: 53,
                    position: "absolute",
                    cursor: "pointer",
                    fontWeight: "bold",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onMouseOver={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#27ae60"; }}
                  onMouseOut={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "#2ecc71"; }}
                >
                  =
                </button>
              </div>
              <div style={{ clear: "both" }} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
