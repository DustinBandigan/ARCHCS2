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

## Video Walkthrough
https://youtu.be/6lFRgngIztE

## 💻 Tech Stack
*   **HTML:** For the GUI structure and tabbed interface.
*   **CSS:** For styling and responsive layout.
*   **JavaScript:** For the core IEEE 754 mathematical engine. Custom bitwise logic was written to simulate the hardware ALU (Arithmetic Logic Unit) for accurate step-by-step outputs without relying solely on built-in language math functions.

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
- **Edge Case (Exact Half):** Testing exact ties (e.g., `1.25` at 1 digit) to prove the "ties-to-even" logic correctly rounds to `1.2` instead of `1.3`.
- **Edge Case (Target = 23 bits):** Verifying that no rounding occurs when the target precision matches the maximum IEEE 754 mantissa length.

### c. Arithmetic Module
- **Normal Subtraction:** `12.5 - 3.75` (Demonstrates exponent alignment and mantissa subtraction).
- **Normal Division:** `10.0 / 4.0` (Demonstrates exponent subtraction and mantissa long division).
- **Hexadecimal Input Subtraction:** `0x41480000 - 0x40700000` (Proves hex parsing and conversion works).
- **Hexadecimal Input Division:** `0x41200000 / 0x40800000` (Proves hex division works).
- **Special Case (Division by Zero):** `10 / 0` (Proves special case `Infinity` generation).
- **Special Case (NaN Generation):** `0 / 0` (Proves `NaN` generation).

---

## Analysis & Results

All results below assume the custom JavaScript ALU engine is handling the logic, rather than relying on built-in JavaScript math shortcuts. The tests were conducted using the default 32-bit single-precision configuration.

### Test Case A — Subtraction (`12.5 - 3.75`)

**Access Pattern / Input:**
- Operand 1: `12.5` (Binary: `0 | 10000010 | 1001000...`)
- Operand 2: `3.75` (Binary: `0 | 10000000 | 1110000...`)

**Step-by-Step Results:**
1.  **Exponent Alignment:**
    *   The exponent difference is 2 (130 - 128). 
    *   The mantissa of the smaller number (3.75) is shifted right by 2 bits to align the binary points.
2.  **Mantissa Subtraction:**
    *   The hidden bits (`1.`) are added to both mantissas. 
    *   The aligned mantissas are subtracted via two's complement logic.
3.  **Normalization:**
    *   The result is normalized by shifting the mantissa left and decrementing the exponent until the leading bit is `1`.
4.  **Final Result:** `8.75` → `0 | 10000010 | 00011000000000000000000`

**Analysis:**
- The custom ALU successfully handles the right-shift of the smaller operand to match the larger exponent. This prevents the loss of precision that would occur if the smaller number were simply truncated. The normalization step correctly identifies that the result requires a different exponent than the original operands.

### Test Case B — Rounding (`1.25` rounded to 1 digit)

**Results:**

| Method | Result | Reasoning |
|--------|--------|-----------|
| **Chopping** | `1.2` | Truncates the `5`. |
| **Round-up** | `1.3` | Always rounds away from zero if remainder > 0. |
| **Round-down** | `1.2` | Always rounds toward zero. |
| **Ties-to-Even** | `1.2` | The discarded portion is exactly half. The preceding digit `2` is even, so it remains `2`. |

**Analysis:**
- Standard rounding (e.g., `Math.round()` in JavaScript) would round `1.25` to `1.3`. However, true IEEE 754 "ties-to-even" logic checks the Least Significant Bit (LSB). Because `2` is even, it stays `2`. This prevents statistical bias in long calculations, which is the primary reason the IEEE 754 standard mandates this approach.

### Test Case C — Division (`10.0 / 4.0`)

**Step-by-Step Results:**
1.  **Exponent Calculation:**
    *   Exp(10.0) = 130, Exp(4.0) = 129.
    *   New Exp = 130 - 129 + 127 (Bias) = 128.
2.  **Mantissa Long Division:**
    *   The ALU performs binary long division on the 24-bit mantissas (including hidden bits).
    *   The remainder is tracked to determine the Guard, Round, and Sticky bits.
3.  **Final Result:** `2.5` → `0 | 10000000 | 01000000000000000000000`

**Analysis:**
- The division algorithm correctly subtracts the exponents and adds the bias back. The mantissa division mimics hardware long division to maintain 32-bit precision. This method is more accurate than simply dividing the decimal values and converting the result, as it preserves intermediate precision.

### Test Case D — Special Cases (Division by Zero & NaN)

**Results:**

| Input | Operation | Decimal Output | Binary Output |
|-------|-----------|----------------|---------------|
| `10 / 0` | Division | `Infinity` | `0 | 11111111 | 00000000000000000000000` |
| `-10 / 0` | Division | `-Infinity` | `1 | 11111111 | 00000000000000000000000` |
| `0 / 0` | Division | `NaN` | `0 | 11111111 | 10000000000000000000000` |

**Analysis:**
- The custom ALU correctly detects division by zero and generates the appropriate Infinity representation. The `0 / 0` case correctly generates `NaN`. This proves the system handles special cases as required by the project specifications.

### Test Case E — Hexadecimal Input Parsing

**Access Pattern / Input:**
- Operand 1: `0x41480000` (Decimal Equivalent: `12.5`)
- Operand 2: `0x40700000` (Decimal Equivalent: `3.75`)

**Results:**
- The subtraction result matches the decimal input test case perfectly.
- **Final Result:** `0x410C0000` (Decimal Equivalent: `8.75`)

**Analysis:**
- The parsing engine correctly identifies the `0x` prefix, converts the hex string to a 32-bit unsigned integer, and extracts the sign, exponent, and mantissa. This proves the system accepts multiple input formats as required.

---

## Module Comparison Summary

### Rounding Methods Comparison

| Method | Description | Use Case |
|--------|-------------|----------|
| **Chopping** | Drops extra bits entirely. | Fastest, but introduces large bias. |
| **Round-up** | Always rounds away from zero. | Overestimates values. |
| **Round-down** | Always rounds toward zero. | Underestimates values. |
| **Ties-to-Even** | IEEE 754 Standard. Rounds to nearest, ties to even LSB. | Most accurate for scientific computing. |

### Arithmetic Engine Performance

| Operation | Complexity | Special Case Handling |
|-----------|------------|-----------------------|
| **Subtraction** | Medium (Requires alignment & normalization) | Handled (Inf, NaN, Zero) |
| **Division** | High (Requires long division & remainder tracking) | Handled (Div by Zero → Inf) |



## 📂 Repository Structure
```text
├── index.html          # Main GUI and layout
├── style.css           # Styling for the application
├── README.md           # Project documentation
└── js/
    ├── decimal32.js    # Custom logic for decimal conversion
    ├── rounding.js     # Custom logic for all 4 rounding methods
    └── arithmetic.js   # Custom logic for subtraction and division


```
---

## Snapshot

1. Decimal32 Converter (Normal & Special)

<img width="1325" height="952" alt="image" src="https://github.com/user-attachments/assets/33f89140-80a3-4f36-b990-5dd8e474c0e0" />

<img width="1317" height="955" alt="image" src="https://github.com/user-attachments/assets/c3758709-e6ab-4093-8e06-970e3979950d" />

2. Rounding Methods (Normal & Edge Cases)

<img width="1191" height="952" alt="image" src="https://github.com/user-attachments/assets/8c95c313-c1bc-4c49-b1f4-e916c00abc23" />

<img width="1213" height="937" alt="image" src="https://github.com/user-attachments/assets/0a27393a-7951-4d52-b918-5a6800a67083" />

3. Arithmetic Operations (Normal, Hex, & Special)

<img width="1205" height="940" alt="image" src="https://github.com/user-attachments/assets/8542cb2f-6369-4a90-8aab-759202d6472c" />
<img width="455" height="324" alt="image" src="https://github.com/user-attachments/assets/91e5340a-14ef-4541-b04b-6d1fd7a910bc" />

<img width="1033" height="956" alt="image" src="https://github.com/user-attachments/assets/a46b5996-92fb-488b-a085-eefb6033186d" />
<img width="498" height="339" alt="image" src="https://github.com/user-attachments/assets/b455569b-1bdd-454e-9810-1e56c1def261" />

<img width="1164" height="948" alt="image" src="https://github.com/user-attachments/assets/359126c1-ebb3-492f-98e4-c631bac25de1" />
<img width="476" height="316" alt="image" src="https://github.com/user-attachments/assets/a67630cf-58fb-4a1e-b8ae-d88c14a69608" />

<img width="1086" height="878" alt="image" src="https://github.com/user-attachments/assets/e1dcdf08-e22d-46d9-80e2-40b347f5e154" />

<img width="484" height="922" alt="image" src="https://github.com/user-attachments/assets/1cd6313f-1b64-446f-8520-8270cba27a3d" />





    
