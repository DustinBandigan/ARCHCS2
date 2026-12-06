# IEEE 754 Single-Precision Floating-Point Machine

A web-based application that simulates a **Decimal 32-bit Floating-Point Machine** operating under the IEEE 754 standard. The system provides a graphical user interface (GUI) for converting decimal numbers to IEEE 754 format, demonstrating four different rounding methodologies, and performing arithmetic operations (subtraction and division) with a complete step-by-step hardware-level breakdown.

## System Specifications

| Parameter | Value | Notes |
|-----------|-------|-------|
| **Application Platform** | Web-based (GUI) | Runs in any modern browser |
| **Precision** | 32-bit Single Precision | IEEE 754 Standard |
| **Bias** | 127 | Standard for 32-bit |
| **Exponent Bits** | 8 bits | Allows representation of \(10^{\pm38}\) |
| **Mantissa Bits** | 23 bits | Plus 1 hidden bit (24 effective) |
| **Supported Input Formats** | Decimal, Binary, Hexadecimal | For arithmetic and rounding modules |
| **Special Cases Supported** | +0, -0, +Inf, -Inf, NaN | Handled via custom ALU logic |
| **Rounding Modes** | 4 Methods | Chopping, Round-up, Round-down, Ties-to-Even |
| **Arithmetic Ops** | Subtraction, Division | Step-by-step solution displayed |

## Live Deployment

## Video Walkthrough
https://youtu.be/6lFRgngIztE

## 💻 Tech Stack
*   **HTML:** For the GUI structure and tabbed interface.
*   **CSS:** For styling and responsive layout.
*   **JavaScript (ES6 Modules):** For the core IEEE 754 mathematical engine. Custom bitwise logic was written to simulate the hardware ALU (Arithmetic Logic Unit) for accurate step-by-step outputs without relying solely on built-in language math functions.

### IEEE 754 Architecture (32-bit Floating-Point)

A 32-bit floating-point number follows the IEEE 754 standard and is divided into three parts:

- **Sign (1 bit):** Determines whether the number is positive (0) or negative (1).
- **Exponent (8 bits):** Represents the exponent using a bias of 127.
- **Mantissa (23 bits):** Represents the fractional part of the significand.

**Bit Allocation:**

| Sign (1 bit) | Exponent (8 bits) | Mantissa (23 bits) |

---

## Machine Configuration

The default configuration used for analysis and testing:

| Setting | Default Value |
|---------|---------------|
| Precision | 32-bit (Single) |
| Default Exponent Bias | 127 |
| Mantissa Precision | 23 bits |
| Target Digits (Rounding) | Configurable (1 to 23 bits) |

---

## Test Cases

Let `n` = the target number of mantissa bits to keep for the rounding module.

### a. Conversion Module (Normal, Special, and Edge Cases)
- **Normal Case:** `12.5` → `0 | 10000010 | 10010000000000000000000`
- **Negative Case:** `-3.75` → `1 | 10000000 | 11100000000000000000000`
- **Zero Case:** `0.0` → `0 | 00000000 | 00000000000000000000000`
- **Special Case (Positive Infinity):** `Infinity` → `0 | 11111111 | 00000000000000000000000`
- **Special Case (Negative Infinity):** `-Infinity` → `1 | 11111111 | 00000000000000000000000`
- **Special Case (NaN):** `NaN` → `0 | 11111111 | 10000000000000000000000`

### b. Rounding Methods Module
- **Decimal Input:** `1.23456789` rounded to 4 digits.
- **Binary Input:** `-101.1011` rounded to 2 bits.

## Analysis & Results

All results below assume the custom JavaScript ALU engine is handling the logic, rather than relying on built-in JavaScript math shortcuts. The tests were conducted using the default 32-bit single-precision configuration.





## 📂 Repository Structure
```text
├── index.html          # Main GUI and layout
├── style.css           # Styling for the application
├── README.md           # Project documentation
└── js/
    ├── main.js         # UI event listeners and DOM manipulation
    ├── rounding.js     # Custom logic for all 4 rounding methods
    └── arithmetic.js   # Custom logic for subtraction and division
